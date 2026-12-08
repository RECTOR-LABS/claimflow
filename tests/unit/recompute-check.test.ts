// @vitest-environment node
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { canonicalBundleHash, type EvidenceBundleV1 } from "@/lib/evidence/bundle";
import {
  checkBundle,
  checkBundleFile,
  writeVerification,
} from "../../scripts/recompute-check";

// Task 45's verification gate over the COMMITTED pinned bundle (Task 29's
// export): the independent recomputation must reproduce the published
// headline values exactly (PRD DoD), and any tampering must fail the
// check loudly rather than silently matching.

const REPO_BUNDLE = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../evidence/public/seed-demo-001.json",
);

let tmp: string;

beforeEach(async () => {
  tmp = await mkdtemp(path.join(tmpdir(), "recompute-check-"));
});

afterEach(async () => {
  await rm(tmp, { recursive: true, force: true });
});

describe("recompute check", () => {
  it("recompute reproduces the published headlines exactly", () => {
    const result = checkBundleFile(REPO_BUNDLE);
    expect(result.claimId).toBe("seed-demo-001");
    expect(result.matched).toBe(true);
    expect(result.mismatches).toEqual([]);
    expect(result.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("a tampered copy fails the check (matched: false path)", () => {
    const bundle = JSON.parse(
      readFileSync(REPO_BUNDLE, "utf8"),
    ) as EvidenceBundleV1;
    const tampered = JSON.parse(JSON.stringify(bundle)) as EvidenceBundleV1;
    const prices = tampered.buckets.prices[tampered.cohort.targetIssuerId];
    prices[prices.length - 1] = prices[prices.length - 1] * 1.01;
    // The tampered copy is no longer the bundle its hash names.
    expect(canonicalBundleHash(tampered)).not.toBe(tampered.bundleHash);

    const result = checkBundle(tampered);
    expect(result.matched).toBe(false);
    expect(result.mismatches.length).toBeGreaterThan(0);
    expect(result.mismatches.join("; ")).toMatch(/robustScore/);
  });

  it("writeVerification refuses to write evidence from a failed check", async () => {
    const failing = {
      claimId: "seed-demo-001",
      matched: false,
      checkedAt: new Date().toISOString(),
      mismatches: ["robustScore: recomputed 1 vs published 2"],
    };
    expect(() => writeVerification(failing, tmp)).toThrow(/FAILED/);
  });

  it("writeVerification writes { claimId, matched, checkedAt }", async () => {
    const result = checkBundleFile(REPO_BUNDLE);
    const outPath = await writeVerification(result, tmp);
    const written = JSON.parse(await readFile(outPath, "utf8")) as Record<
      string,
      unknown
    >;
    expect(written).toEqual({
      claimId: "seed-demo-001",
      matched: true,
      checkedAt: result.checkedAt,
    });
  });
});
