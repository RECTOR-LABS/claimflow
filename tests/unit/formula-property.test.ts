import fc from "fast-check";
import { expect, it } from "vitest";
import { median } from "@/lib/formula/median";
import {
  excessDivergence,
  persistenceStatus,
  robustBaseline,
  robustScore,
  type PersistenceSnapshot,
} from "@/lib/formula/score";

// Wide but finite doubles: every generated value is a plain finite number.
const finiteDouble = fc.double({ min: -1e6, max: 1e6, noNaN: true });

it("median is order-independent", () => {
  fc.assert(
    fc.property(fc.array(finiteDouble, { minLength: 1 }), (xs) => {
      const m = median(xs);
      expect(median([...xs].reverse())).toBe(m);
      expect(median([...xs].sort((a, b) => b - a))).toBe(m);
    }),
  );
});

it("no NaN or Infinity reaches serialization", () => {
  fc.assert(
    fc.property(
      fc.array(finiteDouble, { minLength: 1 }),
      finiteDouble,
      (divergences, d) => {
        const { m, s } = robustBaseline(divergences);
        const z = robustScore(d, m, s);
        expect(Number.isFinite(m)).toBe(true);
        expect(Number.isFinite(s)).toBe(true);
        expect(Number.isNaN(z)).toBe(false);
        expect(Number.isFinite(z)).toBe(true);
        expect(Number.isFinite(excessDivergence(d, m))).toBe(true);
      },
    ),
  );
});

it("timestamps never move backward within a run", () => {
  const snapshots = fc.record({
    snapshotAt: fc.integer({ min: 0, max: 86_400_000 }),
    divergence: finiteDouble,
    cohortHash: fc.constantFrom("hash-a", "hash-b"),
  });

  fc.assert(
    fc.property(
      fc.array(snapshots, { maxLength: 12 }),
      fc.constantFrom(-1, 0, 1),
      (list: PersistenceSnapshot[], currentSign) => {
        // However the caller orders the history, the status must match a
        // walk in non-decreasing snapshotAt order.
        const asGiven = persistenceStatus(list, currentSign);
        const inTimeOrder = persistenceStatus(
          [...list].sort((a, b) => a.snapshotAt - b.snapshotAt),
          currentSign,
        );
        expect(asGiven).toEqual(inTimeOrder);
      },
    ),
  );
});
