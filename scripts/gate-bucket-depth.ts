import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierDeps } from "../src/lib/cohort/select";
import type { MarketRow, RwaDetail, TickerPage } from "../src/lib/cg/schemas";
import { CoinGeckoClient, RateLimiter } from "../src/lib/cg/client";
import { createMemoryRepos } from "../src/lib/repositories/memory";
import { requireEnv } from "../src/lib/env";
import { loadDotEnv } from "./lib/dotenv";
import {
  bucketOf,
  buildBuckets,
  completeBucketCount,
  selectBaseHour,
  type PricePoint,
} from "../src/lib/formula/path";

// Gate G4 — bucket depth on real data (Day-1 gate step, SPEC-BE §3.1 G4).
// For each ratified watchlist member: resolve the cohort via buildDossier,
// fetch the 7-day hourly market chart per cohort coin (≥ 3 s spacing enforced
// by the Task 8 limiter at its 20 req/min sustained default), bucket the
// prices, and record the complete-bucket count and the window base hour.
// Pass criterion (§3.1 G4): ≥ 100 complete hourly buckets for the chosen
// cohort for EVERY member; grade A evidence needs ≥ 144 (§7.2). A bucket is
// complete only when every cohort issuer has a valid price — incomplete
// buckets are never interpolated or forward-filled. Fail action: "Re-select
// or accept a no-claim edition" — BLOCKED to RECTOR.
// The API key lives only in the request header and is never printed.

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const EVIDENCE_PATH = `${ROOT}/evidence/day-1/g4-bucket-depth.json`;
const CHART_DAYS = 7;
const MIN_COMPLETE_BUCKETS = 100;
const GRADE_A_BUCKETS = 144;

type MemberDepth = {
  rwaId: string;
  targetIssuerId: string;
  coinIds: number;
  baseHour: string;
  completeBuckets: number;
  gradeAEligible: boolean;
};

type MemberFailure = { rwaId: string; reason: string };

async function measureMember(
  rwaId: string,
  client: CoinGeckoClient,
  deps: DossierDeps,
): Promise<MemberDepth> {
  const dossier = await buildDossier(rwaId, deps);
  if (!dossier.eligible || dossier.targetIssuerId === null) {
    throw new Error(
      `cohort resolve failed for ${rwaId}: ${dossier.reason ?? "not eligible"}`,
    );
  }

  // Cohort membership at Day-1: the dossier's floor-passing issuers (§7.2
  // venue floors are the cohort-quality gate — an issuer with no qualified
  // venue volume has no evaluable price path, and including it would leave
  // zero complete buckets by construction). Only the target additionally
  // needs a Solana deployment; membership does not.
  const cohortIssuers = dossier.issuers.filter((issuer) => issuer.floorsPassed);
  if (cohortIssuers.length === 0) {
    throw new Error(`no floor-passing cohort issuers for ${rwaId}`);
  }

  // Charts per cohort coin, mapped exactly like the pipeline's chart→point
  // mapping: bucketMs = bucketOf(ts), non-positive prices dropped —
  // buildBuckets trusts its inputs (T4 review carry).
  const perIssuer = new Map<string, PricePoint[]>();
  for (const issuer of cohortIssuers) {
    const chart = await client.marketChart(issuer.coinId, CHART_DAYS);
    const points: PricePoint[] = [];
    for (const [ts, price] of chart.data.prices) {
      if (!(price > 0)) continue;
      points.push({
        coinId: issuer.coinId,
        bucketMs: bucketOf(ts),
        priceUsd: price,
        sourceHash: chart.meta.responseHash,
      });
    }
    perIssuer.set(issuer.coinId, points);
  }

  const series = buildBuckets(perIssuer);
  const completeBuckets = completeBucketCount(series);
  const baseHourMs = selectBaseHour(series);
  if (baseHourMs === null) {
    throw new Error(`no complete buckets for ${rwaId}`);
  }
  return {
    rwaId,
    targetIssuerId: dossier.targetIssuerId,
    coinIds: cohortIssuers.length,
    baseHour: new Date(baseHourMs).toISOString(),
    completeBuckets,
    gradeAEligible: completeBuckets >= GRADE_A_BUCKETS,
  };
}

async function runGate(): Promise<void> {
  loadDotEnv(`${ROOT}/.env`);
  requireEnv("COINGECKO_API_KEY");
  const memberIds = [
    requireEnv("WATCHLIST_1_ID"),
    requireEnv("WATCHLIST_2_ID"),
    requireEnv("WATCHLIST_3_ID"),
  ];

  let upstreamCalls = 0;
  const client = new CoinGeckoClient({
    apiKey: requireEnv("COINGECKO_API_KEY"),
    // Sustained 20 req/min ⇒ ≥ 3 s spacing between attempts; ≤ 4 concurrent.
    limiter: new RateLimiter(),
    cache: createMemoryRepos().cache,
    usage: {
      count: () => {
        upstreamCalls += 1;
      },
    },
  });
  const deps: DossierDeps = {
    detail: async (id: string): Promise<RwaDetail> =>
      (await client.rwaDetail(id)).data,
    markets: async (ids: string[]): Promise<MarketRow[]> =>
      (await client.markets(ids)).data,
    tickers: async (rwaId: string): Promise<TickerPage> =>
      (await client.tickers(rwaId)).data,
  };

  const members: MemberDepth[] = [];
  const failures: MemberFailure[] = [];
  for (const rwaId of memberIds) {
    try {
      const depth = await measureMember(rwaId, client, deps);
      members.push(depth);
      console.log(
        `${rwaId}: ${depth.completeBuckets} complete buckets over ${depth.coinIds} coins, baseHour ${depth.baseHour}${depth.gradeAEligible ? ", grade-A eligible" : ""}`,
      );
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.message : String(error);
      failures.push({ rwaId, reason });
      console.error(`${rwaId}: ${reason}`);
    }
  }

  const pass =
    failures.length === 0 &&
    members.every((member) => member.completeBuckets >= MIN_COMPLETE_BUCKETS);

  const evidence = {
    gate: "G4",
    checkedAt: new Date().toISOString(),
    cohortDefinition:
      "dossier issuers passing the §7.2 venue floors (evaluable cohort material at Day-1; only the target additionally needs a Solana deployment)",
    windowDays: CHART_DAYS,
    passCriteria: {
      minCompleteBuckets: MIN_COMPLETE_BUCKETS,
      gradeABuckets: GRADE_A_BUCKETS,
    },
    upstreamCalls,
    members,
    failures,
    pass,
  };
  writeFileSync(EVIDENCE_PATH, `${JSON.stringify(evidence, null, 2)}\n`);
  console.log(`wrote ${EVIDENCE_PATH}`);

  if (!pass) {
    console.error(
      `G4 FAIL: every member needs ≥ ${MIN_COMPLETE_BUCKETS} complete hourly buckets on real data — re-select or accept a no-claim edition; BLOCKED to RECTOR`,
    );
    process.exit(1);
  }
}

runGate().catch((error: unknown) => {
  console.error(
    `G4 bucket depth failed: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
});
