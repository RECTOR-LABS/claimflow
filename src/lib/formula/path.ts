// Formula module path primitives (SPEC-BE §7.2, §8): UTC-hour bucketing,
// complete-bucket construction, and base-hour selection. Pure functions —
// deterministic, no I/O, no hidden state. A bucket is complete only when
// every cohort issuer has a valid price in it; incomplete buckets are
// excluded, never interpolated or forward-filled (SPEC-BE §7.2).

export const HOUR_MS = 3_600_000;

export type PricePoint = {
  coinId: string;
  bucketMs: number;
  priceUsd: number;
  sourceHash: string;
};

export type Bucket = {
  bucketMs: number;
  prices: ReadonlyMap<string, number>;
};

export type BucketSeries = {
  baseHour: number | null;
  complete: Bucket[];
  incompleteCount: number;
};

/** Floor a millisecond timestamp to its UTC hour (SPEC-BE §7.2). */
export function bucketOf(tsMs: number): number {
  return Math.floor(tsMs / HOUR_MS) * HOUR_MS;
}

/**
 * The earliest complete bucket — every-issuer-valid by construction
 * (SPEC-BE §7.2 `baseHour`).
 */
export function selectBaseHour(series: BucketSeries): number | null {
  const first = series.complete[0];
  return first === undefined ? null : first.bucketMs;
}

/**
 * Number of complete buckets; the ≥ 100 `INSUFFICIENT_DATA` gate
 * (SPEC-BE §7.2) reads this count.
 */
export function completeBucketCount(series: BucketSeries): number {
  return series.complete.length;
}

/**
 * Build the bucket series from per-issuer price points. `complete` holds
 * every bucket where each issuer in `perIssuer` has a price, ascending by
 * `bucketMs`; `incompleteCount` counts the rest. Prices are stored exactly
 * as supplied — full precision, never rounded, and a missing issuer price
 * excludes the bucket whole (no zero, no interpolation).
 */
export function buildBuckets(
  perIssuer: ReadonlyMap<string, PricePoint[]>,
): BucketSeries {
  const priceByIssuer = new Map<string, Map<number, number>>();
  const bucketMsSet = new Set<number>();
  for (const [coinId, points] of perIssuer) {
    const byBucket = new Map<number, number>();
    for (const { bucketMs, priceUsd } of points) {
      byBucket.set(bucketMs, priceUsd);
      bucketMsSet.add(bucketMs);
    }
    priceByIssuer.set(coinId, byBucket);
  }

  const issuerCount = perIssuer.size;
  const complete: Bucket[] = [];
  let incompleteCount = 0;
  const bucketMsList = [...bucketMsSet].sort((a, b) => a - b);
  for (const bucketMs of bucketMsList) {
    const prices = new Map<string, number>();
    for (const [coinId, byBucket] of priceByIssuer) {
      const priceUsd = byBucket.get(bucketMs);
      if (priceUsd !== undefined) prices.set(coinId, priceUsd);
    }
    if (prices.size === issuerCount) {
      complete.push({ bucketMs, prices });
    } else {
      incompleteCount += 1;
    }
  }

  const series: BucketSeries = { baseHour: null, complete, incompleteCount };
  series.baseHour = selectBaseHour(series);
  return series;
}
