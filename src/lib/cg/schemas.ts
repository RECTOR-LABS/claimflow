import { z } from "zod";

// CoinGecko response schemas for the five load-bearing REST endpoints
// (SPEC-BE §4.1). Every object is a loose object: unknown extra fields pass
// through, while a missing or mistyped load-bearing field throws
// (SCHEMA_DRIFT, SPEC-BE §4.2). Keys keep the API's own snake_case so the
// inferred types match raw payloads and recorded fixtures one to one.

const AssetTypeSchema = z.enum(["stock", "commodity", "etf"]);

export const RwaListSchema = z.array(
  z.looseObject({
    id: z.string(),
    symbol: z.string(),
    name: z.string(),
    asset_type: AssetTypeSchema,
  }),
);

const RwaTokenSchema = z.looseObject({
  id: z.string(),
  symbol: z.string(),
  name: z.string(),
  // Record of network name -> contract address.
  platforms: z.record(z.string(), z.string()),
  issuer_details: z.looseObject({ id: z.string(), name: z.string() }),
  perps_market_data: z
    .looseObject({
      volume_24h: z.number().nullable(),
      open_interest_24h: z.number().nullable(),
    })
    // Presentation metadata; live payloads send null for some candidates.
    .nullable()
    .optional(),
});

export const RwaDetailSchema = z.looseObject({
  id: z.string(),
  symbol: z.string(),
  name: z.string(),
  asset_type: AssetTypeSchema,
  // Presentation metadata below is tolerated in any shape — live payloads
  // send null (image URLs, last_updated on data-less candidates) and none of
  // it is load-bearing (SPEC-BE §4.1); the dossier consumes only
  // symbol/name/asset_type and tokens[].
  image: z
    .looseObject({
      thumb: z.string().nullable().optional(),
      small: z.string().nullable().optional(),
      large: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  web_slug: z.string().nullable().optional(),
  tokens: z.array(RwaTokenSchema),
  // Aggregated onchain tokenized market — never the underlying spot market.
  tokenized_market_data: z
    .looseObject({
      current_price: z.number().nullable(),
      market_cap: z.number().nullable(),
      total_volume: z.number().nullable(),
      high_24h: z.number().nullable(),
      low_24h: z.number().nullable(),
      price_change_24h: z.number().nullable(),
      price_change_percentage_24h: z.number().nullable(),
      market_cap_change_24h: z.number().nullable(),
      market_cap_change_percentage_24h: z.number().nullable(),
      last_updated: z.string().nullable(),
    })
    .nullable()
    .optional(),
  last_updated: z.string().nullable().optional(),
});

export const MarketRowSchema = z.looseObject({
  id: z.string(),
  symbol: z.string(),
  name: z.string(),
  current_price: z.number(),
  total_volume: z.number(),
  last_updated: z.string(),
});

// CoinGecko answers an ids-filtered markets call with a row whose every
// market metric is null for coins that have no market data (delisted or
// not-yet-priced tokens) instead of omitting them. A fully null row carries
// no load-bearing value — it is the endpoint's per-coin "no data" shape, not
// a contract change — so it is dropped and the caller sees the coin as
// row-less, exactly like a coin the endpoint omitted (the dossier already
// ranks row-less tokens below any token with fresh volume). A PARTIALLY null
// row stays and fails validation (SCHEMA_DRIFT), and a payload whose rows
// are ALL fully null fails too: an ids-filtered call made because the caller
// expects data must never silently read as empty.
function isDataLessMarketRow(row: unknown): boolean {
  if (typeof row !== "object" || row === null) return false;
  const record = row as Record<string, unknown>;
  return (
    record.current_price === null &&
    record.total_volume === null &&
    record.last_updated === null
  );
}

function dropDataLessMarketRows(raw: unknown): unknown {
  if (!Array.isArray(raw) || raw.length === 0) return raw;
  const kept = raw.filter((row) => !isDataLessMarketRow(row));
  return kept.length > 0 ? kept : raw;
}

export const CoinsMarketsSchema = z.preprocess(
  dropDataLessMarketRows,
  z.array(MarketRowSchema),
);

const PricePointSchema = z.tuple([z.number(), z.number()]);

export const MarketChartSchema = z.looseObject({
  prices: z.array(PricePointSchema),
  market_caps: z.array(PricePointSchema),
  total_volumes: z.array(PricePointSchema),
});

// Exported so gate scripts can parse ticker items individually and exclude
// individual data-less entries (the runtime pipeline keeps the strict
// page-level contract).
export const TickerSchema = z.looseObject({
  base: z.string(),
  target: z.string(),
  market: z.looseObject({
    name: z.string(),
    identifier: z.string(),
    has_trading_incentive: z.boolean().optional(),
    logo: z.string().optional(),
  }),
  last: z.number(),
  volume: z.number(),
  // 2% orderbook depth; null for venues that report no depth even with
  // depth=true. Never read downstream — recorded only.
  cost_to_move_up_usd: z.number().nullish(),
  cost_to_move_down_usd: z.number().nullish(),
  converted_last: z.looseObject({ usd: z.number() }),
  converted_volume: z.looseObject({ usd: z.number() }),
  // Null when the venue reports no orderbook spread.
  bid_ask_spread_percentage: z.number().nullable(),
  timestamp: z.string(),
  // Null when never traded / never fetched; null fails the venue floors
  // downstream (≤ 15 min / ≤ 5 min recency) instead of being coerced.
  last_traded_at: z.string().nullable(),
  last_fetch_at: z.string().nullable(),
  is_anomaly: z.boolean(),
  is_stale: z.boolean(),
  trade_url: z.string().nullable(),
  token_info_url: z.string().nullable(),
  coin_id: z.string(),
  // Absent on CEX tickers (OpenAPI: not required); not a §4.1 load-bearing field.
  target_coin_id: z.string().nullable().optional(),
  coin_mcap_usd: z.number(),
});

export const RwasTickersSchema = z.looseObject({
  name: z.string(),
  tickers: z.array(TickerSchema),
});

export type RwaList = z.infer<typeof RwaListSchema>;
export type RwaDetail = z.infer<typeof RwaDetailSchema>;
export type MarketRow = z.infer<typeof MarketRowSchema>;
export type MarketChart = z.infer<typeof MarketChartSchema>;
export type TickerPage = z.infer<typeof RwasTickersSchema>;
export type Ticker = z.infer<typeof TickerSchema>;
