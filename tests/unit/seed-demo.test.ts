// @vitest-environment node
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { embedCardMarkup } from "@/components/embed/embed-card";
import { EvidenceBundleResponseSchema } from "@/lib/api/contracts";
import { composeClaimPayload } from "@/lib/api/claim-payload";
import {
  canonicalBundleHash,
  EVIDENCE_SCHEMA_VERSION,
  type EvidenceBundleV1,
} from "@/lib/evidence/bundle";
import { recomputeHeadlines } from "@/lib/evidence/recompute";
import { formatPct, formatRobustScore } from "@/lib/format";
import { applyGates } from "@/lib/pipeline/gates";
import { PUBLISHED_LATEST_VERIFIED } from "@/lib/pipeline/publish";
import { PROHIBITED_TERMS } from "@/lib/prose/templates";
import { createRepos, type Repos } from "@/lib/repositories/types";
import { seedDemoEdition } from "../../scripts/seed-demo";
import {
  buildSyntheticSeed,
  SEED_CLAIM_ID,
  SYNTHETIC_META,
} from "../helpers/synthetic-fixtures";

// The demo seed edition (plan Task 36): one visibly synthetic, verifiable
// claim built offline — fixtures feed the real publish service, the bundle
// carries `_meta` in the non-schema extension slot, and the embed renders
// the watermark. Tests run on memory repositories; the script is the only
// caller that binds a database. Never a live provider (Global Constraints).

const eps = Number.EPSILON;

