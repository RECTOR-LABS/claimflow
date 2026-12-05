import { expect, it } from "vitest";
import {
  cumulativeReturns,
  divergenceAgainstPeers,
  median,
  type ReturnPoint,
} from "@/lib/formula/median";
import {
  buildBuckets,
  HOUR_MS,
  type BucketSeries,
  type PricePoint,
} from "@/lib/formula/path";

function point(coinId: string, bucketMs: number, priceUsd: number): PricePoint {
  return { coinId, bucketMs, priceUsd, sourceHash: `${coinId}@${bucketMs}` };
}

function seriesOf(perIssuer: [string, [number, number][]][]): BucketSeries {
  return buildBuckets(
    new Map(
      perIssuer.map(([coinId, points]) => [
        coinId,
        points.map(([bucketMs, priceUsd]) => point(coinId, bucketMs, priceUsd)),
      ]),
    ),
  );
}

function returnsOf(
  perIssuer: [string, [number, number][]][],
): Map<string, ReturnPoint[]> {
  return new Map(
    perIssuer.map(([coinId, points]) => [
      coinId,
      points.map(([bucketMs, r]) => ({ bucketMs, r })),
    ]),
  );
}

it("median of [0.01, 0.03, 0.02] equals 0.02", () => {
  expect(median([0.01, 0.03, 0.02])).toBe(0.02);
});

it("median of even count averages the two middle values", () => {
  expect(median([1, 2, 3, 4])).toBe(2.5);
});

it("median throws on empty instead of returning NaN", () => {
  expect(() => median([])).toThrow(RangeError);
});

it("cumulative return is price relative to the base bucket", () => {
  const h1 = 1_699_999_200_000;
  const returns = cumulativeReturns(
    seriesOf([
      ["a", [[h1, 10], [h1 + HOUR_MS, 11], [h1 + 2 * HOUR_MS, 9]]],
      ["b", [[h1, 100], [h1 + HOUR_MS, 110], [h1 + 2 * HOUR_MS, 90]]],
    ]),
  );

  const pathA = returns.get("a");
  expect(pathA?.[0]).toEqual({ bucketMs: h1, r: 0 });
  expect(pathA?.[1]?.r).toBeCloseTo(0.1, 12);
  expect(pathA?.[2]?.r).toBeCloseTo(-0.1, 12);
});

it("cumulative returns anchor at the first complete bucket when baseHour is unpinned", () => {
  const h1 = 1_699_999_200_000;
  const series = seriesOf([
    ["a", [[h1, 10], [h1 + HOUR_MS, 11]]],
    ["b", [[h1, 100], [h1 + HOUR_MS, 110]]],
  ]);
  series.baseHour = null;

  const returns = cumulativeReturns(series);
  expect(returns.get("a")?.[0]).toEqual({ bucketMs: h1, r: 0 });
  expect(returns.get("b")?.[1]?.r).toBeCloseTo(0.1, 12);
});

it("cumulative returns anchor at the pinned baseHour, not the first bucket", () => {
  const h1 = 1_699_999_200_000;
  const h2 = h1 + HOUR_MS;
  const h3 = h1 + 2 * HOUR_MS;
  // A frozen cohortHash pins baseHour before any calculation (SPEC-BE
  // §7.1); the anchor is the complete bucket at exactly that bucketMs even
  // when the sliding window's first complete bucket has moved past it.
  const series = seriesOf([
    ["a", [[h1, 10], [h2, 11], [h3, 12]]],
    ["b", [[h1, 100], [h2, 110], [h3, 120]]],
  ]);
  series.baseHour = h2;

  const returns = cumulativeReturns(series);
  const pathA = returns.get("a");
  expect(pathA?.map((p) => p.bucketMs)).toEqual([h1, h2, h3]);
  expect(pathA?.[0]?.r).toBeCloseTo(10 / 11 - 1, 12);
  expect(pathA?.[1]?.r).toBe(0);
  expect(pathA?.[2]?.r).toBeCloseTo(12 / 11 - 1, 12);
  // Re-basing to complete[0] would give +0.1 at h2 — the pin must win.
  expect(pathA?.[2]?.r).not.toBeCloseTo(12 / 10 - 1, 6);
});

it("cumulative returns throw when the pinned baseHour has no complete bucket", () => {
  const h1 = 1_699_999_200_000;
  const series = seriesOf([["a", [[h1, 10], [h1 + HOUR_MS, 11]]]]);
  series.baseHour = h1 + 5 * HOUR_MS;

  expect(() => cumulativeReturns(series)).toThrow(RangeError);
});

it("leave-one-out median excludes the target", () => {
  const h1 = 1_699_999_200_000;
  const returns = returnsOf([
    ["t", [[h1, 0.5]]],
    ["p1", [[h1, 0]]],
    ["p2", [[h1, 0.4]]],
  ]);
  const first = divergenceAgainstPeers(returns, "t");
  expect(first[0]?.peerMedian).toBe(0.2);

  // Changing the target's own value never moves its peer median.
  returns.set("t", [{ bucketMs: h1, r: 42 }]);
  const second = divergenceAgainstPeers(returns, "t");
  expect(second.map((p) => p.peerMedian)).toEqual(
    first.map((p) => p.peerMedian),
  );
  expect(second[0]?.divergence).toBeCloseTo(41.8, 12);
});

it("divergence is target minus peers", () => {
  const h1 = 1_699_999_200_000;
  const divergence = divergenceAgainstPeers(
    returnsOf([
      ["t", [[h1, 0.5]]],
      ["p1", [[h1, 0]]],
      ["p2", [[h1, 0.4]]],
      ["p3", [[h1, 1]]],
    ]),
    "t",
  );

  expect(divergence).toHaveLength(1);
  expect(divergence[0]?.bucketMs).toBe(h1);
  // Odd peer count: median of [0, 0.4, 1] is 0.4; 0.5 - 0.4 = 0.1.
  expect(divergence[0]?.peerMedian).toBe(0.4);
  expect(divergence[0]?.divergence).toBeCloseTo(0.1, 12);
});
