import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { getDb, disconnectDb } from "../../src/lib/db";
import { seedDemoEdition } from "../../scripts/seed-demo";
import { createRepos } from "../../src/lib/repositories/types";
import { RWAS_LIST_CACHE_KEY } from "../../src/lib/cg/client";
import {
  SEED_CANONICAL_ID,
  SEED_CLAIM_ID,
  buildSyntheticSeed,
} from "../../tests/helpers/synthetic-fixtures";

// Seed the local throwaway e2e database (plan Task 37): the synthetic demo
// edition through the real publication service, plus the watchlist rows,
// the cached RWA list and one deliberately `STALE_CACHE` claim so the
// writer flow exercises a designed failure path. Offline only — the
// fixtures are visibly synthetic, and no external service is contacted.
//
// Run with DATABASE_URL pointed at the local Postgres only; the guard
// below refuses anything that is not loopback (the committed .env points
// at live Neon and must never be seeded from here).

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]", "::1"];

const databaseUrl = process.env.DATABASE_URL;
const databaseHost = databaseUrl === undefined ? null : new URL(databaseUrl).hostname;
if (databaseHost === null || !LOCAL_HOSTS.includes(databaseHost)) {
  throw new Error(
    "e2e seeding needs DATABASE_URL pointed at a local throwaway Postgres; " +
      "refusing to seed the configured database",
  );
}

/** The id of the deliberately stale claim (the forced failure path). */
const STALE_CLAIM_ID = "claim-stale-cache-e2e";

async function main(): Promise<void> {
  // The publication service records canonical URLs against the production
  // origin (ADR-014) — the same default scripts/seed-demo.ts uses.
  process.env.PUBLIC_BASE_URL ??= "https://claimflow.rectorspace.com";
  const db = getDb();
  const repos = createRepos("drizzle", db);

  // 1. The demo edition: claim, cohort, issuers, publication, evidence —
  //    through the real publication service. The export copy lands in a
  //    temp dir; the committed copy is not this script's business.
  const outDir = mkdtempSync(join(tmpdir(), "claimflow-e2e-"));
  mkdirSync(outDir, { recursive: true });
  const seed = buildSyntheticSeed();
  await seedDemoEdition({ repos, outDir });

  // 2. The cached /rwas/list the workspace selector reads (a pure cache
  //    read — the e2e never runs discovery).
  await repos.cache.put({
    key: RWAS_LIST_CACHE_KEY,
    payload: [
      {
        id: SEED_CANONICAL_ID,
        symbol: "SYNGLD",
        name: "Synthetic Gold",
        asset_type: "commodity",
      },
      {
        id: "synthetic-nvidia",
        symbol: "SYNNV",
        name: "Synthetic Nvidia",
        asset_type: "stock",
      },
      {
        id: "direxion-daily-semi-bull-3x-etf",
        symbol: "SYNSOI",
        name: "Synthetic SOXL",
        asset_type: "etf",
      },
    ],
    fetchedAt: seed.claim.completedAt,
    asOf: seed.claim.completedAt,
    cacheStatus: "LIVE",
    responseHash: `e2e-${seed.claim.completedAt}`,
  });

  // 3. The watchlist's K = 3 rows: claim-detected, blocked (STALE_CACHE),
  //    no-claim — one designed state each.
  await repos.watchlist.upsert({
    rwaId: SEED_CANONICAL_ID,
    slot: 1,
    status: "claim-detected",
    candidateZ: seed.claim.robustScore,
    lastCycleAt: seed.claim.completedAt,
    cohortHash: seed.claim.cohortHash,
  });
  await repos.watchlist.upsert({
    rwaId: "synthetic-nvidia",
    slot: 2,
    status: "blocked",
    blockedReason: "STALE_CACHE",
    lastCycleAt: seed.claim.completedAt,
  });
  await repos.watchlist.upsert({
    rwaId: "direxion-daily-semi-bull-3x-etf",
    slot: 3,
    status: "no-claim",
    lastCycleAt: seed.claim.completedAt,
  });

  // 4. The forced failure path: a claim whose newest snapshot could only
  //    come from a stale cached response — non-VERIFIED, so its claim page
  //    renders the §9.2 gallery state instead of a card.
  await repos.claims.insert({
    claimId: STALE_CLAIM_ID,
    canonicalId: "synthetic-nvidia",
    issuerId: "issuer-synthetic-nvidia",
    formulaVersion: seed.claim.formulaVersion,
    cohortHash: seed.claim.cohortHash,
    baseHour: seed.claim.baseHour,
    asOf: seed.claim.asOf,
    completedAt: seed.claim.completedAt,
    sign: seed.claim.sign,
    currentDivergence: seed.claim.currentDivergence,
    medianDivergence: seed.claim.medianDivergence,
    mad: seed.claim.mad,
    robustScore: seed.claim.robustScore,
    persistenceCount: 0,
    evidenceGrade: "B",
    status: "STALE_CACHE",
    counterarguments: [
      "Only a stale cached response was available for this snapshot.",
    ],
  });

  process.stdout.write(
    `e2e seed ready: ${SEED_CLAIM_ID} (published), ${STALE_CLAIM_ID} (STALE_CACHE), 3 watchlist rows\n`,
  );
}

main()
  .then(async () => {
    await disconnectDb();
  })
  .catch((error: unknown) => {
    process.stderr.write(
      `e2e seeding failed: ${error instanceof Error ? error.message : String(error)}\n`,
    );
    process.exitCode = 1;
    void disconnectDb();
  });
