import { describe, expect, it } from "vitest";
import type { CoinGeckoClient } from "@/lib/cg/client";
import type { MarketRow, RwaDetail, Ticker, TickerPage } from "@/lib/cg/schemas";
import { runDiscovery } from "@/lib/cron/jobs";
import type { EvalDeps } from "@/lib/pipeline/evaluate";
import { createRepos } from "@/lib/repositories/types";
import type { Issuer, IssuerInsert, Repos } from "@/lib/repositories/types";

// Discovery bootstrap (§7.1): the cron's dossier pass is the first time the
// registry sees a live issuer, so discovery itself must register missing
// issuers as `unreviewed` without ever touching rows an editor already
// ruled on — and the member still blocks until review, unchanged.

const RWA_ID = "rwa-under-test";

function makeToken(
  issuerId: string,
  issuerName: string,
  coinId: string,
  solana: string,
): RwaDetail["tokens"][number] {
  return {
    id: coinId,
    symbol: coinId.slice(0, 4),
    name: coinId,
    platforms: { solana, ethereum: `0x${issuerId}` },
    issuer_details: { id: issuerId, name: issuerName },
  };
}

function makeDetail(tokens: RwaDetail["tokens"]): RwaDetail {
  return {
    id: RWA_ID,
    symbol: "rut",
    name: "RWA Under Test",
    asset_type: "stock",
    image: {},
    web_slug: RWA_ID,
    tokens,
    last_updated: "2026-12-04T12:00:00Z",
  };
}

function makeTicker(coinId: string): Ticker {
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
  };
}

const COINS = ["coin-a", "coin-b", "coin-c", "coin-d"];

// Four floor-passing, Solana-deployed issuers — a fully eligible dossier.
const detail = makeDetail([
  makeToken("issuer-a", "Issuer A", "coin-a", "SolA"),
  makeToken("issuer-b", "Issuer B", "coin-b", "SolB"),
  makeToken("issuer-c", "Issuer C", "coin-c", "SolC"),
  makeToken("issuer-d", "Issuer D", "coin-d", "SolD"),
]);

function fakeClient(): CoinGeckoClient {
  return {
    setUsage: () => {},
    rwaDetail: async () => ({ data: detail }),
    markets: async (ids: string[]) => ({
      data: ids.map(
        (id): MarketRow => ({
          id,
          symbol: id.slice(0, 4),
          name: id,
          current_price: 1,
          total_volume: 1_000,
          last_updated: "2026-12-04T12:00:00Z",
        }),
      ),
    }),
    tickers: async (): Promise<{ data: TickerPage }> => ({
      data: { name: "RWA Under Test", tickers: COINS.map(makeTicker) },
    }),
    marketChart: async (coinId: string) => ({
      data: { prices: [] },
      meta: { responseHash: `hash-${coinId}` },
    }),
  } as unknown as CoinGeckoClient;
}

async function seedWatchlist(repos: Repos): Promise<void> {
  await repos.watchlist.upsert({ rwaId: RWA_ID, slot: 1, status: "monitoring" });
}

function discoveryDeps(repos: Repos): EvalDeps {
  return {
    repos,
    client: fakeClient(),
    now: () => new Date("2026-12-04T12:00:00Z"),
  } as unknown as EvalDeps;
}

describe("discovery issuer registration", () => {
  it("registers missing issuers as unreviewed and the member still blocks", async () => {
    const repos = createRepos("memory");
    await seedWatchlist(repos);

    const outcomes = await runDiscovery(discoveryDeps(repos));

    // The unreviewed issuers are excluded by the approved filter — none is
    // approved, so no Solana target survives the filter and the member
    // blocks on the named reason: the flow is unchanged for unreviewed
    // issuers until an editor approves.
    expect(outcomes).toEqual([
      { rwaId: RWA_ID, eligible: false, reason: "SOLANA_TARGET_REQUIRED", proposed: false },
    ]);

    const expected = ["issuer-a", "issuer-b", "issuer-c", "issuer-d"];
    const rows: Issuer[] = [];
    for (const id of expected) {
      const row = await repos.issuers.byId(id);
      expect(row, `missing registry row for ${id}`).not.toBeNull();
      rows.push(row!);
    }
    for (const [index, row] of rows.entries()) {
      expect(row.id).toBe(expected[index]);
      expect(row.name).toBe(`Issuer ${expected[index]!.at(-1)!.toUpperCase()}`);
      expect(row.termsUrl).toBe(`https://www.coingecko.com/en/coins/${COINS[index]}`);
      expect(row.termsReviewStatus).toBe("unreviewed");
      expect(row.reviewer).toBe("discovery bootstrap (pre-review)");
    }
  });

  it("never modifies existing approved/rejected rows", async () => {
    const repos = createRepos("memory");
    await seedWatchlist(repos);
    const ruled: IssuerInsert[] = [
      {
        id: "issuer-a",
        name: "Issuer A",
        termsUrl: "https://example.com/a",
        termsReviewStatus: "approved",
        reviewer: "editor-1",
        termsReviewedAt: "2026-12-01T00:00:00Z",
      },
      {
        id: "issuer-b",
        name: "Issuer B",
        termsUrl: "https://example.com/b",
        termsReviewStatus: "rejected",
        reviewer: "editor-2",
        termsReviewedAt: "2026-12-01T00:00:00Z",
      },
    ];
    for (const row of ruled) await repos.issuers.put(row);

    const outcomes = await runDiscovery(discoveryDeps(repos));

    for (const row of ruled) {
      const current = await repos.issuers.byId(row.id);
      expect(current).not.toBeNull();
      expect(current!.termsReviewStatus).toBe(row.termsReviewStatus);
      expect(current!.reviewer).toBe(row.reviewer);
      expect(current!.termsUrl).toBe(row.termsUrl);
      expect(current!.termsReviewedAt).toBe(row.termsReviewedAt);
    }
    // The remaining issuers were still bootstrapped.
    expect((await repos.issuers.byId("issuer-c"))?.termsReviewStatus).toBe("unreviewed");
    expect((await repos.issuers.byId("issuer-d"))?.termsReviewStatus).toBe("unreviewed");
    // With only one approved issuer the member keeps blocking until more
    // approvals land — INSUFFICIENT_ISSUERS semantics are unchanged.
    expect(outcomes).toEqual([
      { rwaId: RWA_ID, eligible: false, reason: "INSUFFICIENT_ISSUERS", proposed: false },
    ]);
  });

  it("is idempotent: a second discovery pass re-registers nothing", async () => {
    const repos = createRepos("memory");
    await seedWatchlist(repos);
    await runDiscovery(discoveryDeps(repos));
    const puts: string[] = [];
    const put = repos.issuers.put.bind(repos.issuers);
    repos.issuers.put = async (issuer) => {
      puts.push(issuer.id);
      await put(issuer);
    };

    await runDiscovery(discoveryDeps(repos));

    expect(puts).toEqual([]);
  });
});