describe("seed demo edition", () => {
  let repos: Repos;
  let outDir: string;

  beforeEach(async () => {
    process.env.PUBLIC_BASE_URL = "https://claimflow.rectorspace.com";
    repos = createRepos("memory");
    outDir = await mkdtemp(path.join(tmpdir(), "seed-demo-"));
  });

  afterEach(async () => {
    delete process.env.PUBLIC_BASE_URL;
    await rm(outDir, { recursive: true, force: true });
  });

  const runSeed = () => seedDemoEdition({ repos, outDir });

  const storedBundle = async (): Promise<EvidenceBundleV1> => {
    const row = await repos.evidence.getByClaimId(SEED_CLAIM_ID);
    expect(row).not.toBeNull();
    return row!.bundleJson as EvidenceBundleV1;
  };

  it("seed builds a verifiable synthetic claim through the real pipeline", async () => {
    // evaluateMember-shaped candidate: the publication gates pass honestly
    // on the synthetic series — nothing is hand-waved to VERIFIED.
    const synthetic = buildSyntheticSeed();
    expect(applyGates(synthetic.gateInput)).toEqual({ status: "VERIFIED" });
    expect(synthetic.claim.status).toBe("VERIFIED");

    const result = await runSeed();

    const claim = await repos.claims.byId(SEED_CLAIM_ID);
    expect(claim).not.toBeNull();
    expect(claim!.status).toBe("VERIFIED");
    const head = await repos.publications.latestByClaimId(SEED_CLAIM_ID);
    expect(head).not.toBeNull();
    expect(head!.reviewStatus).toBe(PUBLISHED_LATEST_VERIFIED);
    expect(head!.evidenceBundleHash).toBe(result.bundleHash);

    // The stored bundle is schema@1 and independently verifiable: the
    // pinned buckets recompute the headline values exactly.
    const bundle = await storedBundle();
    expect(bundle.schemaVersion).toBe(EVIDENCE_SCHEMA_VERSION);
    expect(bundle.bundleHash).toBe(result.bundleHash);
    expect(canonicalBundleHash(bundle)).toBe(bundle.bundleHash);
    const r = recomputeHeadlines(bundle);
    expect(Math.abs(r.divergence - bundle.computed.currentDivergence)).toBeLessThanOrEqual(eps);
    expect(Math.abs(r.mad - bundle.computed.mad)).toBeLessThanOrEqual(eps);
    expect(Math.abs(r.robustScore - bundle.computed.robustScore)).toBeLessThanOrEqual(eps);
    expect(r.sign).toBe(1);
    expect(bundle.claim.sign).toBe("positive");

    // The §7 composition row: claim + publication + edition + bundle.
    const editions = await repos.claimEditions.byClaimId(SEED_CLAIM_ID);
    expect(editions).toHaveLength(1);
    expect(editions[0].evidenceBundleHash).toBe(result.bundleHash);

    // The committed export copy is the stored bundle.
    const exported = JSON.parse(
      await readFile(path.join(outDir, `${SEED_CLAIM_ID}.json`), "utf8"),
    ) as { bundleHash: string };
    expect(exported.bundleHash).toBe(result.bundleHash);
  });

  it("bundle carries the synthetic meta and watermark flag", async () => {
    await runSeed();

    const bundle = await storedBundle();
    expect(bundle._meta).toEqual(SYNTHETIC_META);
    expect(SYNTHETIC_META).toEqual({
      synthetic: true,
      label: "synthetic demonstration data — never observed market data",
    });
    // `_meta` rides inside the canonical hash — the stored hash still
    // verifies over the bytes the DB holds.
    expect(canonicalBundleHash(bundle)).toBe(bundle.bundleHash);
    // The FE contract still parses the bundle (the extension slot is its
    // own additive read), and `_meta` is the only extra key.
    expect(EvidenceBundleResponseSchema.safeParse(bundle).success).toBe(true);

    // The watermark flag: the embed renders the label for this stored meta.
    const claim = (await repos.claims.byId(SEED_CLAIM_ID))!;
    const payload = await composeClaimPayload(repos, claim);
    const html = embedCardMarkup({
      claim: payload,
      bundle,
      meta: bundle._meta,
    });
    expect(html).toContain('data-testid="embed-watermark"');
    expect(html).toContain(SYNTHETIC_META.label);
  });

  it("prohibited terms absent and numbers string-match", async () => {
    const synthetic = buildSyntheticSeed();
    await runSeed();

    const claim = (await repos.claims.byId(SEED_CLAIM_ID))!;
    const sentence = synthetic.claim.claimSentence;

    // Task 30's assertions, against the seed's rendered sentence.
    for (const term of PROHIBITED_TERMS) {
      expect(new RegExp(`\\b${term}\\b`, "i").test(sentence)).toBe(false);
    }
    expect(sentence.endsWith(
      "This is a dislocation to investigate, not a trading instruction.",
    )).toBe(true);
    const present = [
      `At ${claim.asOf.slice(0, 16)} UTC`,
      `${synthetic.claim.issuerName}'s cumulative path`,
      formatPct(Math.abs(claim.currentDivergence)),
      `for the same ${synthetic.claim.rwaName}`,
      `${formatRobustScore(Math.abs(claim.robustScore))}-robust-sigma`,
      `${claim.persistenceCount} fresh snapshots agreed`,
    ];
    for (const part of present) expect(sentence).toContain(part);

    // The served payload recomposes the SAME sentence from the stored rows —
    // template-only (ADR-003): the seed landed the reference data, so no
    // surface falls back to raw ids.
    const payload = await composeClaimPayload(repos, claim);
    expect(payload.claimSentence).toBe(synthetic.claim.claimSentence);
    expect(payload.issuerName).toBe(synthetic.claim.issuerName);
    expect(payload.rwaName).toBe(synthetic.claim.rwaName);
    expect(payload.peerCount).toBe(3);
  });

  it("seed is idempotent", async () => {
    const first = await runSeed();

    const second = await runSeed();
    expect(second.published).toBe(false);
    expect(second.bundleHash).toBe(first.bundleHash);
    expect(second.exportedPaths).toEqual(first.exportedPaths);

    // Never duplicates: one claim, one publication head (v1), one bundle,
    // one composition row.
    const head = await repos.publications.latestByClaimId(SEED_CLAIM_ID);
    expect(head!.version).toBe(1);
    const bundle = await storedBundle();
    expect(bundle.bundleHash).toBe(first.bundleHash);
    const editions = await repos.claimEditions.byClaimId(SEED_CLAIM_ID);
    expect(editions).toHaveLength(1);
  });

  it("manifest rows are visibly never-made", async () => {
    // No upstream was ever contacted for the seed: no row may read as an
    // observed fetch (provider/request id name the fabrication, no rate
    // headers), while the tickers stand-in still composes the §4
    // verification row so the demo renders fully — visibly synthetic.
    await runSeed();
    const bundle = await storedBundle();
    expect(bundle.sourceCalls.length).toBeGreaterThan(0);
    for (const call of bundle.sourceCalls) {
      expect(call.provider).toBe("synthetic-fixture");
      expect(call.requestId.startsWith("synthetic-never-made-")).toBe(true);
      expect(call.rateHeaders).toBeNull();
    }
    const claim = (await repos.claims.byId(SEED_CLAIM_ID))!;
    const payload = await composeClaimPayload(repos, claim);
    expect(payload.verification).toBeDefined();
  });
});
