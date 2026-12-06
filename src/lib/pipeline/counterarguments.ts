import { formatPct, formatUsd } from "@/lib/format";
import { VENUE_FLOORS, type VenueRejection } from "@/lib/cohort/venues";
import type { Ticker } from "@/lib/cg/schemas";
import type {
  OnchainInfo,
  OnchainPools,
  OnchainTrades,
} from "@/lib/cg/schemas-onchain";
import type { QuoteResult } from "@/lib/jupiter";
import type { MintCheck } from "@/lib/solana";

// Claim counterarguments (SPEC-BE §3.4 dossier evidence, PRD §11 register):
// a pure listing of the evidence against the candidate — excluded venues
// with their exact failing datum, onchain liquidity concentration, and the
// nearest onchain trade as context. Published copy keeps the editorial
// vocabulary (no prohibited terms); every datum is rendered through the
// shared display formatters so it string-matches computed JSON.

/** Why a venue ticker is excluded; provider flags carry no floor reason. */
export type VenueExclusionReason = VenueRejection | "IS_STALE" | "IS_ANOMALY";

export type ExcludedVenue = {
  ticker: Ticker;
  reason: VenueExclusionReason;
};

export type CounterargumentInput = {
  pools: OnchainPools;
  trades: OnchainTrades;
  info: OnchainInfo;
  venues: { qualified: Ticker[]; excluded: ExcludedVenue[] };
  quote: Extract<QuoteResult, { ok: true }>;
  mint: MintCheck;
};

/** The failing floor rendered with its exact observed datum. */
function venueDatum(excluded: ExcludedVenue): string {
  const { ticker, reason } = excluded;
  switch (reason) {
    case "LOW_LIQUIDITY":
      return `converted_volume.usd ${ticker.converted_volume.usd} USD is below the ${VENUE_FLOORS.minVolumeUsd} USD floor`;
    case "WIDE_SPREAD":
      return ticker.bid_ask_spread_percentage === null
        ? `no orderbook spread reported (ceiling ${VENUE_FLOORS.maxSpreadPct}%)`
        : `bid_ask_spread_percentage ${ticker.bid_ask_spread_percentage}% exceeds the ${VENUE_FLOORS.maxSpreadPct}% spread ceiling`;
    case "STALE_VENUE":
      return `last_traded_at ${ticker.last_traded_at} and last_fetch_at ${ticker.last_fetch_at} miss the ${VENUE_FLOORS.maxTradeAgeMin} min / ${VENUE_FLOORS.maxFetchAgeMin} min recency floors`;
    case "IS_STALE":
      return "flagged is_stale by the provider — not venue evidence";
    case "IS_ANOMALY":
      return "flagged is_anomaly by the provider — not venue evidence";
  }
}

/** Total reserve_in_usd across pools, skipping unparseable/null reserves. */
function poolReserves(pools: OnchainPools): { address: string; reserve: number }[] {
  const rows: { address: string; reserve: number }[] = [];
  for (const pool of pools.data) {
    const reserve = Number(pool.attributes.reserve_in_usd);
    if (pool.attributes.address !== "" && Number.isFinite(reserve) && reserve > 0) {
      rows.push({ address: pool.attributes.address, reserve });
    }
  }
  return rows;
}

/**
 * The pinned counterargument rules: one entry per excluded venue with its
 * exact datum; one for the largest pool's share of qualified venue volume;
 * one for the nearest onchain trade (context only, never a formula input);
 * and an honesty note when the provider marks the token not GT-verified.
 * Pools and trades never gate the claim — they are published evidence.
 */
export function buildCounterarguments(input: CounterargumentInput): string[] {
  const entries: string[] = [];

  for (const excluded of input.venues.excluded) {
    entries.push(`Venue ${excluded.ticker.market.name}: ${venueDatum(excluded)}.`);
  }

  const qualifiedVolumeUsd = input.venues.qualified.reduce(
    (total, ticker) => total + ticker.converted_volume.usd,
    0,
  );
  const largest = poolReserves(input.pools).sort((a, b) => b.reserve - a.reserve)[0];
  if (largest !== undefined && qualifiedVolumeUsd > 0) {
    const share = largest.reserve / qualifiedVolumeUsd;
    entries.push(
      `Largest Solana pool ${largest.address} holds a ${formatUsd(largest.reserve)} reserve — ${formatPct(share)} of the ${formatUsd(qualifiedVolumeUsd)} qualified 24 h venue volume.`,
    );
  }

  const trades = [...input.trades.data].sort((a, b) =>
    a.attributes.block_timestamp < b.attributes.block_timestamp ? 1 : -1,
  );
  const nearest = trades[0];
  if (nearest !== undefined) {
    entries.push(
      `Nearest onchain trade ${nearest.attributes.tx_hash} at ${nearest.attributes.block_timestamp} (price_from_in_usd ${nearest.attributes.price_from_in_usd}, price_to_in_usd ${nearest.attributes.price_to_in_usd}) is context only — excluded from the formula.`,
    );
  }

  if (input.info.data.attributes.gt_verified === false) {
    entries.push(
      "Provider token info marks gt_verified false — the onchain evidence is not verified against the registry.",
    );
  }

  return entries;
}
