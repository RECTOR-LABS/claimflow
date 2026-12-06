// Formula module scoring (SPEC-BE §8): robust baseline (median/MAD), robust
// score, excess divergence, and snapshot persistence. Pure functions —
// deterministic, no I/O, no hidden state. The robust score is a robust z —
// NOT a probability or p-value (SPEC-BE §8).

import { EPSILON, MAD_SCALE } from "@/lib/formula/constants";
import { median } from "@/lib/formula/median";

/** Consecutive same-sign snapshots required before persistence passes. */
export const PERSISTENCE_SNAPSHOTS = 3;

/** Default minimum spacing between persistence snapshots (5 minutes). */
const DEFAULT_MIN_GAP_MS = 300_000;

export type RobustBaseline = { m: number; s: number };

export type PersistenceSnapshot = {
  snapshotAt: number;
  divergence: number;
  cohortHash: string;
};

export type PersistenceStatus = {
  count: number;
  ok: boolean;
  resetReason?: "MISSING" | "STALE" | "SIGN_CHANGE" | "HASH_CHANGE";
};

/**
 * Baseline level and spread of a divergence history:
 * m = median(D), s = median(|D − m|). The raw MAD is unscaled; the
 * 1.4826 consistency scaling happens in `robustScore`'s denominator.
 * Throws on an empty history (`median` never invents a value).
 */
export function robustBaseline(divergences: number[]): RobustBaseline {
  const m = median(divergences);
  const s = median(divergences.map((d) => Math.abs(d - m)));
  return { m, s };
}

/**
 * Robust score z = (d − m) / (1.4826 × s + ε). The epsilon floor keeps the
 * score finite (0, exactly) when the divergence history is constant.
 */
export function robustScore(
  d: number,
  m: number,
  s: number,
  epsilon: number = EPSILON,
): number {
  return (d - m) / (MAD_SCALE * s + epsilon);
}

/** Excess path divergence E = |d − m|. */
export function excessDivergence(d: number, m: number): number {
  return Math.abs(d - m);
}

/**
 * Persistence of the divergence sign across snapshots (SPEC-BE §8): the
 * sign must hold in three consecutive snapshots ≥ `minGapMs` apart, all on
 * one cohortHash. `currentSign` is the sign to hold (±1; derived per
 * snapshot from the sign of `divergence`, the caller's persistence-signed
 * quantity). Any missing history, spacing violation, sign change, or
 * cohort-hash change resets the chain; `resetReason` names the most recent
 * break and is omitted while no break has occurred or persistence holds.
 *
 * Snapshots are walked in non-decreasing `snapshotAt` order whatever order
 * the caller holds — timestamps never move backward within a run. After a
 * hash change the first snapshot of the new era seeds the chain (count 1);
 * a spacing violation or sign change resets the count to zero.
 */
export function persistenceStatus(
  snapshots: PersistenceSnapshot[],
  currentSign: number,
  minGapMs: number = DEFAULT_MIN_GAP_MS,
): PersistenceStatus {
  if (snapshots.length === 0) {
    return { count: 0, ok: false, resetReason: "MISSING" };
  }

  const ordered = [...snapshots].sort((a, b) => a.snapshotAt - b.snapshotAt);
  let count = 0;
  let chainHash: string | null = null;
  let lastAt: number | null = null;
  let resetReason: PersistenceStatus["resetReason"];

  for (const snap of ordered) {
    if (Math.sign(snap.divergence) !== currentSign) {
      count = 0;
      chainHash = null;
      lastAt = null;
      resetReason = "SIGN_CHANGE";
      continue;
    }
    if (chainHash !== null && snap.cohortHash !== chainHash) {
      count = 1;
      chainHash = snap.cohortHash;
      lastAt = snap.snapshotAt;
      resetReason = "HASH_CHANGE";
      continue;
    }
    if (lastAt !== null && snap.snapshotAt - lastAt < minGapMs) {
      count = 0;
      chainHash = null;
      lastAt = null;
      resetReason = "STALE";
      continue;
    }
    count += 1;
    chainHash = snap.cohortHash;
    lastAt = snap.snapshotAt;
  }

  if (count >= PERSISTENCE_SNAPSHOTS) return { count, ok: true };
  return resetReason === undefined
    ? { count, ok: false }
    : { count, ok: false, resetReason };
}
