import { z } from "zod";

// CoinGecko onchain (GeckoTerminal-derived) response schemas for the three
// context endpoints plus the /key usage endpoint (SPEC-BE §4.1 verified
// fields). Same rules as schemas.ts: loose objects, snake_case keys, a
// missing or mistyped load-bearing field throws (SCHEMA_DRIFT, §4.2).
// Decimal fields arrive as strings over the wire (the onchain OpenAPI pins
// them string) and stay strings — parsing to float would silently lose
// precision. The live shapes are recorded as sanitized fixtures at Task 26
// (gate G6), whose gate step re-parses them with these schemas.

/** Per-timeframe transaction counts (m5 … h24). */
const TimeframeCountsSchema = z.looseObject({
  buys: z.number().int(),
  sells: z.number().int(),
  buyers: z.number().int(),
  sellers: z.number().int(),
});

const PoolAttributesSchema = z.looseObject({
  address: z.string(),
  pool_created_at: z.string(),
  // Decimal-string or null; a null reserve fails the pool evidence gates
  // downstream instead of being coerced.
  reserve_in_usd: z.string().nullable(),
  // Timeframe -> decimal string; keys are not pinned (the API varies them).
  volume_usd: z.record(z.string(), z.string()),
  transactions: z.record(z.string(), TimeframeCountsSchema),
});

export const OnchainPoolsSchema = z.looseObject({
  data: z.array(z.looseObject({ attributes: PoolAttributesSchema })),
});

const TokenInfoAttributesSchema = z.looseObject({
  decimals: z.number().int(),
  // Null when the token is not mapped to a CoinGecko coin id.
  coingecko_coin_id: z.string().nullable(),
  gt_verified: z.boolean(),
  holders: z.looseObject({ count: z.number().int() }),
  mint_authority: z.string().nullable(),
  freeze_authority: z.string().nullable(),
});

export const OnchainInfoSchema = z.looseObject({
  data: z.looseObject({ attributes: TokenInfoAttributesSchema }),
});

const TradeAttributesSchema = z.looseObject({
  block_timestamp: z.string(),
  tx_hash: z.string(),
  price_from_in_usd: z.string(),
  price_to_in_usd: z.string(),
  is_anomalous: z.boolean(),
});

export const OnchainTradesSchema = z.looseObject({
  data: z.array(z.looseObject({ attributes: TradeAttributesSchema })),
});

export const CgKeySchema = z.looseObject({
  rate_limit_request_per_minute: z.number().int(),
  monthly_call_credit: z.number().int(),
  current_total_monthly_calls: z.number().int(),
  current_remaining_monthly_calls: z.number().int(),
});

export type OnchainPools = z.infer<typeof OnchainPoolsSchema>;
export type OnchainInfo = z.infer<typeof OnchainInfoSchema>;
export type OnchainTrades = z.infer<typeof OnchainTradesSchema>;
export type CgKey = z.infer<typeof CgKeySchema>;
