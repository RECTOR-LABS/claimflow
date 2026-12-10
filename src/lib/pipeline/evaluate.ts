import { createHash } from "node:crypto";
import { BudgetExceededError, type UsageRecorder } from "@/lib/budget/usage";
import { classifyVenue } from "@/lib/cohort/venues";
import { MIN_COHORT_ISSUERS } from "@/lib/cohort/select";
import { FORMULA_VERSION, freezeCohort } from "@/lib/cohort/freeze";
import { CoinGeckoClient, SchemaDriftError, UpstreamError } from "@/lib/cg/client";
import type { CacheMeta, Cached } from "@/lib/cg/cache-policy";
import type { MarketRow, RwaDetail, Ticker } from "@/lib/cg/schemas";
import type {
  OnchainInfo,
  OnchainPools,
  OnchainTrades,
} from "@/lib/cg/schemas-onchain";
import { recordSourceCall } from "@/lib/cg/source-call";
import { optionalEnv } from "@/lib/env";
import {
  bucketOf,
  buildBuckets,
  completeBucketCount,
  selectBaseHour,
  type BucketSeries,
  type PricePoint,
} from "@/lib/formula/path";
import { cumulativeReturns, divergenceAgainstPeers } from "@/lib/formula/median";
import { evidenceGrade } from "@/lib/formula/grade";
import {
  CHART_DAYS,
  CORPORATE_ACTION_BREAK_WINDOW_MS,
  CORPORATE_ACTION_PAUSE_MS,
  CORPORATE_ACTION_SUPPRESSION_MS,
  MIN_BUCKETS,
} from "@/lib/formula/constants";
import { excessDivergence, robustBaseline, robustScore } from "@/lib/formula/score";
import { USDC_MINT, fetchQuoteOrder } from "@/lib/jupiter";
import { verifyMint, type MintCheck } from "@/lib/solana";
import { runPersistence } from "@/lib/persistence/run";
import { renderClaimSentence } from "@/lib/prose/templates";
import { withLease as withDbLease } from "@/lib/repositories/drizzle";
import { withLease as withMemoryLease } from "@/lib/repositories/memory";
import type {
  Cohort,
  NeonDB,
  Repos,
  SourceCall,
} from "@/lib/repositories/types";
import type { Status } from "@/lib/status";
import { buildCounterarguments, type ExcludedVenue } from "./counterarguments";
import { applyGates } from "./gates";

// Evaluation pipeline (SPEC-BE §3.4–§9.2, plan Task 12): one member run,
// single-flight under the Task 7 TTL lease, falling out through the closed
// status taxonomy in the pinned flow order — budget reserve → freshness →
// cohort resolve → charts + buckets → ≥ 100 → formula → venue floors →
// corporate action → onchain units → gates → quote + mint → pools/trades →
// counterarguments → claim candidate + persistence update → audit +
// source-call manifest. Every external call is member-billed through the
// injected usage port; the pipeline never makes a shared non-member call,
// so a member-level budget crossing cannot abort an otherwise-complete
// cycle — it surfaces as a whole-member skip (`skippedWhole`).

/** Single-flight lease TTL (plan Task 12: the §10 key, 10 minutes). */
export const EVALUATION_LEASE_TTL_MS = 600_000;

/** `last_updated` ≤ 15 min of completedAt for a live candidate (§7.2). */
const FRESHNESS_MAX_AGE_MS = 15 * 60_000;

/** The exact dependencies one member evaluation consumes. */
export type EvalDeps = {
  /** The shared drizzle instance (lease table). Undefined only in tests,
   * which run the memory lease twin instead. */
  db: NeonDB;
  repos: Repos;
  client: CoinGeckoClient;
  fetchQuoteOrder: typeof fetchQuoteOrder;
  verifyMint: typeof verifyMint;
  now: () => Date;
  /** The allowlisted `SOLANA_RPC_URL`; falls back to the env value. */
  rpcUrl?: string;
  jupiterApiKey?: string;
  /**
   * The cycle's usage recorder (§4.4): the recorder the client bills, so
   * member calls count against the per-member and per-cycle ceilings.
   * Absent — standalone evaluation (§5.1 judge path, direct tests) — the
   * run is unbudgeted and the caller owns its own wiring.
   */
  usage?: UsageRecorder;
};

/**
 * The §7 `Claim` shape pre-publication (immutable computed fields plus the
 * counterargument evidence), carrying the template-rendered claim sentence
 * (Task 16's claim payload serves it; Task 30 pins the diff test).
 */
export type ClaimCandidate = {
  claimId: string;
  canonicalId: string;
  issuerId: string;
  issuerName: string;
  rwaName: string;
  peerCount: number;
  formulaVersion: string;
  cohortHash: string;
  baseHour: number;
  asOf: string;
  completedAt: string;
  sign: "positive" | "negative";
  currentDivergence: number;
  medianDivergence: number;
  mad: number;
  robustScore: number;
  persistenceCount: number;
  evidenceGrade: "A" | "B";
  status: "VERIFIED";
  counterarguments: string[];
  claimSentence: string;
};

