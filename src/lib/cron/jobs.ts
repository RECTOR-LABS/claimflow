import { CgKeySchema } from "@/lib/cg/schemas-onchain";
import { BudgetExceededError, UsageRecorder } from "@/lib/budget/usage";
import { KEY_CACHE_KEY, type CoinGeckoClient } from "@/lib/cg/client";
import type { MarketRow, RwaDetail, TickerPage } from "@/lib/cg/schemas";
import { FORMULA_VERSION, freezeCohort } from "@/lib/cohort/freeze";
import { CHART_WINDOW_MS } from "@/lib/formula/constants";
import {
  buildDossier,
  MIN_COHORT_ISSUERS,
  type DossierDeps,
} from "@/lib/cohort/select";
import {
  bucketOf,
  buildBuckets,
  completeBucketCount,
  selectBaseHour,
  type PricePoint,
} from "@/lib/formula/path";
import type { EvalDeps } from "@/lib/pipeline/evaluate";
import { evaluateMember } from "@/lib/pipeline/evaluate";
import { reconcileRevisions, type RevisionOutcome } from "@/lib/pipeline/revisions";
import {
  buildWeeklyDraft,
  readLatestEditionDraft,
  recordLatestEditionDraft,
} from "@/lib/pipeline/weekly";
import { runCycle, weekStartOf } from "@/lib/pipeline/watchlist";
import { runPersistence } from "@/lib/persistence/run";
import type { WatchlistRow } from "@/lib/status";
import type { Edition, Repos } from "@/lib/repositories/types";
import { LEASE_MAX_WAIT_MS, LEASE_POLL_MS, nowIso } from "@/lib/repositories/types";
import { withLease as withDbLease } from "@/lib/repositories/drizzle";
import { withLease as withMemoryLease } from "@/lib/repositories/memory";
import { cronEvalDeps, CYCLE_LEASE_TTL_MS } from "@/lib/cron/runtime";

// The scheduled jobs (SPEC-BE §10, plan Task 15). Each runner is the whole
// job — its route is a thin guard-and-JSON adapter and its script passes
// the same call through, so a scheduled fire, an on-demand run, and a test
// exercise identical code over the same single-flight lease.

/** Per-member persistence status after the cycle's snapshot (§10). */
export type MemberPersistence = {
  rwaId: string;
  cohortHash: string | null;
  count: number;
  ok: boolean;
  resetReason?: "MISSING" | "STALE" | "SIGN_CHANGE" | "HASH_CHANGE";
};

export type SnapshotOutcome = {
  cycleId: string;
  rows: WatchlistRow[];
  skipped: { rwaId: string; reason: string }[];
  editionRecorded: boolean;
  persistence: MemberPersistence[];
};

export type SnapshotJobDeps = EvalDeps & {
  /** Cycle-level lease tuning (tests shrink the poll; production defaults). */
  lease?: { maxWaitMs?: number; pollMs?: number };
  /** Deterministic cycle id for tests; production stamps the wall clock. */
  cycleId?: string;
};

/** The §10 cycle-level single-flight key: manual and scheduled serialize. */
export const CYCLE_LEASE_KEY = "cron:snapshot-cycle";

function underCycleLease<T>(
  deps: EvalDeps,
  opts: { maxWaitMs?: number; pollMs?: number } | undefined,
  fn: () => Promise<T>,
): Promise<T> {
  const leaseOpts = {
    maxWaitMs: opts?.maxWaitMs ?? LEASE_MAX_WAIT_MS,
    pollMs: opts?.pollMs ?? LEASE_POLL_MS,
  };
  return deps.db === undefined
    ? withMemoryLease(CYCLE_LEASE_KEY, CYCLE_LEASE_TTL_MS, fn, leaseOpts)
    : withDbLease(deps.db, CYCLE_LEASE_KEY, CYCLE_LEASE_TTL_MS, fn, leaseOpts);
}

/**
 * The snapshot job: one watchlist cycle, then the §10 persistence read per
 * member with a frozen cohort — hourly, following the snapshot. The whole
 * run holds the cycle-level lease the on-demand trigger shares, so a manual
 * run and a scheduled fire never overlap. `evaluateMember` already computed
 * each candidate's persistence from the snapshot this cycle appended, so
 * the per-member read is idempotent — no second snapshot, no double-count.
 * A non-null edition draft is recorded as the weekly job's latest-cycle
 * handoff before the lease releases.
 */
