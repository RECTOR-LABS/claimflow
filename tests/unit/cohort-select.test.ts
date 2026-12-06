import { expect, it } from "vitest";
import type {
  MarketRow,
  RwaDetail,
  Ticker,
  TickerPage,
} from "@/lib/cg/schemas";
import { buildDossier, rankCandidates } from "@/lib/cohort/select";

// Synthetic cohort-selection fixtures (SPEC-BE §3.4 steps 2–6, §7.1). All
// data below is invented; venue timestamps anchor on the tickers' own
// last_fetch_at so dossier evaluation is deterministic.

function makeToken(
  issuerId: string,
  issuerName: string,
  coinId: string,
  opts: { solana?: string; platforms?: Record<string, string> } = {},
): RwaDetail["tokens"][number] {
  const platforms =
    opts.platforms ??
    (opts.solana === undefined
      ? { ethereum: `0x${issuerId}`}
      : { solana: opts.solana, ethereum: `0x${issuerId}` });
  return {
    id: coinId,
    symbol: coinId.slice(0, 4),
    name: coinId,
    platforms,
    issuer_details: { id: issuerId, name: issuerName },
  };
}

function makeDetail(tokens: RwaDetail["tokens"]): RwaDetail {
  return {
    id: "rwa-under-test",
    symbol: "rut",
    name: "RWA Under Test",
    asset_type: "stock",
    image: {},
    web_slug: "rwa-under-test",
    tokens,
    last_updated: "2026-12-04T12:00:00Z",
  };
}

function makeMarketRow(coinId: string, totalVolume: number): MarketRow {
  return {
    id: coinId,
    symbol: coinId.slice(0, 4),
    name: coinId,
    current_price: 1,
    total_volume: totalVolume,
    last_updated: "2026-12-04T12:00:00Z",
  };
}

function makeTicker(coinId: string, overrides: Partial<Ticker> = {}): Ticker {
  return {
    base: "GLD",
    target: "USDC",
    market: { name: "Venue A", identifier: "venue-a" },
    last: 1,
    volume: 10_000,
    converted_last: { usd: 1 },
    converted_volume: { usd: 20_000 },
    bid_ask_spread_percentage: 0.5,
    timestamp: "2026-12-04T11:55:00+00:00",
    last_traded_at: "2026-12-04T11:55:00+00:00",
    last_fetch_at: "2026-12-04T11:59:00+00:00",
    is_anomaly: false,
    is_stale: false,
    trade_url: null,
    token_info_url: null,
    coin_id: coinId,
    coin_mcap_usd: 1_000_000,
    ...overrides,
  };
}

function makeTickerPage(tickers: Ticker[]): TickerPage {
  return { name: "RWA Under Test", tickers };
}

function makeDeps(dossier: {
  detail: RwaDetail;
  markets: MarketRow[];
  tickers: Ticker[];
}): Parameters<typeof buildDossier>[1] {
  return {
    detail: async () => dossier.detail,
    markets: async (ids: string[]) =>
      dossier.markets.filter((row) => ids.includes(row.id)),
    tickers: async () => makeTickerPage(dossier.tickers),
  };
}

/** Four floor-passing issuers, each Solana-deployed, one qualified ticker each. */
function eligibleDetail(): RwaDetail {
  return makeDetail([
    makeToken("issuer-a", "Issuer A", "coin-a", { solana: "SolA" }),
    makeToken("issuer-b", "Issuer B", "coin-b", { solana: "SolB" }),
    makeToken("issuer-c", "Issuer C", "coin-c", { solana: "SolC" }),
    makeToken("issuer-d", "Issuer D", "coin-d", { solana: "SolD" }),
  ]);
}

function eligibleDeps() {
  const coins = ["coin-a", "coin-b", "coin-c", "coin-d"];
  return makeDeps({
    detail: eligibleDetail(),
    markets: coins.map((coinId) => makeMarketRow(coinId, 1_000)),
    tickers: coins.map((coinId) =>
      makeTicker(coinId, { converted_volume: { usd: 20_000 } }),
    ),
  });
}