export type EvaluationOutcome = {
  rwaId: string;
  status: Status;
  claim?: ClaimCandidate;
  detail?: string;
  /** Set when a budget ceiling crossed mid-run: the member is skipped
   * whole, never partially evaluated (§4.4). */
  skippedWhole?: boolean;
  /**
   * The target's aggregate qualified 24 h USD volume at evaluation time
   * (§9.5 tiebreak input); set on a VERIFIED outcome.
   */
  cohortQualifiedVolumeUsd?: number;
};

/** One frozen cohort issuer and its chosen token. */
export type CohortMember = {
  issuerId: string;
  issuerName: string;
  coinId: string;
  solanaAddress: string | null;
};

/** The buffered §4.5 manifest row set by the run (flushed on every exit). */
type PendingSourceCall = Omit<SourceCall, "id">;
type SourceRecorder = (call: PendingSourceCall) => void;

/** Resolve-time cohort context the leased evaluation body consumes. */
export type ResolvedCohort = {
  cohort: Cohort;
  members: CohortMember[];
  target: CohortMember;
  targetMarketRow: MarketRow;
  markets: Map<string, MarketRow>;
  qualifiedTickers: Ticker[];
  excludedVenues: ExcludedVenue[];
  /** Pre-built buckets on the lazy-freeze path (charts were already
   * fetched for the baseHour pin); null on the frozen path. */
  series: BucketSeries | null;
  /** The underlying's canonical name from /rwas/{id} (claim sentence). */
  rwaName: string;
};

/**
 * An evaluation stop that maps directly onto the closed §9.2 taxonomy —
 * data quality, cohort drift, corporate action, or unit failures stop the
 * member with a named status and never invent a value.
 */
class EvaluationStop extends Error {
  readonly status: Status;
  constructor(status: Status, message: string) {
    super(message);
    this.name = "EvaluationStop";
    this.status = status;
  }
}

function assertLive(meta: CacheMeta, endpoint: string): void {
  // Beyond-window serves are inspectable but cannot create a new live
  // claim (§4.3) — the member stops with STALE_CACHE before any gate runs.
  if (meta.cacheStatus === "STALE_CACHE") {
    throw new EvaluationStop(
      "STALE_CACHE",
      `${endpoint} served a beyond-window stale cache — inspectable, but it cannot create a new live claim`,
    );
  }
}

/** Classify the target's tickers into qualified and excluded with reasons. */
function classifyTargetVenues(
  tickers: Ticker[],
  nowMs: number,
): { qualified: Ticker[]; excluded: ExcludedVenue[] } {
  const completedAt = new Date(nowMs);
  const qualified: Ticker[] = [];
  const excluded: ExcludedVenue[] = [];
  for (const ticker of tickers) {
    if (ticker.is_stale) {
      excluded.push({ ticker, reason: "IS_STALE" });
      continue;
    }
    if (ticker.is_anomaly) {
      excluded.push({ ticker, reason: "IS_ANOMALY" });
      continue;
    }
    const verdict = classifyVenue(ticker, completedAt);
    if (verdict.qualified) qualified.push(ticker);
    else excluded.push({ ticker, reason: verdict.reason ?? "STALE_VENUE" });
  }
  return { qualified, excluded };
}

/**
 * Fetch the 7-day hourly charts for the cohort's tokens and map them to
 * per-issuer price points: `bucketMs = bucketOf(ts)` and non-positive
 * prices dropped — `buildBuckets` trusts its inputs (T4 review).
 */
async function fetchCharts(
  coinIds: readonly string[],
  deps: EvalDeps,
  record: SourceRecorder,
): Promise<Map<string, PricePoint[]>> {
  const perIssuer = new Map<string, PricePoint[]>();
  for (const coinId of coinIds) {
    const chart = await deps.client.marketChart(coinId, CHART_DAYS);
    assertLive(chart.meta, "/coins/{id}/market_chart");
    record({
      provider: "coingecko",
      endpoint: "/coins/{id}/market_chart",
      sanitizedParams: { coinId, days: CHART_DAYS },
      requestId: "",
      fetchedAt: chart.meta.fetchedAt,
      httpStatus: 200,
      responseHash: chart.meta.responseHash,
      cacheStatus: chart.meta.cacheStatus,
      rateHeaders: null,
      claimId: null,
    });
    const points: PricePoint[] = [];
    for (const [ts, price] of chart.data.prices) {
      if (!(price > 0)) continue;
      points.push({
        coinId,
        bucketMs: bucketOf(ts),
        priceUsd: price,
        sourceHash: chart.meta.responseHash,
      });
    }
    perIssuer.set(coinId, points);
  }
  return perIssuer;
}

/**
 * Cohort resolve (pinned flow step 3): the frozen cohort from the cohorts
 * repo — the discovery job owns refresh — or, when none is frozen, the
 * §3.4 step-7 freeze with issuers whose `termsReviewStatus` is not
 * `approved` excluded before the pin (§7.1 step 4). On the frozen path the
 * pinned target is recovered by recomputing the freeze hash per candidate:
 * the cohortHash pins membership, target token, baseHour, and
 * formulaVersion, so exactly one Solana-deployed candidate reproduces it —
 * no venue fluctuation can silently move the target. Any mismatch is
 * cohort drift and fails closed (INSUFFICIENT_DATA); refresh is the
 * discovery job's decision, never the evaluator's.
 */
