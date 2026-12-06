import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { getDb, disconnectDb } from "../src/lib/db";
import { buildEvidenceBundle } from "../src/lib/evidence/bundle";
import type { EvidenceBundleV1 } from "../src/lib/evidence/bundle";
import {
  publishClaim,
  type PublishDeps,
  type ReviewerRoster,
} from "../src/lib/pipeline/publish";
import {
  createRepos,
  type Repos,
} from "../src/lib/repositories/types";
import { exportEvidence, type PublishedBundleRow } from "./export-evidence";
import { loadDotEnv } from "./lib/dotenv";
import {
  buildSyntheticSeed,
  SEED_CLAIM_ID,
  SYNTHETIC_META,
} from "../tests/helpers/synthetic-fixtures";

// Seed the demo edition (plan Task 36, PRD §11): one visibly synthetic,
// verifiable claim — `seed-demo-001` — built entirely from offline
// fixtures and published through the real publication service, so every
// surface (claim payload, evidence JSON, embed watermark) serves it
// exactly like a pipeline claim. The bundle carries `_meta` in the
// non-schema extension slot; nothing here is ever presented as observed
// data. Run: `pnpm tsx scripts/seed-demo.ts` against the dev
// `DATABASE_URL`; the controller runs the same script with the production
// URL at the Task 38 boundary (the URL value is never printed).

export type SeedDemoDeps = {
  repos: Repos;
  /** The committed export copy's directory (`evidence/public`). */
  outDir: string;
  /** Publication clock; defaults to the current time. */
  now?: () => Date;
  /** G7 roster source; defaults to the committed roster file. */
  roster?: ReviewerRoster;
};

export type SeedDemoResult = {
  claimId: string;
  bundleHash: string;
  /** False on an idempotent replay: reference rows refreshed, export copy
   * rewritten, and no second publication (publication is one per claim). */
  published: boolean;
  exportedPaths: string[];
};

/** The committed export copy for the seed claim only. */
async function exportSeedBundle(repos: Repos, outDir: string): Promise<string[]> {
  const row = await repos.evidence.getByClaimId(SEED_CLAIM_ID);
  if (row === null) {
    throw new Error(`no evidence bundle stored for ${SEED_CLAIM_ID} — nothing to export`);
  }
  const source = async (): Promise<PublishedBundleRow[]> => [
    {
      claimId: SEED_CLAIM_ID,
      bundleJson: row.bundleJson as EvidenceBundleV1,
      bundleHash: row.bundleHash,
    },
  ];
  return exportEvidence(source, outDir);
}

/**
 * Seed (or verify) the demo edition. The first run lands the reference
 * rows, the claim, a `claim.candidate` audit, and the publication through
 * the real service; every later run is an idempotent replay that refreshes
 * the committed export copy and never duplicates a row. A stored head that
 * no longer matches the fixtures' bundle hash is a loud failure — a
 * publication is immutable, so changed fixtures must never silently
 * diverge from the pinned demo evidence.
 */
export async function seedDemoEdition(deps: SeedDemoDeps): Promise<SeedDemoResult> {
  const synthetic = buildSyntheticSeed();
  // `_meta` is part of the hashed content: the seed's bundle is verifiable
  // with its label attached (Task 36's extension slot).
  const context = { ...synthetic.bundleInput, _meta: { ...SYNTHETIC_META } };
  const expected = buildEvidenceBundle(context);
  const repos = deps.repos;

  // Reference rows are upserts: the claim payload recomposes the issuer
  // name and peer count from them, and a replay must leave them intact
  // (PRD §11 — every surface string-matches the computed JSON).
  for (const issuer of synthetic.issuerRows) await repos.issuers.put(issuer);
  await repos.cohorts.put(synthetic.cohortRow);

  const head = await repos.publications.latestByClaimId(SEED_CLAIM_ID);
  if (head !== null) {
    if (head.evidenceBundleHash !== expected.bundleHash) {
      throw new Error(
        `${SEED_CLAIM_ID} is pinned to bundle ${head.evidenceBundleHash}, but the current fixtures hash to ${expected.bundleHash} — a publication is immutable; restore the fixtures or mint a new seed claim id`,
      );
    }
    const exportedPaths = await exportSeedBundle(repos, deps.outDir);
    return {
      claimId: SEED_CLAIM_ID,
      bundleHash: expected.bundleHash,
      published: false,
      exportedPaths,
    };
  }

  await repos.claims.insert(synthetic.claimRow);
  await repos.audits.append({
    // Provenance stays explicit: this candidate is seeded, not observed.
    actor: "claimflow-seed-demo",
    action: "claim.candidate",
    entityType: "claim",
    entityId: SEED_CLAIM_ID,
    at: synthetic.claim.completedAt,
    beforeHash: null,
    afterHash: expected.bundleHash,
  });

  const publishDeps: PublishDeps = { repos, evaluation: () => context };
  if (deps.now !== undefined) publishDeps.now = deps.now;
  if (deps.roster !== undefined) publishDeps.roster = () => deps.roster!;
  await publishClaim(SEED_CLAIM_ID, "latest-verified", "seed-demo", publishDeps);

  const row = await repos.evidence.getByClaimId(SEED_CLAIM_ID);
  if (row === null || row.bundleHash !== expected.bundleHash) {
    throw new Error(
      `publication stored bundle ${row?.bundleHash ?? "<none>"}, expected ${expected.bundleHash}`,
    );
  }
  const exportedPaths = await exportSeedBundle(repos, deps.outDir);
  return {
    claimId: SEED_CLAIM_ID,
    bundleHash: row.bundleHash,
    published: true,
    exportedPaths,
  };
}

export async function main(): Promise<SeedDemoResult> {
  // The demo's landing surfaces are the canonical origin in every
  // environment (ADR-014); a dev .env that omits PUBLIC_BASE_URL still
  // records the judge-facing claim_editions URL.
  process.env.PUBLIC_BASE_URL ??= "https://claimflow.rectorspace.com";
  const outDir = path.join(
    fileURLToPath(new URL("..", import.meta.url)),
    "evidence",
    "public",
  );
  mkdirSync(outDir, { recursive: true });
  const repos = createRepos("drizzle", getDb());
  try {
    return await seedDemoEdition({ repos, outDir });
  } finally {
    await disconnectDb();
  }
}

const isDirectInvocation =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectInvocation) {
  loadDotEnv(`${fileURLToPath(new URL("..", import.meta.url))}/.env`);
  main()
    .then((result) => {
      process.stdout.write(`seed-demo: ${JSON.stringify(result, null, 2)}\n`);
    })
    .catch((error: unknown) => {
      process.stderr.write(
        `seed-demo failed: ${error instanceof Error ? error.message : String(error)}\n`,
      );
      process.exitCode = 1;
    });
}