export async function runSnapshotCycle(
  deps?: SnapshotJobDeps,
): Promise<SnapshotOutcome> {
  const evalDeps: EvalDeps = deps ?? cronEvalDeps();
  return underCycleLease(evalDeps, deps?.lease, async () => {
    const cycleId = deps?.cycleId ?? `cycle_${nowIso()}`;
    const result = await runCycle({ cycleId, deps: evalDeps });

    const persistence: MemberPersistence[] = [];
    for (const row of result.rows) {
      const cohort = await evalDeps.repos.cohorts.latestByCanonicalId(row.rwaId);
      if (cohort === null) continue; // no frozen cohort — persistence has no chain
      const status = await runPersistence(row.rwaId, evalDeps);
      persistence.push({ rwaId: row.rwaId, ...status });
    }

    const editionRecorded = result.editionDraft !== null;
    if (result.editionDraft !== null) {
      await recordLatestEditionDraft(result.editionDraft, evalDeps.repos);
    }
    return {
      cycleId,
      rows: result.rows,
      skipped: result.skipped,
      editionRecorded,
      persistence,
    };
  });
}

// ——— usage (§4.4: `/key` polled 15-min + after each run) ———

function productionUsageDeps(): {
  repos: Repos;
  client: Pick<CoinGeckoClient, "key">;
} {
  const evalDeps = cronEvalDeps();
  return { repos: evalDeps.repos, client: evalDeps.client };
}

export type UsagePollOutcome = {
  /** The fresh `/key` poll succeeded (a failure restores the prior entry). */
  polled: boolean;
  /** `current_remaining_monthly_calls` from the stored entry; unknown → null. */
  keyRemaining: number | null;
  /** The §4.4 circuit breaker verdict over the projection and the credit. */
  breakerOpen: boolean;
  /** The contingency-bearing 14-day projection the breaker compares. */
  projectedNeed: number;
};

/**
 * The usage job's 15-min half: poll `/key` fresh (the 15-min cache entry is
 * dropped first, exactly like the cycle's after-run poll), let the client
 * store the entry, then evaluate the breaker over the stored credit. A
 * failed poll restores the prior entry and keeps the stored `/key` value
 * the breaker's input — the same catch-and-restore posture as the cycle.
 * An open breaker is recorded as an audit event: the next cycle's own
 * breaker check enforces the pause, this job makes the verdict visible.
 */
export async function runUsagePoll(deps?: {
  repos: Repos;
  client: Pick<CoinGeckoClient, "key">;
  now?: () => Date;
}): Promise<UsagePollOutcome> {
  const runtime = deps ?? productionUsageDeps();
  const at = (deps?.now ?? (() => new Date()))().toISOString();

  const prior = await runtime.repos.cache.get(KEY_CACHE_KEY);
  await runtime.repos.cache.delete(KEY_CACHE_KEY);
  let polled = true;
  try {
    await runtime.client.key();
  } catch {
    if (prior !== null) await runtime.repos.cache.put(prior);
    polled = false;
  }

  const stored = polled ? await runtime.repos.cache.get(KEY_CACHE_KEY) : prior;
  const parsed = stored === null ? null : CgKeySchema.safeParse(stored.payload);
  const keyRemaining =
    parsed !== null && parsed.success
      ? parsed.data.current_remaining_monthly_calls
      : null;

  const recorder = new UsageRecorder(runtime.repos.usage, { keyRemaining });
  const projectedNeed = recorder.projection().withContingency;
  const breakerOpen = recorder.breakerOpen();
  if (breakerOpen) {
    await runtime.repos.audits.append({
      actor: "claimflow-cron",
      action: "usage.breaker_open",
      entityType: "budget",
      entityId: "cron-usage",
      at,
      beforeHash: null,
      afterHash: null,
    });
  }
  return { polled, keyRemaining, breakerOpen, projectedNeed };
}

// ——— weekly draft (§10: Monday 09:00 UTC, one draft per ISO week) ———

/**
 * The weekly job: draft the given ISO week (default: the current week) from
 * the latest cycle's recorded edition. Idempotent — an existing week row is
 * returned untouched (see `buildWeeklyDraft`); a week with no recorded
 * edition stays null.
 */
