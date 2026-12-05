import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { fileURLToPath } from "node:url";
import {
  CoinsMarketsSchema,
  MarketRowSchema,
  RwaDetailSchema,
  RwaListSchema,
  RwasTickersSchema,
  TickerSchema,
  type MarketRow,
  type RwaDetail,
  type TickerPage,
} from "../src/lib/cg/schemas";
import { projectBudget } from "../src/lib/budget/projection";
import { rankCandidates, buildDossier } from "../src/lib/cohort/select";
import { loadDotEnv } from "./lib/dotenv";

// Gate G3 — cohort selection dossier (Day-1 gate step, SPEC-BE §3.4).
// Enumerates /rwas/list per asset type, fetches cohort details per candidate
// (≥ 3 s spacing, far under the 20 req/min sustained budget), pre-filters to
// candidates with ≥ 4 issuers and ≥ 1 Solana platform address, then fetches
// /coins/markets (≤ 250-id batches) and /rwas/{id}/tickers only for that
// shortlist — bounding the call cost. Emits the full dossier evidence and
// the ranked eligible shortlist for RECTOR ratification.
// Pass criterion: ≥ 3 eligible candidates; fewer ⇒ stop and re-rank.
// The API key lives only in the request header and is never printed.

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const EVIDENCE_DIR = `${ROOT}/evidence/day-1`;
// Sweep checkpoint — throwaway, lives under node_modules so it can never be
// committed, deleted once the gate completes.
const CHECKPOINT_PATH = `${ROOT}/node_modules/.g3-detail-checkpoint.jsonl`;
const BASE_URL = "https://pro-api.coingecko.com/api/v3";
const SPACING_MS = 3100;
const MARKETS_BATCH = 100;
const LIST_ASSET_TYPES = ["stock", "commodity", "etf"] as const;
const REQUIRED_ELIGIBLE = 3;
const PER_EVAL_CALLS = 25;

class MissingEnvError extends Error {
  constructor(name: string) {
    super(`Missing required environment variable: ${name}`);
    this.name = "MissingEnvError";
  }
}

/** Fetch failure carrying the HTTP status so callers can adapt (e.g. 414). */
class UpstreamStatusError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "UpstreamStatusError";
  }
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === "") throw new MissingEnvError(name);
  return value;
}

function sleep(ms: number): Promise<void> {
  const { promise, resolve } = Promise.withResolvers<void>();
  setTimeout(resolve, ms);
  return promise;
}

// Retry only transient 429/5xx with exponential backoff and full jitter,
// ≤ 3 attempts (SPEC-BE §4.4). Exhaustion stops the gate: RATE_LIMITED for
// 429, UPSTREAM_UNAVAILABLE for 5xx. Every other status fails immediately —
// sanitized message, no body, no key.
async function fetchJson(path: string, apiKey: string): Promise<string> {
  let lastStatus = 0;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    if (attempt > 1) {
      const ceilingMs = 1000 * 2 ** (attempt - 1);
      await sleep(Math.floor(Math.random() * ceilingMs));
    }
    const response = await fetch(`${BASE_URL}${path}`, {
      headers: { "x-cg-pro-api-key": apiKey, accept: "application/json" },
    });
    if (response.ok) return response.text();
    lastStatus = response.status;
    const transient = response.status === 429 || response.status >= 500;
    if (!transient) break;
  }
  if (lastStatus === 429) {
    throw new UpstreamStatusError(429, `RATE_LIMITED: retries exhausted for ${path}`);
  }
  if (lastStatus >= 500) {
    throw new UpstreamStatusError(lastStatus, `UPSTREAM_UNAVAILABLE: HTTP ${lastStatus} for ${path}`);
  }
  throw new UpstreamStatusError(lastStatus, `non-retryable HTTP ${lastStatus} for ${path}`);
}

type CandidateRef = { id: string; symbol: string; name: string; assetType: string };

