import { EPSILON, MAD_SCALE } from "@/lib/formula/constants";
import type { EvidenceBundleV1 } from "@/lib/evidence/bundle";

// Independent recomputation (SPEC-BE §12, plan Task 13): re-derive the §8
// headline outputs from the bundle's buckets alone and let any difference
// with `computed` show, never hide. Genuinely independent by construction —
// own quickselect median (the formula module's `median.ts` is deliberately
// not imported, directly or transitively), own return-path and
// leave-one-out peer derivation. Only the pinned §8 constants (ε, MAD
// scale) are shared, because they are part of the formula's definition,
// not of its derivation.

export type RecomputedHeadlines = {
  divergence: number;
  medianDivergence: number;
  mad: number;
  robustScore: number;
  excess: number;
  sign: number;
};

/** Order-statistic selection by iterative quickselect; reorders `values`
 * in place but preserves the multiset, so repeated selects compose. */
function select(values: number[], k: number): number {
  let lo = 0;
  let hi = values.length - 1;
  while (lo < hi) {
    const pivot = values[hi];
    let store = lo;
    for (let i = lo; i < hi; i += 1) {
      if (values[i] < pivot) {
        const tmp = values[i];
        values[i] = values[store];
        values[store] = tmp;
        store += 1;
      }
    }
    values[hi] = values[store];
    values[store] = pivot;
    if (store === k) return values[store];
    if (store < k) lo = store + 1;
    else hi = store - 1;
  }
  return values[lo];
}

/** Median via quickselect; even counts average the two middle order
 * statistics (lower first, exactly as the published formula computes it).
 * Throws on an empty list — a median is never invented. */
function quickselectMedian(values: number[]): number {
  if (values.length === 0) {
    throw new RangeError("median of empty list");
  }
  const work = [...values];
  const mid = work.length >> 1;
  if (work.length % 2 === 1) return select(work, mid);
  return (select(work, mid - 1) + select(work, mid)) / 2;
}

/**
 * Re-derive the headline values from `buckets` anchored at the claim's
 * pinned `baseHour`: per-issuer return paths R_i(b) = P_i(b)/P_i(b0) − 1,
 * the target's leave-one-out divergence D(b) = R_t(b) − median_j≠t R_j(b),
 * then the robust baseline (median, MAD) and score over that history.
 * The final bucket's divergence is the current headline. Throws on an
 * absent base bucket, an unaligned or missing price series, or a cohort
 * with no peers — never substitutes a value.
 */
export function recomputeHeadlines(
  bundle: EvidenceBundleV1,
): RecomputedHeadlines {
  const { bucketMs, prices } = bundle.buckets;
  const targetId = bundle.cohort.targetIssuerId;
  const targetPrices = prices[targetId];
  if (targetPrices === undefined) {
    throw new RangeError(`no price series for target issuer ${targetId}`);
  }
  const baseIndex = bucketMs.indexOf(bundle.claim.baseHour);
  if (baseIndex === -1) {
    throw new RangeError(
      `no bucket at the pinned baseHour ${bundle.claim.baseHour} — the bundle cannot be recomputed`,
    );
  }
  for (const [issuerId, series] of Object.entries(prices)) {
    if (series.length !== bucketMs.length) {
      throw new RangeError(
        `price series for ${issuerId} has ${series.length} prices for ${bucketMs.length} buckets`,
      );
    }
  }

  const peerIds = Object.keys(prices).filter(
    (issuerId) => issuerId !== targetId,
  );
  if (peerIds.length === 0) {
    throw new RangeError(
      `no peers for target issuer ${targetId} — leave-one-out divergence is undefined`,
    );
  }

  // R_i(b) = P_i(b)/P_i(b0) − 1, aligned to `bucketMs` indexes.
  const returnAt = (issuerId: string, index: number): number =>
    prices[issuerId][index] / prices[issuerId][baseIndex] - 1;

  const divergences: number[] = [];
  for (let b = 0; b < bucketMs.length; b += 1) {
    const peerReturn = quickselectMedian(
      peerIds.map((issuerId) => returnAt(issuerId, b)),
    );
    divergences.push(returnAt(targetId, b) - peerReturn);
  }

  const divergence = divergences[divergences.length - 1];
  const medianDivergence = quickselectMedian(divergences);
  const mad = quickselectMedian(
    divergences.map((d) => Math.abs(d - medianDivergence)),
  );
  const robustScoreValue =
    (divergence - medianDivergence) / (MAD_SCALE * mad + EPSILON);
  return {
    divergence,
    medianDivergence,
    mad,
    robustScore: robustScoreValue,
    excess: Math.abs(divergence - medianDivergence),
    sign: Math.sign(divergence - medianDivergence),
  };
}
