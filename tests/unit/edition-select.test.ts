import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  selectCanonicalEdition,
  z1dpOf,
  type SelectionMeta,
} from "@/lib/pipeline/edition-select";
import type { ClaimCandidate } from "@/lib/pipeline/evaluate";

// §9.5 canonical edition selection (plan Task 14): deterministic under
// arbitrary candidate orderings — strongest displayed |z| first, then the
// higher cohort qualified volume, then the lowest claimId.

function candidate(claimId: string, robustScore: number): ClaimCandidate {
  return {
    claimId,
    canonicalId: "test-gold",
    issuerId: "issuer-target",
    issuerName: "Target Wrappers",
    rwaName: "Test Gold",
    peerCount: 4,
    formulaVersion: "return-path-v1",
    cohortHash: "a".repeat(64),
    baseHour: 0,
    asOf: "2026-12-05T11:00:00.000Z",
    completedAt: "2026-12-05T12:00:00.000Z",
    sign: "positive",
    currentDivergence: 0.01,
    medianDivergence: 0.002,
    mad: 0.001,
    robustScore,
    persistenceCount: 3,
    evidenceGrade: "A",
    status: "VERIFIED",
    counterarguments: [],
    claimSentence: "sentence",
  };
}

function metaFor(
  candidates: ClaimCandidate[],
  entries: Record<string, SelectionMeta>,
): Map<string, SelectionMeta> {
  const meta = new Map<string, SelectionMeta>();
  for (const candidate of candidates) {
    meta.set(
      candidate.claimId,
      entries[candidate.claimId] ?? {
        z1dp: z1dpOf(candidate.robustScore),
        cohortQualifiedVolumeUsd: 0,
      },
    );
  }
  return meta;
}

/** Deterministic Fisher–Yates over a mulberry32 stream (order arbiter). */
function seededShuffle<T>(items: T[], seed: number): T[] {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

describe("selectCanonicalEdition (§9.5)", () => {
  it("strongest z wins", () => {
    const weaker = candidate("claim_weak", 3.1);
    const stronger = candidate("claim_strong", 4.2);
    const { selected, selectedFrom } = selectCanonicalEdition(
      [weaker, stronger],
      metaFor([weaker, stronger], {}),
    );
    expect(selected.claimId).toBe("claim_strong");
    expect(selectedFrom[0]?.claimId).toBe("claim_strong");
  });

  it("same rounded z goes to the higher cohort volume", () => {
    const low = candidate("claim_low", 3.26);
    const high = candidate("claim_high", 3.31);
    // Both display as 3.3 — the volume tiebreak decides.
    expect(z1dpOf(3.26)).toBe(3.3);
    expect(z1dpOf(3.31)).toBe(3.3);
    const { selected } = selectCanonicalEdition(
      [low, high],
      metaFor([low, high], {
        claim_low: { z1dp: 3.3, cohortQualifiedVolumeUsd: 10_000 },
        claim_high: { z1dp: 3.3, cohortQualifiedVolumeUsd: 50_000 },
      }),
    );
    expect(selected.claimId).toBe("claim_high");
  });

  it("same z and volume goes to the lower claimId", () => {
    const late = candidate("claim_b", 4.0);
    const early = candidate("claim_a", 4.0);
    const meta = metaFor([late, early], {
      claim_a: { z1dp: 4, cohortQualifiedVolumeUsd: 25_000 },
      claim_b: { z1dp: 4, cohortQualifiedVolumeUsd: 25_000 },
    });
    const fromLateFirst = selectCanonicalEdition([late, early], meta);
    const fromEarlyFirst = selectCanonicalEdition([early, late], meta);
    expect(fromLateFirst.selected.claimId).toBe("claim_a");
    expect(fromEarlyFirst.selected.claimId).toBe("claim_a");
  });

  it("selection is deterministic under arbitrary candidate orderings", () => {
    const specArb = fc.record({
      z: fc.double({ min: 2.5, max: 6, noNaN: true }),
      volume: fc.double({ min: 0, max: 1_000_000, noNaN: true }),
      suffix: fc.nat(1_000_000),
    });
    fc.property(
      fc.array(specArb, { minLength: 1, maxLength: 8 }),
      fc.nat(2 ** 31 - 1),
      (specs, seed) => {
        const candidates = specs.map((spec, i) =>
          candidate(`claim_${i}_${spec.suffix}`, spec.z),
        );
        const meta = new Map<string, SelectionMeta>();
        for (const [i, spec] of specs.entries()) {
          meta.set(candidates[i]!.claimId, {
            z1dp: z1dpOf(spec.z),
            cohortQualifiedVolumeUsd: spec.volume,
          });
        }
        const expected = selectCanonicalEdition(candidates, meta).selected.claimId;
        for (const rotation of [
          seededShuffle(candidates, seed),
          [...candidates].reverse(),
          [...candidates].slice(1).concat(candidates[0]!),
        ]) {
          expect(selectCanonicalEdition(rotation, meta).selected.claimId).toBe(expected);
        }
      },
    );
  });

  it("selectedFrom records every candidate", () => {
    const a = candidate("claim_a", 3.0);
    const b = candidate("claim_b", 4.5);
    const c = candidate("claim_c", 3.8);
    const meta = metaFor([a, b, c], {
      claim_a: { z1dp: 3, cohortQualifiedVolumeUsd: 1_000 },
      claim_b: { z1dp: 4.5, cohortQualifiedVolumeUsd: 2_000 },
      claim_c: { z1dp: 3.8, cohortQualifiedVolumeUsd: 3_000 },
    });
    const { selected, selectedFrom } = selectCanonicalEdition([a, b, c], meta);
    expect(selected.claimId).toBe("claim_b");
    expect(selectedFrom.map((entry) => entry.claimId)).toEqual([
      "claim_b",
      "claim_c",
      "claim_a",
    ]);
    for (const entry of selectedFrom) {
      expect(entry).toEqual({
        claimId: entry.claimId,
        ...meta.get(entry.claimId),
      });
    }
  });

  it("missing selection meta fails closed", () => {
    const a = candidate("claim_a", 3.0);
    expect(() => selectCanonicalEdition([a], new Map())).toThrowError(RangeError);
  });
});
