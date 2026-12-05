import { expect, it } from "vitest";
import {
  excessDivergence,
  persistenceStatus,
  robustBaseline,
  robustScore,
  type PersistenceSnapshot,
} from "@/lib/formula/score";

const HASH = "hash-1";
const OTHER_HASH = "hash-2";

function snap(
  snapshotAt: number,
  divergence: number,
  cohortHash = HASH,
): PersistenceSnapshot {
  return { snapshotAt, divergence, cohortHash };
}

it("robust baseline is the median and the median absolute deviation", () => {
  // Exact binaries so the known answer is free of float noise:
  // |D − m| = [0.25, 0.125, 0, 0.125, 0.25], whose median is 0.125.
  const { m, s } = robustBaseline([0.125, 0.25, 0.375, 0.5, 0.625]);
  expect(m).toBe(0.375);
  expect(s).toBe(0.125);
});

it("robust score is the divergence z-scored against the baseline", () => {
  const z = robustScore(0.625, 0.375, 0.125);
  // (0.625 − 0.375) / (1.4826 × 0.125 + 0.0001) ≈ 1.348254
  expect(z).toBe(0.25 / (1.4826 * 0.125 + 0.0001));
  expect(z).toBeCloseTo(1.348254, 6);
});

it("robust score honors an explicit epsilon", () => {
  expect(robustScore(0.625, 0.375, 0.125, 0.1)).toBe(
    0.25 / (1.4826 * 0.125 + 0.1),
  );
});

it("constant divergence scores zero via the epsilon floor", () => {
  const z = robustScore(0.05, 0.05, 0);
  expect(z).toBe(0);
  expect(Number.isNaN(z)).toBe(false);
  expect(Number.isFinite(z)).toBe(true);
});

it("excess divergence is the absolute distance from baseline", () => {
  expect(excessDivergence(0.625, 0.375)).toBe(0.25);
  expect(excessDivergence(0.125, 0.375)).toBe(0.25);
});

it("three same-sign snapshots five minutes apart on one hash pass", () => {
  const status = persistenceStatus(
    [snap(0, 0.02), snap(300_000, 0.03), snap(600_000, 0.04)],
    1,
  );
  expect(status.ok).toBe(true);
  expect(status.count).toBe(3);
  expect(status.resetReason).toBeUndefined();
});

it("two snapshots four minutes apart do not establish persistence", () => {
  const status = persistenceStatus([snap(0, 0.02), snap(240_000, 0.03)], 1);
  expect(status.ok).toBe(false);
  expect(status.count).toBe(0);
  expect(status.resetReason).toBe("STALE");
});

it("two spaced same-sign snapshots count but do not pass", () => {
  expect(persistenceStatus([snap(0, 0.02), snap(300_000, 0.03)], 1)).toEqual({
    count: 2,
    ok: false,
  });
});

it("sign change resets persistence", () => {
  const status = persistenceStatus(
    [snap(0, 0.02), snap(300_000, 0.03), snap(600_000, -0.04)],
    1,
  );
  expect(status).toEqual({ count: 0, ok: false, resetReason: "SIGN_CHANGE" });
});

it("cohort hash change resets persistence", () => {
  const status = persistenceStatus(
    [snap(0, 0.02), snap(300_000, 0.03), snap(600_000, 0.04, OTHER_HASH)],
    1,
  );
  // The new hash era restarts the chain from its first snapshot.
  expect(status.count).toBe(1);
  expect(status.ok).toBe(false);
  expect(status.resetReason).toBe("HASH_CHANGE");
});

it("stale snapshot resets persistence", () => {
  const status = persistenceStatus(
    [snap(0, 0.02), snap(300_000, 0.03), snap(360_000, 0.04)],
    1,
  );
  expect(status).toEqual({ count: 0, ok: false, resetReason: "STALE" });
});

it("empty history reports a missing snapshot", () => {
  expect(persistenceStatus([], 1)).toEqual({
    count: 0,
    ok: false,
    resetReason: "MISSING",
  });
});

it("a custom minimum gap is honored at the boundary", () => {
  // 10 minutes apart passes a 10-minute gap exactly.
  const status = persistenceStatus(
    [snap(0, 0.02), snap(600_000, 0.03)],
    1,
    600_000,
  );
  expect(status.count).toBe(2);
  expect(status.ok).toBe(false);
  // The same pair fails a longer gap requirement.
  const strict = persistenceStatus(
    [snap(0, 0.02), snap(600_000, 0.03)],
    1,
    1_200_000,
  );
  expect(strict).toEqual({ count: 0, ok: false, resetReason: "STALE" });
});
