import { expect, it } from "vitest";
import {
  CgKeySchema,
  OnchainInfoSchema,
  OnchainPoolsSchema,
  OnchainTradesSchema,
} from "@/lib/cg/schemas-onchain";

// Inline synthetic onchain payloads (SPEC-BE §13.3): written here in the
// shape the CoinGecko onchain OpenAPI pins (GeckoTerminal-derived envelope
// `{ data: … }` with decimal fields as strings). The live-shape fixtures are
// recorded at Task 26 (gate G6), whose gate step re-parses them with these
// schemas; synthetic-data label there, never presented as observed data.

const POOL = {
  id: "sol_PoolSoL1111111111111111111111111111111111111",
  type: "pool",
  attributes: {
    address: "PoolSoL11111111111111111111111111111111111",
    pool_created_at: "2026-01-15T08:00:00Z",
    reserve_in_usd: "119227.4219",
    volume_usd: { m5: "120.5", h1: "8842.9", h24: "88421.91" },
    transactions: {
      h1: { buys: 12, sells: 8, buyers: 7, sellers: 6 },
      h24: { buys: 120, sells: 98, buyers: 71, sellers: 64 },
    },
  },
  relationships: {},
};

const TOKEN_INFO = {
  id: "sol_MintRW11111111111111111111111111111111111111",
  type: "token",
  attributes: {
    decimals: 6,
    coingecko_coin_id: "rwa-one",
    gt_verified: true,
    holders: { count: 4211 },
    mint_authority: null,
    freeze_authority: null,
  },
};

const TRADE = {
  id: "sol_trade_1",
  type: "token_trade",
  attributes: {
    block_timestamp: "2026-12-05T09:00:00Z",
    tx_hash: "5Kt9SyntheticTradeHashForFixtureUseOnly0000000",
    price_from_in_usd: "1.0021",
    price_to_in_usd: "1.0043",
    is_anomalous: false,
  },
};

it("pool info and trades schemas parse synthetic shapes", () => {
  expect(OnchainPoolsSchema.parse({ data: [POOL] })).toMatchObject({
    data: [
      {
        attributes: {
          address: POOL.attributes.address,
          reserve_in_usd: "119227.4219",
        },
      },
    ],
  });

  expect(OnchainInfoSchema.parse({ data: TOKEN_INFO })).toMatchObject({
    data: { attributes: { decimals: 6, gt_verified: true } },
  });

  expect(OnchainTradesSchema.parse({ data: [TRADE] })).toMatchObject({
    data: [
      {
        attributes: {
          tx_hash: TRADE.attributes.tx_hash,
          is_anomalous: false,
        },
      },
    ],
  });
});

it("a missing load-bearing info field throws", () => {
  const infoWithoutDecimals = {
    coingecko_coin_id: TOKEN_INFO.attributes.coingecko_coin_id,
    gt_verified: TOKEN_INFO.attributes.gt_verified,
    holders: TOKEN_INFO.attributes.holders,
    mint_authority: TOKEN_INFO.attributes.mint_authority,
    freeze_authority: TOKEN_INFO.attributes.freeze_authority,
  };
  expect(() =>
    OnchainInfoSchema.parse({
      data: { ...TOKEN_INFO, attributes: infoWithoutDecimals },
    }),
  ).toThrow();
});

it("key schema parses the usage fields", () => {
  expect(
    CgKeySchema.parse({
      plan: "Analyst",
      rate_limit_request_per_minute: 500,
      monthly_call_credit: 500000,
      current_total_monthly_calls: 32000,
      current_remaining_monthly_calls: 468000,
    }),
  ).toMatchObject({ current_remaining_monthly_calls: 468000 });
});
