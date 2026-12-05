import { expect, it } from "vitest";
import type { Ticker } from "@/lib/cg/schemas";
import {
  VENUE_FLOORS,
  classifyVenue,
  qualifiedVolume,
} from "@/lib/cohort/venues";

// Venue eligibility floors (SPEC-BE §3.4 step 4 / §7.1): converted_volume.usd
// ≥ 10,000, bid_ask_spread_percentage ≤ 2, is_stale=false, is_anomaly=false,
// last_traded_at within 15 min, last_fetch_at within 5 min of completedAt.

const COMPLETED_AT = new Date("2026-12-04T12:00:00Z");

function makeTicker(overrides: Partial<Ticker> = {}): Ticker {
  return {
    base: "GLD",
    target: "USDC",
    market: { name: "Venue A", identifier: "venue-a" },
    last: 1.0,
    volume: 10_000,
    converted_last: { usd: 1.0 },
    converted_volume: { usd: 20_000 },
    bid_ask_spread_percentage: 0.5,
    timestamp: "2026-12-04T11:55:00+00:00",
    last_traded_at: "2026-12-04T11:55:00+00:00",
    last_fetch_at: "2026-12-04T11:59:00+00:00",
    is_anomaly: false,
    is_stale: false,
    trade_url: null,
    token_info_url: null,
    coin_id: "coin-a",
    coin_mcap_usd: 1_000_000,
    ...overrides,
  };
}

it("volume below floor is LOW_LIQUIDITY", () => {
  const below = classifyVenue(
    makeTicker({ converted_volume: { usd: 9_999 } }),
    COMPLETED_AT,
  );
  expect(below.qualified).toBe(false);
  expect(below.reason).toBe("LOW_LIQUIDITY");
  // Floor is inclusive: exactly 10,000 USD qualifies.
  const atFloor = classifyVenue(
    makeTicker({ converted_volume: { usd: 10_000 } }),
    COMPLETED_AT,
  );
  expect(atFloor.qualified).toBe(true);
});

it("spread above 2 percent is WIDE_SPREAD", () => {
  const wide = classifyVenue(
    makeTicker({ bid_ask_spread_percentage: 2.0001 }),
    COMPLETED_AT,
  );
  expect(wide.qualified).toBe(false);
  expect(wide.reason).toBe("WIDE_SPREAD");
  // Null spread: the venue reports no orderbook spread, so the floor cannot
  // be established — fail closed as WIDE_SPREAD, never coerced to passing.
  const nullSpread = classifyVenue(
    makeTicker({ bid_ask_spread_percentage: null }),
    COMPLETED_AT,
  );
  expect(nullSpread.qualified).toBe(false);
  expect(nullSpread.reason).toBe("WIDE_SPREAD");
  // Floor is inclusive: exactly 2 percent qualifies.
  const atFloor = classifyVenue(
    makeTicker({ bid_ask_spread_percentage: 2 }),
    COMPLETED_AT,
  );
  expect(atFloor.qualified).toBe(true);
});

it("last_traded_at older than 15 minutes is STALE_VENUE", () => {
  const staleTrade = classifyVenue(
    makeTicker({ last_traded_at: "2026-12-04T11:44:59+00:00" }),
    COMPLETED_AT,
  );
  expect(staleTrade.qualified).toBe(false);
  expect(staleTrade.reason).toBe("STALE_VENUE");
  // last_fetch_at has its own, tighter 5-minute floor.
  const staleFetch = classifyVenue(
    makeTicker({ last_fetch_at: "2026-12-04T11:54:59+00:00" }),
    COMPLETED_AT,
  );
  expect(staleFetch.qualified).toBe(false);
  expect(staleFetch.reason).toBe("STALE_VENUE");
  // Never-traded / never-fetched venues fail closed.
  const neverTraded = classifyVenue(
    makeTicker({ last_traded_at: null }),
    COMPLETED_AT,
  );
  expect(neverTraded.qualified).toBe(false);
  expect(neverTraded.reason).toBe("STALE_VENUE");
  // Boundaries are inclusive: 15 min traded age and 5 min fetch age qualify.
  const atTradeFloor = classifyVenue(
    makeTicker({ last_traded_at: "2026-12-04T11:45:00+00:00" }),
    COMPLETED_AT,
  );
  expect(atTradeFloor.qualified).toBe(true);
  const atFetchFloor = classifyVenue(
    makeTicker({ last_fetch_at: "2026-12-04T11:55:00+00:00" }),
    COMPLETED_AT,
  );
  expect(atFetchFloor.qualified).toBe(true);
});

it("is_stale and is_anomaly tickers are always excluded", () => {
  for (const overrides of [{ is_stale: true }, { is_anomaly: true }]) {
    const excluded = classifyVenue(
      makeTicker({ converted_volume: { usd: 500_000 }, ...overrides }),
      COMPLETED_AT,
    );
    expect(excluded.qualified).toBe(false);
  }
});

it("qualifiedVolume sums only qualified tickers", () => {
  const qualified = makeTicker({ converted_volume: { usd: 12_000 } });
  const lowLiquidity = makeTicker({
    coin_id: "coin-a",
    converted_volume: { usd: 9_999 },
  });
  const stale = makeTicker({
    coin_id: "coin-a",
    converted_volume: { usd: 50_000 },
    is_stale: true,
  });
  expect(qualifiedVolume([qualified, lowLiquidity, stale], COMPLETED_AT)).toBe(
    12_000,
  );
});

it("venue floor constants match the documented thresholds", () => {
  expect(VENUE_FLOORS).toEqual({
    minVolumeUsd: 10_000,
    maxSpreadPct: 2,
    maxTradeAgeMin: 15,
    maxFetchAgeMin: 5,
  });
});