export async function runWeeklyDraft(
  deps?: EvalDeps,
  weekStart?: string,
): Promise<Edition | null> {
  const evalDeps: EvalDeps = deps ?? cronEvalDeps();
  const week = weekStart ?? weekStartOf(evalDeps.now());
  return buildWeeklyDraft(week, {
    repos: evalDeps.repos,
    latestEditionDraft: () => readLatestEditionDraft(evalDeps.repos),
  });
}

// ——— retention (§10: delete expired non-publication bundles only) ———

export type RetentionOutcome = {
  /** The retention horizon in days (§10: 90). */
  days: number;
  /** Expired non-publication source calls deleted by this run. */
  deletedSourceCalls: number;
};

/**
 * The retention job: delete `source_calls` rows older than 90 days that are
 * not linked to a publication. Publication-linked calls are the §4.5
 * evidence manifest — kept forever; audit rows are append-only by design
 * and have no deletion path at all.
 */
export async function runRetention(deps?: {
  repos: Repos;
  /** Present for call-site symmetry; the cutoff lives inside the repos. */
  now?: () => Date;
}): Promise<RetentionOutcome> {
  const repos = deps?.repos ?? cronEvalDeps().repos;
  const days = 90;
  const deletedSourceCalls = await repos.sourceCalls.deleteNonPublicationOlderThan(days);
  return { days, deletedSourceCalls };
}

// ——— discovery + cohort refresh (§10, §3.4, §7.1) ———

export type DiscoveryOutcome = {
  rwaId: string;
  eligible: boolean;
  reason?: string;
  /** A changed cohort was proposed as a new cohort row (new cohortHash). */
  proposed: boolean;
  cohortHash?: string | null;
  previousCohortHash?: string | null;
};

export type DiscoveryJobDeps = EvalDeps & {
  /** The §10 refresh's own single-flight key (per member, per window). */
  now?: () => Date;
};

/**
 * The discovery job: per ratified member, build the §3.4 dossier; when the
 * eligible cohort's membership or target differs from the frozen row, it
 * proposes a NEW cohort row (new `cohortHash`) — additive, never
 * retroactive (§7.1 step 5): the previous row stays and persistence history
 * bound to its hash is untouched. The proposal computes the same pinned
 * inputs the evaluation freeze would (approved-terms membership, target by
 * qualified volume, baseHour from the window's buckets), so the editor's
 * ratify flow and the next snapshot's resolve see one consistent hash.
 * Failures leave the previous cohort untouched.
 */
export async function runDiscovery(deps?: DiscoveryJobDeps): Promise<DiscoveryOutcome[]> {
  const evalDeps: EvalDeps = deps ?? cronEvalDeps();
  const now = deps?.now ?? evalDeps.now;
  const rows = await evalDeps.repos.watchlist.all();
  // The discovery run bills as one §4.4 usage cycle — every upstream call
  // lands in the ledger and the per-cycle ceiling applies; a crossing stops
  // the remaining members with a named status instead of overspending.
  const recorder = new UsageRecorder(evalDeps.repos.usage);
  recorder.startCycle(`discovery:${nowIso()}`);
  evalDeps.client.setUsage(recorder);
  const outcomes: DiscoveryOutcome[] = [];
  for (const row of rows) {
    try {
      outcomes.push(await discoverMember(row, evalDeps, now));
    } catch (error) {
      if (!(error instanceof BudgetExceededError)) throw error;
      outcomes.push({ rwaId: row.rwaId, eligible: false, reason: "RATE_LIMITED", proposed: false });
    }
  }
  return outcomes;
}