export async function resolveCohort(
  rwaId: string,
  deps: EvalDeps,
  record: SourceRecorder,
): Promise<ResolvedCohort> {
  const cohort = await deps.repos.cohorts.latestByCanonicalId(rwaId);

  const detail = await deps.client.rwaDetail(rwaId);
  assertLive(detail.meta, "/rwas/{id}");
  record({
    provider: "coingecko",
    endpoint: "/rwas/{id}",
    sanitizedParams: { rwaId },
    requestId: "",
    fetchedAt: detail.meta.fetchedAt,
    httpStatus: 200,
    responseHash: detail.meta.responseHash,
    cacheStatus: detail.meta.cacheStatus,
    rateHeaders: null,
    claimId: null,
  });

  if (cohort === null) {
    return freezeCohortForEvaluation(rwaId, deps, detail, record);
  }
  return resolveFrozenCohort(rwaId, cohort, deps, detail, record);
}

/** The frozen-cohort path: derive the pinned target by hash match and
 * verify every pinned input before any evaluation work. */
async function resolveFrozenCohort(
  rwaId: string,
  cohort: Cohort,
  deps: EvalDeps,
  detail: Cached<RwaDetail>,
  record: SourceRecorder,
): Promise<ResolvedCohort> {
  const marketsRows = await deps.client.markets(cohort.issuerTokenIds);
  assertLive(marketsRows.meta, "/coins/markets");
  record({
    provider: "coingecko",
    endpoint: "/coins/markets",
    sanitizedParams: { ids: cohort.issuerTokenIds },
    requestId: "",
    fetchedAt: marketsRows.meta.fetchedAt,
    httpStatus: 200,
    responseHash: marketsRows.meta.responseHash,
    cacheStatus: marketsRows.meta.cacheStatus,
    rateHeaders: null,
    claimId: null,
  });
  const tickersPage = await deps.client.tickers(rwaId);
  assertLive(tickersPage.meta, "/rwas/{id}/tickers");
  record({
    provider: "coingecko",
    endpoint: "/rwas/{id}/tickers",
    sanitizedParams: { rwaId },
    requestId: "",
    fetchedAt: tickersPage.meta.fetchedAt,
    httpStatus: 200,
    responseHash: tickersPage.meta.responseHash,
    cacheStatus: tickersPage.meta.cacheStatus,
    rateHeaders: null,
    claimId: null,
  });

  const markets = new Map(marketsRows.data.map((row) => [row.id, row]));
  const members: CohortMember[] = [];
  for (const coinId of cohort.issuerTokenIds) {
    const token = detail.data.tokens.find((entry) => entry.id === coinId);
    if (token === undefined) {
      throw new EvaluationStop(
        "INSUFFICIENT_DATA",
        `frozen cohort token ${coinId} is missing from /rwas/{id} — cohort drift; the discovery job owns refresh`,
      );
    }
    members.push({
      issuerId: token.issuer_details.id,
      issuerName: token.issuer_details.name,
      coinId,
      solanaAddress: token.platforms.solana || null,
    });
  }
  const issuerIds = members.map((member) => member.issuerId);

  let target: CohortMember | null = null;
  for (const candidate of members) {
    if (candidate.solanaAddress === null) continue;
    const hash = freezeCohort({
      canonicalId: cohort.canonicalId,
      targetIssuerId: candidate.issuerId,
      issuerIds,
      baseHour: cohort.baseHour,
      formulaVersion: cohort.formulaVersion,
    }).cohortHash;
    if (hash === cohort.cohortHash) {
      target = candidate;
      break;
    }
  }
  if (target === null) {
    throw new EvaluationStop(
      "INSUFFICIENT_DATA",
      "no candidate reproduces the frozen cohortHash — cohort drift; the discovery job owns refresh",
    );
  }

  const targetMarketRow = markets.get(target.coinId);
  if (targetMarketRow === undefined) {
    throw new EvaluationStop(
      "INSUFFICIENT_DATA",
      `no current market row for the target token ${target.coinId}`,
    );
  }
  assertFresh(targetMarketRow, deps.now().getTime());

  const { qualified, excluded } = classifyTargetVenues(
    tickersPage.data.tickers.filter((ticker) => ticker.coin_id === target.coinId),
    deps.now().getTime(),
  );

  return {
    cohort,
    members,
    target,
    targetMarketRow,
    markets,
    qualifiedTickers: qualified,
    excludedVenues: excluded,
    series: null,
    rwaName: detail.data.name,
  };
}

/** `last_updated` older than 15 min pauses the member with STALE before
 * any further spend (pinned flow step 2); persistence never sees it. */
function assertFresh(row: MarketRow, nowMs: number): void {
  const lastUpdatedMs = Date.parse(row.last_updated);
  if (!Number.isFinite(lastUpdatedMs) || nowMs - lastUpdatedMs > FRESHNESS_MAX_AGE_MS) {
    throw new EvaluationStop(
      "STALE",
      `markets last_updated ${row.last_updated} is beyond the 15 min freshness floor — persistence pauses`,
    );
  }
}

/** The lazy-freeze path: §3.4 over live data, non-approved issuers
 * excluded before the pin, target chosen by the deterministic dossier
 * rule, baseHour from the window's buckets. */