it("duplicate issuer token ids are rejected pre-cohort", async () => {
  // Two tokens with the same issuer_details.id AND the same coinId — the
  // cohort can never be constructed, whatever the other issuers look like.
  const detail = makeDetail([
    makeToken("issuer-a", "Issuer A", "coin-a", { solana: "SolA" }),
    makeToken("issuer-a", "Issuer A", "coin-a", { solana: "SolA" }),
    makeToken("issuer-b", "Issuer B", "coin-b", { solana: "SolB" }),
    makeToken("issuer-c", "Issuer C", "coin-c", { solana: "SolC" }),
    makeToken("issuer-d", "Issuer D", "coin-d", { solana: "SolD" }),
  ]);
  const deps = makeDeps({
    detail,
    markets: [makeMarketRow("coin-a", 1_000), makeMarketRow("coin-b", 1_000), makeMarketRow("coin-c", 1_000), makeMarketRow("coin-d", 1_000)],
    tickers: [],
  });
  const dossier = await buildDossier("rwa-under-test", deps);
  expect(dossier.eligible).toBe(false);
  expect(dossier.reason).toBe("DUPLICATE_ISSUER_TOKEN");
  expect(dossier.targetIssuerId).toBeNull();
});

it("one token per issuer by highest fresh volume ties by coinId ascending", async () => {
  const detail = makeDetail([
    // issuer-a: coin-a2 has the higher fresh volume — it must win.
    makeToken("issuer-a", "Issuer A", "coin-a1"),
    makeToken("issuer-a", "Issuer A", "coin-a2"),
    // issuer-b: equal fresh volumes — the lower coinId must win.
    makeToken("issuer-b", "Issuer B", "coin-b1"),
    makeToken("issuer-b", "Issuer B", "coin-b0"),
    // issuer-c: coin-c1 has no markets row at all — no fresh volume, so the
    // rowless token loses to any token with one.
    makeToken("issuer-c", "Issuer C", "coin-c1"),
    makeToken("issuer-c", "Issuer C", "coin-c0"),
    makeToken("issuer-d", "Issuer D", "coin-d"),
  ]);
  const deps = makeDeps({
    detail,
    markets: [
      makeMarketRow("coin-a1", 100),
      makeMarketRow("coin-a2", 200),
      makeMarketRow("coin-b1", 500),
      makeMarketRow("coin-b0", 500),
      makeMarketRow("coin-c0", 1),
      makeMarketRow("coin-d", 1_000),
    ],
    tickers: [
      makeTicker("coin-a2"),
      makeTicker("coin-b0"),
      makeTicker("coin-c0"),
      makeTicker("coin-d"),
    ],
  });
  const dossier = await buildDossier("rwa-under-test", deps);
  const coinByIssuer = new Map(
    dossier.issuers.map((issuer) => [issuer.issuerId, issuer.coinId]),
  );
  expect(coinByIssuer.get("issuer-a")).toBe("coin-a2");
  expect(coinByIssuer.get("issuer-b")).toBe("coin-b0");
  expect(coinByIssuer.get("issuer-c")).toBe("coin-c0");
  expect(dossier.issuers.length).toBe(4);
});

it("fewer than four issuers is ineligible", async () => {
  const detail = makeDetail([
    makeToken("issuer-a", "Issuer A", "coin-a", { solana: "SolA" }),
    makeToken("issuer-b", "Issuer B", "coin-b", { solana: "SolB" }),
    makeToken("issuer-c", "Issuer C", "coin-c", { solana: "SolC" }),
  ]);
  const deps = makeDeps({
    detail,
    markets: ["coin-a", "coin-b", "coin-c"].map((coinId) =>
      makeMarketRow(coinId, 1_000),
    ),
    tickers: [],
  });
  const dossier = await buildDossier("rwa-under-test", deps);
  expect(dossier.eligible).toBe(false);
  expect(dossier.reason).toBe("INSUFFICIENT_ISSUERS");
  expect(dossier.issuerCount).toBe(3);
  expect(dossier.targetIssuerId).toBeNull();
});

