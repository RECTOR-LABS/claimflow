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

it("cumulative returns anchor to the first complete bucket, not series.baseHour", () => {
  const h1 = 1_699_999_200_000;
  const series = seriesOf([
    ["a", [[h1, 10], [h1 + HOUR_MS, 11]]],
    ["b", [[h1, 100], [h1 + HOUR_MS, 110]]],
  ]);
  // The window-derived field may disagree with the frozen cohort pin; the
  // return path must still be anchored to the first complete bucket.
  series.baseHour = h1 + HOUR_MS;

  const returns = cumulativeReturns(series);
  expect(returns.get("a")?.[0]).toEqual({ bucketMs: h1, r: 0 });
  expect(returns.get("b")?.[1]?.r).toBeCloseTo(0.1, 12);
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