async function freezeCohortForEvaluation(
  rwaId: string,
  deps: EvalDeps,
  detail: Cached<RwaDetail>,
  record: SourceRecorder,
): Promise<ResolvedCohort> {
  const candidates = detail.data.tokens.filter(
    (token) => Object.keys(token.platforms).length > 0,
  );
  const marketsRows = await deps.client.markets(candidates.map((token) => token.id));
  assertLive(marketsRows.meta, "/coins/markets");
  record({
    provider: "coingecko",
    endpoint: "/coins/markets",
    sanitizedParams: { ids: candidates.map((token) => token.id) },
    requestId: "",
    fetchedAt: marketsRows.meta.fetchedAt,
    httpStatus: 200,
    responseHash: marketsRows.meta.responseHash,
    cacheStatus: marketsRows.meta.cacheStatus,
    rateHeaders: null,
    claimId: null,
  });
  const tickersPage = await deps.client.tickers(rwaId);
  assertLive(tickersPage.meta, "/rwas/{id}/tickers");
  record({
    provider: "coingecko",
    endpoint: "/rwas/{id}/tickers",
    sanitizedParams: { rwaId },
    requestId: "",
    fetchedAt: tickersPage.meta.fetchedAt,
    httpStatus: 200,
    responseHash: tickersPage.meta.responseHash,
    cacheStatus: tickersPage.meta.cacheStatus,
    rateHeaders: null,
    claimId: null,
  });

  const volumeByCoin = new Map(marketsRows.data.map((row) => [row.id, row.total_volume]));
  const byIssuer = new Map<string, typeof candidates>();
  for (const token of candidates) {
    const group = byIssuer.get(token.issuer_details.id) ?? [];
    group.push(token);
    byIssuer.set(token.issuer_details.id, group);
  }

  type Selected = CohortMember & { qualified: Ticker[]; excluded: ExcludedVenue[]; qualifiedVolumeUsd: number; floorsPassed: boolean };
  const selected: Selected[] = [];
  for (const [issuerId, tokens] of byIssuer) {
    // §7.1 step 4: identity/terms review that cannot be established
    // excludes the issuer before the freeze — fail closed, never guessed.
    const issuer = await deps.repos.issuers.byId(issuerId);
    if (issuer === null || issuer.termsReviewStatus !== "approved") continue;

    let chosen = tokens[0];
    for (const token of tokens.slice(1)) {
      const chosenVolume = volumeByCoin.get(chosen.id) ?? Number.NEGATIVE_INFINITY;
      const tokenVolume = volumeByCoin.get(token.id) ?? Number.NEGATIVE_INFINITY;
      if (tokenVolume > chosenVolume || (tokenVolume === chosenVolume && token.id < chosen.id)) {
        chosen = token;
      }
    }
    const { qualified, excluded } = classifyTargetVenues(
      tickersPage.data.tickers.filter((ticker) => ticker.coin_id === chosen.id),
      deps.now().getTime(),
    );
    const solanaAddress = chosen.platforms.solana || null;
    selected.push({
      issuerId,
      issuerName: chosen.issuer_details.name,
      coinId: chosen.id,
      solanaAddress,
      qualified,
      excluded,
      qualifiedVolumeUsd: qualified.reduce((total, ticker) => total + ticker.converted_volume.usd, 0),
      floorsPassed: qualified.length > 0,
    });
  }

  if (selected.length < MIN_COHORT_ISSUERS) {
    throw new EvaluationStop(
      "SOLANA_TARGET_REQUIRED",
      `cohort has ${selected.length} approved issuers — below the §3.4 floor of ${MIN_COHORT_ISSUERS}; re-select before evaluation`,
    );
  }
  let target: Selected | null = null;
  for (const member of selected) {
    if (member.solanaAddress === null || !member.floorsPassed) continue;
    if (
      target === null ||
      member.qualifiedVolumeUsd > target.qualifiedVolumeUsd ||
      (member.qualifiedVolumeUsd === target.qualifiedVolumeUsd && member.issuerId < target.issuerId)
    ) {
      target = member;
    }
  }
  if (target === null) {
    throw new EvaluationStop(
      "SOLANA_TARGET_REQUIRED",
      "no Solana-deployed floor-passing issuer among the approved cohort — select a target or stop",
    );
  }

  const targetMarketRow = marketsRows.data.find((row) => row.id === target.coinId);
  if (targetMarketRow === undefined) {
    throw new EvaluationStop(
      "INSUFFICIENT_DATA",
      `no current market row for the target token ${target.coinId}`,
    );
  }
  assertFresh(targetMarketRow, deps.now().getTime());

  const charts = await fetchCharts(
    selected.map((member) => member.coinId),
    deps,
    record,
  );
  const series = buildBuckets(charts);
  const baseHour = selectBaseHour(series);
  if (baseHour === null) {
    throw new EvaluationStop(
      "INSUFFICIENT_DATA",
      "no complete bucket in the window — never interpolated",
    );
  }
  const frozen = freezeCohort({
    canonicalId: rwaId,
    targetIssuerId: target.issuerId,
    issuerIds: selected.map((member) => member.issuerId),
    baseHour,
    formulaVersion: FORMULA_VERSION,
  });
  const cohort: Cohort = {
    cohortHash: frozen.cohortHash,
    canonicalId: rwaId,
    issuerTokenIds: selected.map((member) => member.coinId).sort(),
    // Epoch-ms full precision — the columns are bigint (mode "number");
    // never truncate to fit a narrower scale.
    baseHour,
    formulaVersion: FORMULA_VERSION,
    createdAt: deps.now().toISOString(),
    completeBucketCount: completeBucketCount(series),
  };
  await deps.repos.cohorts.put(cohort);

  return {
    cohort,
    members: selected,
    target,
    targetMarketRow,
    markets: new Map(marketsRows.data.map((row) => [row.id, row])),
    qualifiedTickers: target.qualified,
    excludedVenues: target.excluded,
    series,
    rwaName: detail.data.name,
  };
}