it("no solana-deployed target is ineligible with SOLANA_TARGET_REQUIRED", async () => {
  const detail = makeDetail([
    makeToken("issuer-a", "Issuer A", "coin-a"),
    makeToken("issuer-b", "Issuer B", "coin-b"),
    makeToken("issuer-c", "Issuer C", "coin-c"),
    makeToken("issuer-d", "Issuer D", "coin-d"),
  ]);
  const deps = makeDeps({
    detail,
    markets: ["coin-a", "coin-b", "coin-c", "coin-d"].map((coinId) =>
      makeMarketRow(coinId, 1_000),
    ),
    tickers: ["coin-a", "coin-b", "coin-c", "coin-d"].map((coinId) =>
      makeTicker(coinId),
    ),
  });
  const dossier = await buildDossier("rwa-under-test", deps);
  expect(dossier.eligible).toBe(false);
  expect(dossier.reason).toBe("SOLANA_TARGET_REQUIRED");
  expect(dossier.solanaIssuerCount).toBe(0);
  expect(dossier.targetIssuerId).toBeNull();
});

it("target issuer is the highest-qualified-volume solana-deployed issuer", async () => {
  // All four issuers are Solana-deployed and floor-passing; qualified venue
  // volume comes from the tickers, so each issuer's ticker carries a
  // different converted_volume. issuer-b and issuer-d tie at 60,000 — the
  // target resolves to issuer-b by issuerId ascending.
  const volumeByCoin: Record<string, number> = {
    "coin-a": 20_000,
    "coin-b": 60_000,
    "coin-c": 30_000,
    "coin-d": 60_000,
  };
  const coins = ["coin-a", "coin-b", "coin-c", "coin-d"];
  const deps = makeDeps({
    detail: eligibleDetail(),
    markets: coins.map((coinId) => makeMarketRow(coinId, 1_000)),
    tickers: coins.map((coinId) =>
      makeTicker(coinId, { converted_volume: { usd: volumeByCoin[coinId] } }),
    ),
  });
  const dossier = await buildDossier("rwa-under-test", deps);
  expect(dossier.eligible).toBe(true);
  expect(dossier.reason).toBeUndefined();
  expect(dossier.targetIssuerId).toBe("issuer-b");
  expect(dossier.solanaIssuerCount).toBe(4);
  expect(dossier.aggregateQualifiedVolumeUsd).toBe(170_000);
});

it("ranking is deterministic and volume-descending", async () => {
  const eligible = async (rwaId: string, volume: number) => {
    const deps = eligibleDeps();
    const dossier = await buildDossier(rwaId, deps);
    return { ...dossier, rwaId, aggregateQualifiedVolumeUsd: volume };
  };
  const dossiers = [
    await eligible("rwa-b", 500),
    await eligible("rwa-a", 500),
    await eligible("rwa-c", 900),
  ];
  const ineligible = {
    ...(await eligible("rwa-d", 99_999)),
    eligible: false,
    reason: "INSUFFICIENT_ISSUERS",
    targetIssuerId: null,
  };

  const rankedA = rankCandidates([...dossiers, ineligible]);
  const rankedB = rankCandidates([ineligible, ...dossiers.slice().reverse()]);
  expect(rankedA.map((dossier) => dossier.rwaId)).toEqual([
    "rwa-c",
    "rwa-a",
    "rwa-b",
    "rwa-d",
  ]);
  expect(rankedB.map((dossier) => dossier.rwaId)).toEqual(
    rankedA.map((dossier) => dossier.rwaId),
  );
});
