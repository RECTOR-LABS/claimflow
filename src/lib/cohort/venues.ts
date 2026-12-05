import type { Ticker } from "@/lib/cg/schemas";

// Venue eligibility floors (SPEC-BE §3.4 step 4, §7.1): visible data-quality
// thresholds, never tuned to force a claim. A ticker qualifies only when
// converted_volume.usd ≥ 10,000, bid_ask_spread_percentage ≤ 2, the venue is
// neither stale nor anomalous, and both recency floors hold against
// `completedAt` (last_traded_at within 15 min, last_fetch_at within 5 min).

export const VENUE_FLOORS = {
  minVolumeUsd: 10_000,
  maxSpreadPct: 2,
  maxTradeAgeMin: 15,
  maxFetchAgeMin: 5,
} as const;

export type VenueRejection = "LOW_LIQUIDITY" | "WIDE_SPREAD" | "STALE_VENUE";

export type VenueClassification = {
  qualified: boolean;
  reason?: VenueRejection;
};

const MINUTE_MS = 60_000;

/**
 * Classify one venue ticker against the eligibility floors. `is_stale` and
 * `is_anomaly` tickers are excluded from venue evidence outright — they carry
 * no floor reason because they are not evidence at all. A missing spread or
 * missing timestamps fail closed (never coerced to passing).
 */
export function classifyVenue(
  ticker: Ticker,
  completedAt: Date,
): VenueClassification {
  if (ticker.is_stale || ticker.is_anomaly) return { qualified: false };

  if (ticker.converted_volume.usd < VENUE_FLOORS.minVolumeUsd) {
    return { qualified: false, reason: "LOW_LIQUIDITY" };
  }

  const { bid_ask_spread_percentage: spread } = ticker;
  if (spread === null || spread > VENUE_FLOORS.maxSpreadPct) {
    return { qualified: false, reason: "WIDE_SPREAD" };
  }

  const tradeAgeMs =
    ticker.last_traded_at === null
      ? Number.POSITIVE_INFINITY
      : completedAt.getTime() - Date.parse(ticker.last_traded_at);
  if (
    !Number.isFinite(tradeAgeMs) ||
    tradeAgeMs > VENUE_FLOORS.maxTradeAgeMin * MINUTE_MS
  ) {
    return { qualified: false, reason: "STALE_VENUE" };
  }

  const fetchAgeMs =
    ticker.last_fetch_at === null
      ? Number.POSITIVE_INFINITY
      : completedAt.getTime() - Date.parse(ticker.last_fetch_at);
  if (
    !Number.isFinite(fetchAgeMs) ||
    fetchAgeMs > VENUE_FLOORS.maxFetchAgeMin * MINUTE_MS
  ) {
    return { qualified: false, reason: "STALE_VENUE" };
  }

  return { qualified: true };
}

/**
 * Sum the qualified 24 h USD volume across the given tickers — only tickers
 * that pass every floor contribute; excluded or failing venues contribute
 * nothing (no missing value becomes zero).
 */
export function qualifiedVolume(
  tickers: Ticker[],
  completedAt: Date,
): number {
  let total = 0;
  for (const ticker of tickers) {
    if (classifyVenue(ticker, completedAt).qualified) {
      total += ticker.converted_volume.usd;
    }
  }
  return total;
}
