import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { EvidenceBundleV1 } from "@/lib/evidence/bundle";
import { verifyBundle } from "@/lib/verify/recompute";

// Verification-trace gate (landing reproduce-panel): the of-record
// independent recompute must reproduce the committed seed fixture's
// published headline values EXACTLY — the fixture is the known-answer
// test — and the trace must carry a matching row and a passing gate
// verdict for every §8 headline. Any drift fails loudly here, and the
// landing panel would render the mismatch in the browser.

const REPO_BUNDLE = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../evidence/public/seed-demo-001.json",
);

const bundle = JSON.parse(
  readFileSync(REPO_BUNDLE, "utf8"),
) as EvidenceBundleV1;

describe("verifyBundle trace over the seed fixture", () => {
  const trace = verifyBundle(bundle);

  it("reproduces the published headline values exactly", () => {
    expect(trace.claimId).toBe("seed-demo-001");
    expect(trace.matched).toBe(true);
    for (const row of trace.rows) {
      expect(row.recomputed).toBe(row.published);
      expect(row.match).toBe(true);
    }
    // The known-answer values, verbatim from the pinned fixture.
    const byField = new Map(trace.rows.map((r) => [r.field, r]));
    expect(byField.get("Current divergence vs peer median")?.recomputed).toBe(
      "8.14%",
    );
    expect(byField.get("Robust score (not a probability)")?.recomputed).toBe(
      "11.28",
    );
    expect(byField.get("Excess divergence")?.recomputed).toBe("717 bp");
    expect(byField.get("Sign")?.recomputed).toBe("positive");
  });

  it("passes all three publication gates, persistence as record consistency", () => {
    const [large, unusual, persistent] = trace.gates;
    expect(large).toEqual({
      name: "Divergence large",
      passed: true,
      measured: "717 bp",
      required: "≥ 25 bp",
      recomputed: true,
    });
    expect(unusual).toEqual({
      name: "Divergence unusual",
      passed: true,
      measured: "|z| = 11.28",
      required: "≥ 3",
      recomputed: true,
    });
    expect(persistent).toEqual({
      name: "Persistent (published record)",
      passed: true,
      measured: "3 same-sign snapshots ≥ 5 min apart",
      required: "≥ 3",
      recomputed: false,
    });
  });

  it("fails closed with a named error when the raw paths are absent", () => {
    const stripped = {
      ...bundle,
      buckets: { bucketMs: bundle.buckets.bucketMs, prices: {} },
    } as unknown as EvidenceBundleV1;
    expect(() => verifyBundle(stripped)).toThrow(RangeError);
  });

  it("flags a tampered published value as a mismatch", () => {
    const tampered = JSON.parse(JSON.stringify(bundle)) as EvidenceBundleV1;
    tampered.computed.robustScore = tampered.computed.robustScore + 1;
    const trace = verifyBundle(tampered);
    expect(trace.matched).toBe(false);
    const score = trace.rows.find(
      (r) => r.field === "Robust score (not a probability)",
    );
    expect(score?.match).toBe(false);
    expect(score?.recomputed).not.toBe(score?.published);
  });
});
