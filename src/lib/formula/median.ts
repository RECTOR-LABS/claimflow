// Formula module path statistics (SPEC-BE §8): median, cumulative return
// paths, and leave-one-out peer divergence. Pure functions — deterministic,
// no I/O, no hidden state. Full precision internally; rounding is
// presentation-only (SPEC-BE §8 Display).

import type { BucketSeries } from "@/lib/formula/path";

export type ReturnPoint = { bucketMs: number; r: number };

export type DivergencePoint = {
  bucketMs: number;
  peerMedian: number;
  divergence: number;
};

/**
 * Median of a list of numbers. Even count: mean of the two middle values.
 * Never returns NaN — throws on an empty list.
 */
export function median(xs: number[]): number {
  if (xs.length === 0) {
    throw new RangeError("median of empty list");
  }
  const sorted = [...xs].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 === 1
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Cumulative return path per issuer since the base hour:
 * R_i(b) = P_i(b) / P_i(b0) − 1. A frozen cohortHash pins `baseHour`
 * before any calculation (SPEC-BE §7.1): when `series.baseHour` carries
 * that pin, the anchor is the complete bucket at exactly that `bucketMs`.
 * A missing pin bucket throws — the pinned base has expired from the
 * window, and re-basing silently would shift every path, baseline, and
 * sign under one cohortHash; cohort expiry is the caller's decision. A
 * series with a null `baseHour` anchors at the first complete bucket
 * (`selectBaseHour`'s anchor; a raw `buildBuckets` series pins its own
 * first complete bucket, so pinned and unpinned agree there). Full
 * precision; the base bucket's own return is exactly 0.
 */
export function cumulativeReturns(
  series: BucketSeries,
): Map<string, ReturnPoint[]> {
  const returns = new Map<string, ReturnPoint[]>();
  const base =
    series.baseHour === null
      ? series.complete[0]
      : series.complete.find((bucket) => bucket.bucketMs === series.baseHour);
  if (base === undefined) {
    if (series.baseHour === null) return returns;
    throw new RangeError(
      `no complete bucket at the pinned baseHour ${series.baseHour}`,
    );
  }

  for (const [coinId, basePrice] of base.prices) {
    const points: ReturnPoint[] = [];
    for (const bucket of series.complete) {
      const price = bucket.prices.get(coinId);
      if (price === undefined) {
        // Complete buckets carry every issuer by construction (path.ts);
        // a series violating that is a caller contract error, and staying
        // silent would misalign return paths against their peer buckets.
        throw new RangeError(
          `complete bucket ${bucket.bucketMs} is missing a price for ${coinId}`,
        );
      }
      points.push({ bucketMs: bucket.bucketMs, r: price / basePrice - 1 });
    }
    returns.set(coinId, points);
  }
  return returns;
}

/**
 * Path divergence of one issuer against its peers:
 * M_-i(b) = median over j ≠ i of R_j(b) (leave-one-out), and
 * D_i(b) = R_i(b) − M_-i(b). One divergence point per return point of the
 * target, in the target's bucket order. Requires at least one peer covering
 * each of the target's buckets (`median` throws otherwise).
 */
export function divergenceAgainstPeers(
  returns: Map<string, ReturnPoint[]>,
  targetIssuerId: string,
): DivergencePoint[] {
  const targetPoints = returns.get(targetIssuerId);
  if (targetPoints === undefined) {
    throw new RangeError(`no return path for target issuer ${targetIssuerId}`);
  }

  const peerReturnsByBucket = new Map<number, number[]>();
  for (const [coinId, points] of returns) {
    if (coinId === targetIssuerId) continue;
    for (const { bucketMs, r } of points) {
      const bucketPeers = peerReturnsByBucket.get(bucketMs);
      if (bucketPeers === undefined) {
        peerReturnsByBucket.set(bucketMs, [r]);
      } else {
        bucketPeers.push(r);
      }
    }
  }

  return targetPoints.map(({ bucketMs, r }) => {
    const peerMedian = median(peerReturnsByBucket.get(bucketMs) ?? []);
    return { bucketMs, peerMedian, divergence: r - peerMedian };
  });
}