async function discoverMember(
  row: WatchlistRow,
  deps: EvalDeps,
  now: () => Date,
): Promise<DiscoveryOutcome> {
  const dossier = await buildDossier(row.rwaId, dossierDeps(deps.client));
  if (!dossier.eligible || dossier.targetIssuerId === null) {
    return { rwaId: row.rwaId, eligible: false, reason: dossier.reason, proposed: false };
  }

  // §7.1 bootstrap: discovery is the first time the registry sees these
  // issuers, so persist every not-yet-registered one as `unreviewed`.
  // Idempotent by construction — only rows `byId` returned null for are
  // written, so an editor's approved/rejected verdict is never overwritten;
  // the approved-filter below still excludes them until review.
  for (const issuer of dossier.issuers) {
    if ((await deps.repos.issuers.byId(issuer.issuerId)) !== null) continue;
    await deps.repos.issuers.put({
      id: issuer.issuerId,
      name: issuer.name,
      termsUrl: `https://www.coingecko.com/en/coins/${issuer.coinId}`,
      termsReviewStatus: "unreviewed",
      reviewer: "discovery bootstrap (pre-review)",
    });
  }

  // §7.1 step 4: identity/terms review that cannot be established excludes
  // the issuer before the pin — the same filter the evaluation freeze runs.
  const approved: typeof dossier.issuers = [];
  for (const issuer of dossier.issuers) {
    const record = await deps.repos.issuers.byId(issuer.issuerId);
    if (record !== null && record.termsReviewStatus === "approved") approved.push(issuer);
  }
  let target: (typeof approved)[number] | null = null;
  for (const member of approved) {
    if (member.solanaAddress === null || !member.floorsPassed) continue;
    if (
      target === null ||
      member.qualifiedVolumeUsd > target.qualifiedVolumeUsd ||
      (member.qualifiedVolumeUsd === target.qualifiedVolumeUsd &&
        member.issuerId < target.issuerId)
    ) {
      target = member;
    }
  }
  if (approved.length < MIN_COHORT_ISSUERS || target === null) {
    return {
      rwaId: row.rwaId,
      eligible: false,
      reason: target === null ? "SOLANA_TARGET_REQUIRED" : "INSUFFICIENT_ISSUERS",
      proposed: false,
    };
  }

  const issuerIds = approved.map((member) => member.issuerId).sort();
  const coinToIssuer = new Map(
    dossier.issuers.map((member) => [member.coinId, member.issuerId]),
  );
  const latest = await deps.repos.cohorts.latestByCanonicalId(row.rwaId);
  if (
    latest !== null &&
    !(await cohortHasDrifted(
      latest,
      coinToIssuer,
      issuerIds,
      target.issuerId,
      now().getTime(),
    ))
  ) {
    return {
      rwaId: row.rwaId,
      eligible: true,
      proposed: false,
      cohortHash: latest.cohortHash,
    };
  }

  // Changed: compute the pinned inputs from the window's charts and put the
  // new row. Any failure here leaves the previous cohort untouched (§10).
  const charts = new Map<string, PricePoint[]>();
  for (const member of approved) {
    const chart = await deps.client.marketChart(member.coinId);
    const points: PricePoint[] = [];
    for (const [ts, price] of chart.data.prices) {
      if (!(price > 0)) continue;
      points.push({
        coinId: member.coinId,
        bucketMs: bucketOf(ts),
        priceUsd: price,
        sourceHash: chart.meta.responseHash,
      });
    }
    charts.set(member.coinId, points);
  }
  const series = buildBuckets(charts);
  const baseHour = selectBaseHour(series);
  if (baseHour === null) {
    return { rwaId: row.rwaId, eligible: true, reason: "INSUFFICIENT_DATA", proposed: false };
  }
  const frozen = freezeCohort({
    canonicalId: row.rwaId,
    targetIssuerId: target.issuerId,
    issuerIds,
    baseHour,
    formulaVersion: FORMULA_VERSION,
  });
  await deps.repos.cohorts.put({
    cohortHash: frozen.cohortHash,
    canonicalId: row.rwaId,
    issuerTokenIds: approved.map((member) => member.coinId).sort(),
    // Epoch-ms full precision — the column is bigint (mode "number");
    // never truncate to fit a narrower scale.
    baseHour,
    formulaVersion: FORMULA_VERSION,
    createdAt: now().toISOString(),
    completeBucketCount: completeBucketCount(series),
  });
  await deps.repos.audits.append({
    actor: "claimflow-cron",
    action: "discovery.cohort_proposed",
    entityType: "cohort",
    entityId: frozen.cohortHash,
    at: now().toISOString(),
    beforeHash: latest?.cohortHash ?? null,
    afterHash: frozen.cohortHash,
  });
  return {
    rwaId: row.rwaId,
    eligible: true,
    proposed: true,
    cohortHash: frozen.cohortHash,
    previousCohortHash: latest?.cohortHash ?? null,
  };
}

function dossierDeps(client: CoinGeckoClient): DossierDeps {
  return {
    detail: async (id: string): Promise<RwaDetail> => (await client.rwaDetail(id)).data,
    markets: async (ids: string[]): Promise<MarketRow[]> => (await client.markets(ids)).data,
    tickers: async (rwaId: string): Promise<TickerPage> => (await client.tickers(rwaId)).data,
  };
}