async function capture(): Promise<void> {
  loadDotEnv(`${ROOT}/.env`);
  const apiKey = requireEnv("COINGECKO_API_KEY");
  const callCounts = { list: 0, detail: 0, marketsBatches: 0, tickers: 0 };

  // 1. RWA discovery — one filtered list per asset type (the list schema
  //    pins asset_type to these three values).
  const byId = new Map<string, CandidateRef>();
  for (const assetType of LIST_ASSET_TYPES) {
    const body = await fetchJson(`/rwas/list?asset_type=${assetType}`, apiKey);
    const rows = RwaListSchema.parse(JSON.parse(body));
    for (const row of rows) {
      byId.set(row.id, {
        id: row.id,
        symbol: row.symbol,
        name: row.name,
        assetType: row.asset_type,
      });
    }
    callCounts.list += 1;
    console.log(`list ${assetType}: ${rows.length} rows`);
    await sleep(SPACING_MS);
  }
  const candidates = [...byId.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
  console.log(`candidates: ${candidates.length}`);

  // 2. Cohort details per candidate (§3.4 step 2) + cheap pre-filter (§7.1).
  // Every validated detail is appended to the checkpoint JSONL so an
  // interrupted sweep resumes without re-spending upstream calls.
  const details = new Map<string, RwaDetail>();
  if (existsSync(CHECKPOINT_PATH)) {
    for (const line of readFileSync(CHECKPOINT_PATH, "utf8").split("\n")) {
      if (line.trim() === "") continue;
      const detail = RwaDetailSchema.parse(JSON.parse(line) as unknown);
      details.set(detail.id, detail);
    }
    console.log(`resume: ${details.size} details from checkpoint`);
  }
  const prefilter = new Map<string, { issuerCount: number; solanaIssuerCount: number }>();
  const shortlist: CandidateRef[] = [];
  for (const [index, candidate] of candidates.entries()) {
    let detail = details.get(candidate.id);
    if (detail === undefined) {
      if (index > 0) await sleep(SPACING_MS);
      const body = await fetchJson(
        `/rwas/${candidate.id}?tokens=true&tokenized_market_data=true`,
        apiKey,
      );
      detail = RwaDetailSchema.parse(JSON.parse(body) as unknown);
      details.set(candidate.id, detail);
      appendFileSync(CHECKPOINT_PATH, `${JSON.stringify(detail)}\n`);
      callCounts.detail += 1;
    }

    const issuerIds = new Set<string>();
    let solanaIssuers = 0;
    for (const token of detail.tokens) {
      // §7.1 step 2: a token needs at least one network address.
      if (Object.keys(token.platforms).length === 0) continue;
      const before = issuerIds.size;
      issuerIds.add(token.issuer_details.id);
      if (issuerIds.size > before && token.platforms.solana) {
        solanaIssuers += 1;
      }
    }
    prefilter.set(candidate.id, {
      issuerCount: issuerIds.size,
      solanaIssuerCount: solanaIssuers,
    });
    if (issuerIds.size >= 4 && solanaIssuers >= 1) shortlist.push(candidate);
    if ((index + 1) % 20 === 0 || index + 1 === candidates.length) {
      console.log(`detail ${index + 1}/${candidates.length} fetched`);
    }
  }
  console.log(`shortlist (≥4 issuers, ≥1 solana): ${shortlist.length}`);

  // 3. /coins/markets for every shortlisted token, in ≤ 250-id batches.
  // Batched at 100 ids with explicit per_page: 250 long RWA token ids
  // overflow the upstream URI limit (HTTP 414, observed live), and the
  // endpoint defaults to per_page=100, silently dropping rows for larger
  // id batches. A residual 414 on an unusually long batch halves it.
  const fetchMarketsBatch = async (batch: string[]): Promise<MarketRow[]> => {
    const request = async (ids: string[]): Promise<MarketRow[]> => {
      const body = await fetchJson(
        `/coins/markets?vs_currency=usd&per_page=${ids.length}&page=1&ids=${ids.join(",")}`,
        apiKey,
      );
      const raw = JSON.parse(body) as unknown;
      // Tolerant per-row parse: a data-less token row (null price/volume/
      // last_updated, observed live) is not market evidence — it is excluded
      // and its token ranks as row-less, exactly like the is_stale/is_anomaly
      // venue-evidence exclusion. The zod contract stays strict for runtime.
      const usable: unknown[] = [];
      let dropped = 0;
      if (Array.isArray(raw)) {
        for (const row of raw) {
          try {
            usable.push(MarketRowSchema.parse(row));
          } catch {
            dropped += 1;
          }
        }
      }
      if (dropped > 0) {
        console.log(`markets: excluded ${dropped} data-less row(s)`);
      }
      return CoinsMarketsSchema.parse(usable);
    };
    try {
      return await request(batch);
    } catch (error) {
      if (
        error instanceof UpstreamStatusError &&
        error.status === 414 &&
        batch.length > 20
      ) {
        const mid = Math.floor(batch.length / 2);
        await sleep(SPACING_MS);
        return [
          ...(await request(batch.slice(0, mid))),
          ...(await request(batch.slice(mid))),
        ];
      }
      throw error;
    }
  };
  const marketsByCoin = new Map<string, MarketRow>();
  const coinIds = [
    ...new Set(
      shortlist.flatMap((candidate) =>
        (details.get(candidate.id)?.tokens ?? [])
          .filter((token) => Object.keys(token.platforms).length > 0)
          .map((token) => token.id),
      ),
    ),
  ].sort();
  for (let start = 0; start < coinIds.length; start += MARKETS_BATCH) {
    if (start > 0) await sleep(SPACING_MS);
    const batch = coinIds.slice(start, start + MARKETS_BATCH);
    const rows = await fetchMarketsBatch(batch);
    for (const row of rows) marketsByCoin.set(row.id, row);
    callCounts.marketsBatches += 1;
    console.log(
      `markets batch ${callCounts.marketsBatches}: ${rows.length}/${batch.length} rows`,
    );
  }

  // 4. /rwas/{id}/tickers per shortlisted candidate, memoized for buildDossier.
  // Ticker items are parsed individually: a data-less entry (null last/
  // converted volumes, observed variance on sibling endpoints) is excluded
  // from venue evidence instead of stopping the gate — the page envelope and
  // every kept ticker still satisfy the strict schema.
  const tickersByRwa = new Map<string, TickerPage>();
  for (const [index, candidate] of shortlist.entries()) {
    if (index > 0) await sleep(SPACING_MS);
    const body = await fetchJson(
      `/rwas/${candidate.id}/tickers?depth=true&dex_pair_format=symbol`,
      apiKey,
    );
    const raw = JSON.parse(body) as { name?: unknown; tickers?: unknown };
    const usable: unknown[] = [];
    let dropped = 0;
    for (const item of Array.isArray(raw.tickers) ? raw.tickers : []) {
      try {
        usable.push(TickerSchema.parse(item));
      } catch {
        dropped += 1;
      }
    }
    if (dropped > 0) {
      console.log(`tickers ${candidate.id}: excluded ${dropped} data-less item(s)`);
    }
    tickersByRwa.set(
      candidate.id,
      RwasTickersSchema.parse({ ...raw, tickers: usable }),
    );
    callCounts.tickers += 1;
    console.log(`tickers ${index + 1}/${shortlist.length} fetched`);
  }

  // 5. Dossiers — deps serve from the memoized maps, zero extra calls.
  const dossiers = [];
  for (const candidate of shortlist) {
    const dossier = await buildDossier(candidate.id, {
      detail: async (id) => {
        const detail = details.get(id);
        if (detail === undefined) throw new Error(`no captured detail for ${id}`);
        return detail;
      },
      markets: async (ids) =>
        ids.flatMap((id) => {
          const row = marketsByCoin.get(id);
          return row === undefined ? [] : [row];
        }),
      tickers: async (id) => {
        const page = tickersByRwa.get(id);
        if (page === undefined) throw new Error(`no captured tickers for ${id}`);
        return page;
      },
    });
    dossiers.push({ ...dossier, assetType: candidate.assetType });
    console.log(
      `dossier ${candidate.id}: eligible=${dossier.eligible} reason=${dossier.reason ?? "-"}`,
    );
  }

  // 6. Candidates that failed the cheap pre-filter — same selection reasons,
  //    computable from detail alone; no markets/tickers were fetched for them.
  const notShortlisted = candidates
    .filter((candidate) => !shortlist.some((s) => s.id === candidate.id))
    .map((candidate) => {
      const counts = prefilter.get(candidate.id);
      const tooFew = (counts?.issuerCount ?? 0) < 4;
      return {
        rwaId: candidate.id,
        symbol: candidate.symbol,
        name: candidate.name,
        assetType: candidate.assetType,
        issuerCount: counts?.issuerCount ?? 0,
        solanaIssuerCount: counts?.solanaIssuerCount ?? 0,
        reason: tooFew ? "INSUFFICIENT_ISSUERS" : "SOLANA_TARGET_REQUIRED",
      };
    });

  const ranked = rankCandidates(dossiers);
  const eligible = ranked.filter((dossier) => dossier.eligible);
  const budgetPerMember = projectBudget(1, PER_EVAL_CALLS, 24, 14, 0.5);
  const budgetWatchlist = projectBudget(3, PER_EVAL_CALLS, 24, 14, 0.5);
  const totalCalls = Object.values(callCounts).reduce((a, b) => a + b, 0);
  const generatedAt = new Date().toISOString();

  mkdirSync(EVIDENCE_DIR, { recursive: true });
  const evidence = {
    gate: "G3",
    generatedAt,
    passCriterion: "≥ 3 eligible candidates (SPEC-BE §3.4)",
    eligibleCount: eligible.length,
    pass: eligible.length >= REQUIRED_ELIGIBLE,
    callBudget: { ...callCounts, total: totalCalls, spacingMs: SPACING_MS },
    budgetPerMember,
    budgetWatchlist,
    dossiers: ranked,
    notShortlisted,
  };
  writeFileSync(
    `${EVIDENCE_DIR}/g3-dossier.json`,
    `${JSON.stringify(evidence, null, 2)}\n`,
  );

  // Ranked eligible shortlist for RECTOR ratification.
  const lines: string[] = [
    "# Gate G3 — cohort selection dossier (Day-1)",
    "",
    `Generated: ${generatedAt}`,
    "",
    `Candidates enumerated: ${candidates.length} (asset types: ${LIST_ASSET_TYPES.join(", ")}) · shortlisted: ${shortlist.length} · **eligible: ${eligible.length}** · pass criterion ≥ ${REQUIRED_ELIGIBLE}: ${eligible.length >= REQUIRED_ELIGIBLE ? "PASS" : "FAIL"}`,
    "",
    `Upstream calls: ${totalCalls} (list ${callCounts.list}, detail ${callCounts.detail}, markets batches ${callCounts.marketsBatches}, tickers ${callCounts.tickers}) at ≥ ${SPACING_MS / 1000}s spacing.`,
    "",
    `Projected budget: ≤ ${PER_EVAL_CALLS} calls per member per evaluation → ${budgetPerMember.raw14d} over 14 days per member (${budgetPerMember.withContingency} with 50% contingency); full K = 3 watchlist ${budgetWatchlist.perCycle}/cycle → ${budgetWatchlist.raw14d} (${budgetWatchlist.withContingency} with contingency), under the 60,000 gate G8 ceiling.`,
    "",
  ];

  if (eligible.length === 0) {
    lines.push("No eligible candidate — stop and re-rank (SPEC-BE §3.4).", "");
  } else {
    lines.push(
      "## Ranked eligible shortlist",
      "",
      "Eligible first, then aggregate qualified 24 h USD volume descending, ties by rwaId ascending.",
      "",
      "| Rank | RWA | Symbol | Issuers | Solana issuers | Qualified 24h volume (USD) | Target issuer | Target solana address |",
      "|---|---|---|---|---|---|---|---|",
    );
    eligible.forEach((dossier, index) => {
      const target = dossier.issuers.find(
        (issuer) => issuer.issuerId === dossier.targetIssuerId,
      );
      lines.push(
        `| ${index + 1} | ${dossier.rwaId} | ${dossier.symbol} | ${dossier.issuerCount} | ${dossier.solanaIssuerCount} | ${dossier.aggregateQualifiedVolumeUsd.toFixed(2)} | ${dossier.targetIssuerId} | ${target?.solanaAddress ?? "-"} |`,
      );
    });
    lines.push("");
    for (const dossier of eligible) {
      lines.push(
        `### ${dossier.rwaId} (${dossier.name})`,
        "",
        `Target: ${dossier.targetIssuerId} · cohort of ${dossier.issuerCount} issuers, ${dossier.solanaIssuerCount} Solana-deployed.`,
        "",
        "| Issuer | Coin id | Solana address | Qualified volume (USD) | Floors passed |",
        "|---|---|---|---|---|",
      );
      for (const issuer of dossier.issuers) {
        lines.push(
          `| ${issuer.issuerId} | ${issuer.coinId} | ${issuer.solanaAddress ?? "-"} | ${issuer.qualifiedVolumeUsd.toFixed(2)} | ${issuer.floorsPassed ? "yes" : "no"} |`,
        );
      }
      lines.push("");
    }
  }

  if (ranked.length !== eligible.length) {
    lines.push(
      "## Shortlisted but ineligible",
      "",
      "| RWA | Issuers | Solana issuers | Reason |",
      "|---|---|---|---|",
    );
    for (const dossier of ranked) {
      if (dossier.eligible) continue;
      lines.push(
        `| ${dossier.rwaId} | ${dossier.issuerCount} | ${dossier.solanaIssuerCount} | ${dossier.reason} |`,
      );
    }
    lines.push("");
  }
  lines.push(
    "## Not shortlisted (pre-filter)",
    "",
    "Failed the ≥ 4 issuers / ≥ 1 Solana address pre-filter from cohort details alone; no markets or ticker calls were spent on them.",
    "",
    "| RWA | Asset type | Issuers | Solana issuers | Reason |",
    "|---|---|---|---|---|",
  );
  for (const candidate of notShortlisted) {
    lines.push(
      `| ${candidate.rwaId} | ${candidate.assetType} | ${candidate.issuerCount} | ${candidate.solanaIssuerCount} | ${candidate.reason} |`,
    );
  }
  lines.push("");
  writeFileSync(`${EVIDENCE_DIR}/g3-dossier.md`, `${lines.join("\n")}\n`);
  if (existsSync(CHECKPOINT_PATH)) unlinkSync(CHECKPOINT_PATH);
  console.log(
    `wrote g3-dossier.json and g3-dossier.md: ${eligible.length} eligible of ${candidates.length} candidates`,
  );

  if (eligible.length < REQUIRED_ELIGIBLE) {
    console.error(
      `G3 FAIL: ${eligible.length} eligible candidates (< ${REQUIRED_ELIGIBLE}) — stop and re-rank per SPEC-BE §3.4; BLOCKED to RECTOR`,
    );
    process.exit(1);
  }
}

capture().catch((error: unknown) => {
  console.error(
    `G3 dossier failed: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
});
