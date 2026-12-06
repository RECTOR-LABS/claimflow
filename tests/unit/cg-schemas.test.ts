import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import {
  CoinsMarketsSchema,
  MarketChartSchema,
  RwaDetailSchema,
  RwaListSchema,
  RwasTickersSchema,
} from "@/lib/cg/schemas";

// Resolve fixture paths from this file's location. The jsdom environment's
// global URL constructor ignores file: bases (it resolves against the jsdom
// document URL), so new URL(relative, import.meta.url) is not usable here.
const FIXTURE_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "fixtures",
  "cg",
);

// SPEC-BE §13.3: recorded sanitized fixtures carry the synthetic-data label so
// they are never presented as observed market data.
const FIXTURE_LABEL =
  "synthetic-data: recorded sanitized fixture; never presented as observed market data";

function loadFixture(name: string): unknown {
  const raw = readFileSync(join(FIXTURE_DIR, name), "utf8");
  const envelope = JSON.parse(raw) as { _meta?: { label?: unknown }; data?: unknown };
  expect(envelope._meta?.label, `_meta synthetic-data label missing on ${name}`).toBe(
    FIXTURE_LABEL,
  );
  return envelope.data;
}

it("rwas list fixture parses", () => {
  const list = RwaListSchema.parse(loadFixture("rwas-list.json"));
  expect(list.length).toBeGreaterThan(0);
  expect(list.every((rwa) => rwa.asset_type === "stock")).toBe(true);
});

it("rwa detail fixture parses with issuer_details and platforms", () => {
  const detail = RwaDetailSchema.parse(loadFixture("rwas-detail.json"));
  expect(detail.tokens.length).toBeGreaterThan(0);
  for (const token of detail.tokens) {
    expect(token.id.length).toBeGreaterThan(0);
    expect(typeof token.platforms).toBe("object");
    expect(token.issuer_details.id.length).toBeGreaterThan(0);
    expect(token.issuer_details.name.length).toBeGreaterThan(0);
  }
});

it("markets fixture parses with current_price total_volume last_updated", () => {
  const rows = CoinsMarketsSchema.parse(loadFixture("coins-markets.json"));
  expect(rows.length).toBeGreaterThan(0);
  for (const row of rows) {
    expect(typeof row.current_price).toBe("number");
    expect(typeof row.total_volume).toBe("number");
    expect(typeof row.last_updated).toBe("string");
  }
});

it("market chart fixture parses with prices", () => {
  const chart = MarketChartSchema.parse(loadFixture("market-chart.json"));
  expect(chart.prices.length).toBeGreaterThan(0);
  expect(chart.market_caps.length).toBeGreaterThan(0);
  expect(chart.total_volumes.length).toBeGreaterThan(0);
});

it("tickers fixture parses with venue floor fields", () => {
  const page = RwasTickersSchema.parse(loadFixture("rwas-tickers.json"));
  expect(page.tickers.length).toBeGreaterThan(0);
  for (const ticker of page.tickers) {
    // Venue-floor inputs must be present on every ticker; null timestamps
    // mean "never traded/fetched" and fail the floors downstream.
    expect(ticker).toHaveProperty("converted_volume");
    expect(ticker.converted_volume).toHaveProperty("usd");
    expect(ticker).toHaveProperty("bid_ask_spread_percentage");
    expect(ticker).toHaveProperty("last_traded_at");
    expect(ticker).toHaveProperty("last_fetch_at");
    expect(ticker).toHaveProperty("is_anomaly");
    expect(ticker).toHaveProperty("is_stale");
  }
});

it("ticker without target_coin_id parses (CEX shape)", () => {
  const page = RwasTickersSchema.parse(loadFixture("rwas-tickers.json"));
  const cexTicker = structuredClone(page.tickers[0]);
  delete cexTicker.target_coin_id;
  expect(RwasTickersSchema.parse({ ...page, tickers: [cexTicker] }).tickers).toHaveLength(1);
});

it("markets rows without any market data are dropped, not drift", () => {
  // Live payloads answer an ids-filtered call with all-null rows for
  // data-less coins (observed 2026-12-06 on ratified members nvidia and
  // direxion-daily-semi-bull-3x-etf); the row is the endpoint's per-coin
  // "no data" shape, so the caller sees the coin as row-less.
  const rows = CoinsMarketsSchema.parse([
    { id: "a", symbol: "A", name: "A", current_price: 1, total_volume: 2, last_updated: "t" },
    { id: "b", symbol: "B", name: "B", current_price: null, total_volume: null, last_updated: null },
  ]);
  expect(rows.map((row) => row.id)).toEqual(["a"]);
});

it("partially null markets rows and all-data-less payloads still drift", () => {
  // A partial null IS a mistyped load-bearing field (SCHEMA_DRIFT), and an
  // ids-filtered payload with no usable row at all must never read as empty.
  const base = { id: "a", symbol: "A", name: "A" };
  expect(() =>
    CoinsMarketsSchema.parse([
      { ...base, current_price: null, total_volume: 2, last_updated: "t" },
    ]),
  ).toThrow();
  expect(() =>
    CoinsMarketsSchema.parse([
      { ...base, current_price: null, total_volume: null, last_updated: null },
    ]),
  ).toThrow();
});

it("ticker depth fields tolerate the null venues send under depth=true", () => {
  // Observed live 2026-12-06: gold's tickers page row 28 (Tapbit XAUT)
  // carries explicit nulls for both depth fields. They are recorded only,
  // never read downstream — null is tolerance, not drift.
  const page = RwasTickersSchema.parse(loadFixture("rwas-tickers.json"));
  const ticker = structuredClone(page.tickers[0]);
  ticker.cost_to_move_up_usd = null;
  ticker.cost_to_move_down_usd = null;
  expect(RwasTickersSchema.parse({ ...page, tickers: [ticker] }).tickers[0]).toMatchObject({
    cost_to_move_up_usd: null,
    cost_to_move_down_usd: null,
  });
});