/**
 * Whether the frozen row's pinned membership/target still matches what the
 * dossier now implies — the resolveFrozenCohort recovery: the pinned target
 * is whichever Solana candidate reproduces the stored cohortHash. Missing
 * tokens or an unreproducible hash are drift, and drift is the discovery
 * job's refresh trigger — never the evaluator's.
 */
export async function cohortHasDrifted(
  latest: { cohortHash: string; canonicalId: string; issuerTokenIds: string[]; baseHour: number; formulaVersion: string },
  coinToIssuer: Map<string, string>,
  issuerIds: string[],
  targetIssuerId: string,
  nowMs: number,
): Promise<boolean> {
  // Age-out: the evaluator (evaluate.ts) stops with INSUFFICIENT_DATA the
  // moment the pinned baseHour bucket falls outside the trailing
  // CHART_WINDOW_MS chart window — the same span `market_chart(days: 7)`
  // returns. Share that predicate (formula/constants.ts) so the two sites
  // cannot drift apart: an expired pin is drift, and drift is discovery's
  // refresh trigger, so the next tick re-freezes with a current baseHour
  // instead of the gate dead-zoning forever. The pinned membership,
  // target, and decisions of record are otherwise untouched.
  if (nowMs - latest.baseHour >= CHART_WINDOW_MS) return true;
  const pinnedIssuerIds: string[] = [];
  for (const coinId of latest.issuerTokenIds) {
    const issuerId = coinToIssuer.get(coinId);
    if (issuerId === undefined) return true; // a frozen token left the detail — drift
    pinnedIssuerIds.push(issuerId);
  }
  if ([...pinnedIssuerIds].sort().join(",") !== [...issuerIds].sort().join(",")) return true;
  // The stored membership matches — recompute the freeze per Solana-deployed
  // candidate; exactly one must reproduce the stored hash.
  const candidates = [...coinToIssuer.entries()]
    .filter(([coinId]) => latest.issuerTokenIds.includes(coinId))
    .map(([, issuerId]) => issuerId);
  for (const candidate of [...new Set(candidates)]) {
    const hash = freezeCohort({
      canonicalId: latest.canonicalId,
      targetIssuerId: candidate,
      issuerIds: pinnedIssuerIds,
      baseHour: latest.baseHour,
      formulaVersion: latest.formulaVersion,
    }).cohortHash;
    if (hash === latest.cohortHash) return candidate !== targetIssuerId;
  }
  return true; // no candidate reproduces the pinned hash — drift
}

// ——— revisions route adapter ———

/**
 * The revisions job over the real runtime: reconcile the §9.4 window and
 * rebuild the affected member's newest evaluation version via
 * `evaluateMember`. One usage cycle bills the whole run — chart reads land
 * in cycle scope, each rebuilt evaluation in its member's scope (≤ 25
 * calls, §4.4) — so the ledger and the ceilings see the reconciliation.
 */
export async function runRevisions(deps?: EvalDeps): Promise<RevisionOutcome[]> {
  const evalDeps: EvalDeps = deps ?? cronEvalDeps();
  const recorder = new UsageRecorder(evalDeps.repos.usage);
  recorder.startCycle(`revision:${nowIso()}`);
  evalDeps.client.setUsage(recorder);
  try {
    return await reconcileRevisions({
      repos: evalDeps.repos,
      client: evalDeps.client,
      now: evalDeps.now,
      evaluate: async (claim) => {
        recorder.startMember(claim.canonicalId);
        const rows = await evalDeps.repos.watchlist.all();
        const slot = rows.find((row) => row.rwaId === claim.canonicalId)?.slot ?? 1;
        const outcome = await evaluateMember(claim.canonicalId, slot, evalDeps);
        recorder.endMember();
        return { claimId: outcome.claim?.claimId ?? null };
      },
    });
  } catch (error) {
    if (!(error instanceof BudgetExceededError)) throw error;
    // §4.4: a cycle-ceiling crossing during the scan's own chart fetches
    // stops the run with the named taxonomy — never a 500. Claims already
    // reconciled keep their durable records, and the next 6 h fire
    // re-covers the remaining claims while they sit inside their window.
    return [{ claimId: null, status: "RATE_LIMITED" }];
  }
}