export type CorporateActionVerdict = {
  action: "clear" | "suppress" | "break";
  detail?: string;
  /** Beyond-24 h activations warn with a timestamp instead of suppressing. */
  warning?: string;
};

/** The check fields the verdict reads (§6): the full pipeline record and
 * the evidence bundle's per-issuer summaries are structurally this. */
export type CorporateActionWindow = {
  pendingMultiplier: number | null;
  activationDateTime: string | null;
};

/** Corporate action (§6, §9.2): pending activation ≤ 24 h suppresses;
 * beyond 24 h warns with the timestamp; an activation inside the
 * documented ±15-minute interaction pause suppresses; a multiplier change
 * already applied inside the 7-day window is a structural break (pre/post
 * units cannot be compared — never silently rebased). Exported so the
 * claims-review surface's display twin can be pinned to the pipeline's
 * verdicts (tests/unit/corporate-action-equivalence.test.ts). */
export function corporateActionVerdict(
  check: CorporateActionWindow | null,
  nowMs: number,
): CorporateActionVerdict {
  if (check === null) {
    return {
      action: "suppress",
      detail:
        "no corporate-action check on record for the target issuer — clearance cannot be established (fail closed)",
    };
  }
  const { pendingMultiplier, activationDateTime } = check;
  if (pendingMultiplier === null || activationDateTime === null) return { action: "clear" };
  const activationMs = Date.parse(activationDateTime);
  if (!Number.isFinite(activationMs)) {
    return {
      action: "suppress",
      detail: `corporate action activation time is unparseable: ${activationDateTime}`,
    };
  }
  const gap = activationMs - nowMs;
  if (Math.abs(gap) <= CORPORATE_ACTION_PAUSE_MS) {
    return {
      action: "suppress",
      detail: `multiplier activation ${activationDateTime} is within the documented ±15-minute interaction pause`,
    };
  }
  if (gap > 0) {
    return gap <= CORPORATE_ACTION_SUPPRESSION_MS
      ? {
          action: "suppress",
          detail: `corporate action pending — activation ${activationDateTime} is within 24 h`,
        }
      : {
          action: "clear",
          warning: `corporate action pending — activation ${activationDateTime} is beyond the 24 h suppression window and is shown as a warning with its timestamp`,
        };
  }
  if (nowMs - activationMs <= CORPORATE_ACTION_BREAK_WINDOW_MS) {
    return {
      action: "break",
      detail: `multiplier change activated ${activationDateTime} inside the 7-day window — pre/post units cannot be compared and history is never silently rebased`,
    };
  }
  return { action: "clear" };
}

/** Upstream failure kinds → closed §9.2 statuses (§4.4, §3.5): rate-limit
 * exhaustion stops with RATE_LIMITED, 5xx-after-retries with
 * UPSTREAM_UNAVAILABLE, and a sanitized configuration/access error fails
 * closed watchlist-wide with COINGECKO_REQUIRED. */
function upstreamStatus(kind: UpstreamError["kind"]): Status {
  switch (kind) {
    case "RATE_LIMITED":
      return "RATE_LIMITED";
    case "UPSTREAM_UNAVAILABLE":
      return "UPSTREAM_UNAVAILABLE";
    case "CONFIG":
      return "COINGECKO_REQUIRED";
  }
}

/** Evidence digest for calls whose raw body is not re-readable at this
 * layer (Jupiter quote, RPC mint check): SHA-256 over the recorded
 * load-bearing fields. */
function evidenceHash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

/**
 * Evaluate one watchlist member. The pinned flow runs inside the §10
 * single-flight lease keyed `${rwaId}:${cohortHash}:${windowBucketMs}`
 * (10-minute TTL); cohort resolve runs before the lease only because the
 * lease key embeds the frozen cohortHash. Budget crossings are thrown by
 * the injected usage port and surfaced as a whole-member skip — a member
 * is never partially evaluated (§4.4).
 */
