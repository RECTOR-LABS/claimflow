import { expect, it } from "vitest";
import {
  HOUR_MS,
  bucketOf,
  buildBuckets,
  completeBucketCount,
  selectBaseHour,
  type PricePoint,
} from "@/lib/formula/path";

function point(coinId: string, bucketMs: number, priceUsd: number): PricePoint {
  return { coinId, bucketMs, priceUsd, sourceHash: `${coinId}@${bucketMs}` };
}

it("bucketOf floors to the UTC hour", () => {
  const result = bucketOf(1_700_000_065_000);
  expect(result).toBe(1_699_999_200_000);
  expect(result % HOUR_MS).toBe(0);
  // An already-aligned timestamp is its own bucket.
  expect(bucketOf(1_699_999_200_000)).toBe(1_699_999_200_000);
});

it("missing bucket is excluded never interpolated", () => {
  const h1 = 1_699_999_200_000;
  const h2 = h1 + HOUR_MS;
  const h3 = h1 + 2 * HOUR_MS;
  const series = buildBuckets(
    new Map([
      ["a", [point("a", h1, 10), point("a", h2, 11), point("a", h3, 12)]],
      ["b", [point("b", h1, 20), point("b", h3, 22)]],
    ]),
  );
  expect(series.complete.map((bucket) => bucket.bucketMs)).toEqual([h1, h3]);
  expect(series.incompleteCount).toBe(1);
  // Only the prices actually supplied are present — no invented value anywhere.
  expect([...series.complete[0].prices.entries()]).toEqual([
    ["a", 10],
    ["b", 20],
  ]);
  expect([...series.complete[1].prices.entries()]).toEqual([
    ["a", 12],
    ["b", 22],
  ]);
});

it("base hour is the earliest complete bucket", () => {
  const h0 = 1_699_999_200_000;
  const h1 = h0 + HOUR_MS;
  const h2 = h0 + 2 * HOUR_MS;
  const series = buildBuckets(
    new Map([
      ["a", [point("a", h0, 10), point("a", h1, 11), point("a", h2, 12)]],
      ["b", [point("b", h1, 21), point("b", h2, 22)]],
    ]),
  );
  expect(series.complete[0].bucketMs).toBe(h1);
  expect(series.baseHour).toBe(h1);
  expect(selectBaseHour(series)).toBe(h1);
});

it("under 100 complete buckets is INSUFFICIENT_DATA count", () => {
  const start = 1_699_999_200_000;
  const hours = Array.from({ length: 99 }, (_, i) => start + i * HOUR_MS);
  const series = buildBuckets(
    new Map([
      ["a", hours.map((h) => point("a", h, 10 + (h % 7)))],
      ["b", hours.map((h) => point("b", h, 20 + (h % 5)))],
    ]),
  );
  expect(completeBucketCount(series)).toBe(99);
  // The Task 24 gate asserts the ≥ 100 threshold itself; here the count
  // that feeds it is exact.
  expect(completeBucketCount(series)).toBeLessThan(100);
});

it("prices keep full precision", () => {
  const h = bucketOf(1_700_000_065_000);
  const a = 12345.678901234567;
  const b = 0.000000123456789;
  const series = buildBuckets(
    new Map([
      ["a", [point("a", h, a)]],
      ["b", [point("b", h, b)]],
    ]),
  );
  expect(series.complete).toHaveLength(1);
  expect(series.complete[0].prices.get("a")).toBe(a);
  expect(series.complete[0].prices.get("b")).toBe(b);
});