export async function evaluateMember(
  rwaId: string,
  slot: number,
  deps: EvalDeps,
): Promise<EvaluationOutcome> {
  // The watchlist position is the cycle's row key (Task 14); the member
  // evaluation itself is keyed by rwaId alone.
  void slot;

  const sources: PendingSourceCall[] = [];
  let linkedClaimId: string | null = null;
  const record: SourceRecorder = (call) => sources.push(call);

  try {
    const resolved = await resolveCohort(rwaId, deps, record);
    const windowBucketMs = bucketOf(deps.now().getTime());
    const leaseKey = `${rwaId}:${resolved.cohort.cohortHash}:${windowBucketMs}`;
    // Production runs the drizzle TTL lease; the memory twin (no db bound)
    // keeps tests and offline runs on the same in-process semantics.
    const runUnderLease =
      deps.db === undefined
        ? (fn: () => Promise<EvaluationOutcome>) =>
            withMemoryLease(leaseKey, EVALUATION_LEASE_TTL_MS, fn)
        : (fn: () => Promise<EvaluationOutcome>) =>
            withDbLease(deps.db, leaseKey, EVALUATION_LEASE_TTL_MS, fn);
    return await runUnderLease(() =>
      evaluateResolvedMember(
        rwaId,
        resolved,
        deps,
        record,
        sources,
        windowBucketMs,
        (claimId) => {
          linkedClaimId = claimId;
        },
      ),
    );
  } catch (error: unknown) {
    if (error instanceof EvaluationStop) {
      return { rwaId, status: error.status, detail: error.message };
    }
    if (error instanceof BudgetExceededError) {
      return {
        rwaId,
        status: "RATE_LIMITED",
        detail: `evaluation budget: ${error.message}`,
        skippedWhole: true,
      };
    }
    if (error instanceof SchemaDriftError) {
      return { rwaId, status: "SCHEMA_DRIFT", detail: error.message };
    }
    if (error instanceof UpstreamError) {
      return { rwaId, status: upstreamStatus(error.kind), detail: error.message };
    }
    throw error;
  } finally {
    // The §4.5 manifest records every completed load-bearing call of the
    // run, whatever the outcome; a VERIFIED claim links them for retention.
    for (const call of sources) {
      await recordSourceCall(deps.repos.sourceCalls, { ...call, claimId: linkedClaimId });
    }
  }
}

/** The leased evaluation body over resolved cohort context. */
async function evaluateResolvedMember(
  rwaId: string,
  resolved: ResolvedCohort,
  deps: EvalDeps,
  record: SourceRecorder,
  sources: PendingSourceCall[],
  windowBucketMs: number,
  linkClaim: (claimId: string) => void,
): Promise<EvaluationOutcome> {
  const { cohort, members, target, targetMarketRow, qualifiedTickers, excludedVenues } = resolved;
  const repos = deps.repos;
  const now = deps.now();
  const nowMs = now.getTime();

  // ——— charts + buckets → ≥ 100 complete ⇒ INSUFFICIENT_DATA ———
  const charts =
    resolved.series ??
    buildBuckets(await fetchCharts(members.map((member) => member.coinId), deps, record));
  if (completeBucketCount(charts) < MIN_BUCKETS) {
    throw new EvaluationStop(
      "INSUFFICIENT_DATA",
      `${completeBucketCount(charts)} complete buckets — below the ${MIN_BUCKETS} floor; never interpolated`,
    );
  }

  // ——— formula (Task 10), anchored at the frozen baseHour (T4 review) ———
  const series: BucketSeries = {
    baseHour: cohort.baseHour,
    complete: charts.complete,
    incompleteCount: charts.incompleteCount,
  };
  let returns;
  try {
    returns = cumulativeReturns(series);
  } catch (error: unknown) {
    if (error instanceof RangeError && error.message.includes("pinned baseHour")) {
      throw new EvaluationStop(
        "INSUFFICIENT_DATA",
        `the pinned baseHour ${cohort.baseHour} has expired from the window — cohort refresh required; never rebased silently`,
      );
    }
    throw error;
  }
  const targetReturns = returns.get(target.coinId);
  if (targetReturns === undefined || targetReturns.length === 0) {
    throw new EvaluationStop(
      "INSUFFICIENT_DATA",
      `no return path for the resolved target ${target.coinId}`,
    );
  }
  const divergencePoints = divergenceAgainstPeers(returns, target.coinId);
  const current = divergencePoints[divergencePoints.length - 1];
  const currentReturn = targetReturns[targetReturns.length - 1];
  const divergences = divergencePoints.map((point) => point.divergence);
  const { m, s } = robustBaseline(divergences);
  const z = robustScore(current.divergence, m, s);
  const excess = excessDivergence(current.divergence, m);

  // ——— venue classification (floors visible, never tuned) ———
  if (qualifiedTickers.length === 0) {
    const worst = [...excludedVenues].sort(
      (a, b) => b.ticker.converted_volume.usd - a.ticker.converted_volume.usd,
    )[0];
    const reason = worst?.reason ?? "LOW_LIQUIDITY";
    const status: Status =
      reason === "WIDE_SPREAD" ? "WIDE_SPREAD" : reason === "LOW_LIQUIDITY" ? "LOW_LIQUIDITY" : "STALE";
    throw new EvaluationStop(
      status,
      worst === undefined
        ? "no venue ticker for the target"
        : `no qualified venue — ${worst.ticker.market.name}: ${worst.reason} (limits: volume ≥ $10,000, spread ≤ 2%, traded ≤ 15 min, fetched ≤ 5 min)`,
    );
  }

  // ——— corporate action ———
  const actionCheck =
    await repos.corporateActions.latestByIssuerId(target.issuerId);
  const verdict = corporateActionVerdict(actionCheck, nowMs);
  if (verdict.action === "suppress") {
    throw new EvaluationStop("CORPORATE_ACTION_PENDING", verdict.detail ?? "corporate action pending");
  }
  if (verdict.action === "break") {
    throw new EvaluationStop("STRUCTURAL_BREAK", verdict.detail ?? "structural break");
  }

  // ——— persistence snapshot + update ———
  // One stamp per §10 window: the job key (rwaId, cohortHash, window) makes
  // a same-window run a retry of this window's evaluation, not a new
  // snapshot. A rerun minutes later must not append a second stamp — the
  // ≥ 5-min spacing rule would read the pair as a chain reset — so the
  // guard keys on the window bucket the lease key already carries.
  const newest = await repos.paths.last(1, cohort.cohortHash);
  const newestAt = newest[0]?.at;
  if (newestAt === undefined || bucketOf(Date.parse(newestAt)) !== windowBucketMs) {
    await repos.paths.append({
      cohortHash: cohort.cohortHash,
      at: now.toISOString(),
      points: [
        {
          issuerId: target.issuerId,
          bucketMs: current.bucketMs,
          cumulativeReturn: currentReturn.r,
          peerMedianReturn: current.peerMedian,
          // Persistence signs D_i(t) − m_i (SPEC-BE §8), not the raw
          // divergence: the chain holds the sign of the departure from the
          // baseline, which is the quantity the evidence bar gates on.
          divergence: current.divergence - m,
        },
      ],
    });
  }
  const persistence = await runPersistence(rwaId, deps);

  // ——— onchain token info: the quote's `d` (§5.1 first unit check) ———
  const targetAddress = target.solanaAddress;
  if (targetAddress === null) {
    throw new EvaluationStop(
      "SOLANA_TARGET_REQUIRED",
      "the resolved target has no Solana deployment — select a Solana-deployed target or stop",
    );
  }
  const info = await deps.client.onchainInfo(targetAddress);
  assertLive(info.meta, "/onchain/networks/solana/tokens/{address}/info");
  record({
    provider: "coingecko",
    endpoint: "/onchain/networks/solana/tokens/{address}/info",
    sanitizedParams: { address: targetAddress },
    requestId: "",
    fetchedAt: info.meta.fetchedAt,
    httpStatus: 200,
    responseHash: info.meta.responseHash,
    cacheStatus: info.meta.cacheStatus,
    rateHeaders: null,
    claimId: null,
  });
  const infoData: OnchainInfo = info.data;
  const decimals = infoData.data.attributes.decimals;

  // ——— gates (§9.1 order) ———
  const gates = applyGates({
    z,
    excess,
    persistenceOk: persistence.ok,
    venuesQualified: true,
    unitsVerified: true,
    corporateActionClear: true,
    bucketCount: completeBucketCount(charts),
  });
  if (gates.status !== "VERIFIED") {
    throw new EvaluationStop(
      gates.status,
      `gate "${gates.failedGate}" did not meet the evidence bar (|z| ≥ 3, E ≥ 25 bp, persistence, venues, units, corporate action)`,
    );
  }

  // ——— independent Solana check: mint read, then the §5.1 unit agreement ———
  const rpcUrl = deps.rpcUrl ?? optionalEnv("SOLANA_RPC_URL");
  if (rpcUrl === undefined) {
    throw new EvaluationStop(
      "UNIT_UNVERIFIED",
      "no Solana RPC configured — units cannot be verified and the member fails closed",
    );
  }
  const mintFetchedAt = now.toISOString();
  const mintCheck: MintCheck = await deps.verifyMint(targetAddress, rpcUrl);
  record({
    provider: "solana",
    endpoint: "getAccountInfo+getTokenSupply",
    sanitizedParams: { mint: targetAddress },
    requestId: "",
    fetchedAt: mintFetchedAt,
    httpStatus: 200,
    responseHash: evidenceHash(mintCheck),
    cacheStatus: "LIVE",
    rateHeaders: null,
    claimId: null,
  });
  if (mintCheck.status !== "OK") {
    throw new EvaluationStop(
      "UNIT_UNVERIFIED",
      `mint verification failed: ${mintCheck.reason ?? mintCheck.status} — no publication from this issuer`,
    );
  }
  if (mintCheck.decimals !== decimals) {
    throw new EvaluationStop(
      "UNIT_UNVERIFIED",
      `decimals disagree between CoinGecko token info (${decimals}) and getTokenSupply (${mintCheck.decimals}) — the unit stays unverified`,
    );
  }

  // ——— quote-only Jupiter check (never cached, never a transaction) ———
  const spreadTicker = [...qualifiedTickers].sort(
    (a, b) => b.converted_volume.usd - a.converted_volume.usd,
  )[0];
  const spreadFraction =
    spreadTicker === undefined || spreadTicker.bid_ask_spread_percentage === null
      ? null
      : spreadTicker.bid_ask_spread_percentage / 100;
  const quote = await deps.fetchQuoteOrder({
    inputMint: targetAddress,
    priceUsd: targetMarketRow.current_price,
    decimals,
    spreadFraction,
    apiKey: deps.jupiterApiKey,
  });
  if (!quote.ok) {
    throw new EvaluationStop(quote.status, quote.detail);
  }
  record({
    provider: "jupiter",
    endpoint: "/swap/v2/order",
    sanitizedParams: {
      inputMint: targetAddress,
      outputMint: USDC_MINT,
      swapMode: "ExactIn",
      slippageBps: 50,
    },
    requestId: "",
    fetchedAt: quote.quoteFetchedAt,
    httpStatus: 200,
    responseHash: evidenceHash(quote),
    cacheStatus: "LIVE",
    rateHeaders: null,
    claimId: null,
  });

  // ——— onchain pools + trades (context evidence) ———
  const pools = await deps.client.onchainPools(targetAddress);
  assertLive(pools.meta, "/onchain/networks/solana/tokens/{address}/pools");
  record({
    provider: "coingecko",
    endpoint: "/onchain/networks/solana/tokens/{address}/pools",
    sanitizedParams: { address: targetAddress },
    requestId: "",
    fetchedAt: pools.meta.fetchedAt,
    httpStatus: 200,
    responseHash: pools.meta.responseHash,
    cacheStatus: pools.meta.cacheStatus,
    rateHeaders: null,
    claimId: null,
  });
  const trades = await deps.client.onchainTrades(targetAddress);
  assertLive(trades.meta, "/onchain/networks/solana/tokens/{address}/trades");
  record({
    provider: "coingecko",
    endpoint: "/onchain/networks/solana/tokens/{address}/trades",
    sanitizedParams: { address: targetAddress },
    requestId: "",
    fetchedAt: trades.meta.fetchedAt,
    httpStatus: 200,
    responseHash: trades.meta.responseHash,
    cacheStatus: trades.meta.cacheStatus,
    rateHeaders: null,
    claimId: null,
  });

  // ——— counterarguments + evidence grade ———
  const poolsData: OnchainPools = pools.data;
  const tradesData: OnchainTrades = trades.data;
  const counterarguments = buildCounterarguments({
    pools: poolsData,
    trades: tradesData,
    info: infoData,
    venues: { qualified: qualifiedTickers, excluded: excludedVenues },
    quote,
    mint: mintCheck,
  });
  if (verdict.warning !== undefined) counterarguments.push(verdict.warning);

  const qualifiedVolumeUsd = qualifiedTickers.reduce(
    (total, ticker) => total + ticker.converted_volume.usd,
    0,
  );
  const grade = evidenceGrade({
    completeBuckets: completeBucketCount(charts),
    issuerCount: members.length,
    qualifiedVenueVolumeUsd: qualifiedVolumeUsd,
    quoteDifference: quote.difference,
    tolerance: quote.tolerance,
  });
  if (grade === null) {
    throw new EvaluationStop(
      "NO_CLAIM",
      "the qualified inputs produce no evidence grade — honest negative",
    );
  }

  // ——— claim candidate + persistence + audit + manifest ———
  const rwaName = resolved.rwaName;
  const claimId = `claim_${rwaId}_${cohort.cohortHash.slice(0, 12)}_${current.bucketMs}`;
  const sign = current.divergence - m >= 0 ? "positive" : "negative";
  const stamps = sources.map((call) => call.fetchedAt);
  const claim: ClaimCandidate = {
    claimId,
    canonicalId: cohort.canonicalId,
    issuerId: target.issuerId,
    issuerName: target.issuerName,
    rwaName,
    peerCount: members.length - 1,
    formulaVersion: cohort.formulaVersion,
    cohortHash: cohort.cohortHash,
    baseHour: cohort.baseHour,
    asOf: stamps.reduce((a, b) => (b < a ? b : a)),
    completedAt: stamps.reduce((a, b) => (b > a ? b : a)),
    sign,
    currentDivergence: current.divergence,
    medianDivergence: m,
    mad: s,
    robustScore: z,
    persistenceCount: persistence.count,
    evidenceGrade: grade,
    status: "VERIFIED",
    counterarguments,
    claimSentence: renderClaimSentence({
      asOf: stamps.reduce((a, b) => (b < a ? b : a)),
      issuerName: target.issuerName,
      divergence: current.divergence,
      peerCount: members.length - 1,
      rwaName,
      robustScore: z,
      persistenceCount: persistence.count,
    }),
  };
  await repos.claims.insert({
    claimId,
    canonicalId: claim.canonicalId,
    issuerId: claim.issuerId,
    formulaVersion: claim.formulaVersion,
    cohortHash: claim.cohortHash,
    // Epoch-ms full precision — claims.base_hour is bigint (mode "number");
    // never truncate to fit a narrower scale.
    baseHour: claim.baseHour,
    asOf: claim.asOf,
    completedAt: claim.completedAt,
    sign,
    currentDivergence: claim.currentDivergence,
    medianDivergence: claim.medianDivergence,
    mad: claim.mad,
    robustScore: claim.robustScore,
    persistenceCount: claim.persistenceCount,
    evidenceGrade: grade,
    status: "VERIFIED",
    counterarguments,
  });
  await repos.audits.append({
    actor: "claimflow-pipeline",
    action: "claim.candidate",
    entityType: "claim",
    entityId: claimId,
    at: now.toISOString(),
    beforeHash: null,
    afterHash: cohort.cohortHash,
  });
  linkClaim(claimId);

  return {
    rwaId,
    status: "VERIFIED",
    claim,
    cohortQualifiedVolumeUsd: qualifiedTickers.reduce(
      (total, ticker) => total + ticker.converted_volume.usd,
      0,
    ),
  };
}
