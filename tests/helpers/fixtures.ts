import type { NeonDB } from "@/lib/repositories/types";
import { createRepos, type Repos } from "@/lib/repositories/types";
import {
  CoinGeckoClient,
  RateLimiter,
  type FetchLike,
  type FetchResponseLike,
} from "@/lib/cg/client";
import {
  fetchQuoteOrder as realFetchQuoteOrder,
  JUPITER_ORDER_URL,
} from "@/lib/jupiter";
import type { MintCheck } from "@/lib/solana";
import { bucketOf } from "@/lib/formula/path";
import { FORMULA_VERSION, freezeCohort } from "@/lib/cohort/freeze";
import type { EvalDeps } from "@/lib/pipeline/evaluate";
import type { Ticker } from "@/lib/cg/schemas";

// Fixture builder for the evaluation pipeline (plan Task 12): memory
// repositories, a real CoinGeckoClient over a scripted fetch, the real
// fetchQuoteOrder bound to the same scripted fetch, and a scripted
// verifyMint — never a live service (Global Constraints). Every price is
// generated from a deterministic formula so computed fields (divergence,
// robust score) are stable across runs.

export const NOW = new Date("2026-12-05T12:00:00.000Z");
export const NOW_MS = NOW.getTime();
export const RWA_ID = "test-gold";
export const RWA_NAME = "Test Gold";

/** The hour bucket the generated charts end at (the evaluation bucket). */
export const WINDOW_BUCKET = bucketOf(NOW_MS);
const HOUR_MS = 3_600_000;

/** The underlying target issuer and its Solana mint. */
export const TARGET_ISSUER = "issuer-target";
export const TARGET_COIN = "coin-target";
export const TARGET_MINT = "TgtMint1111111111111111111111111111111111";

type IssuerSpec = {
  issuerId: string;
  issuerName: string;
  coinId: string;
  solana: string | null;
  seed: number;
};

export const ISSUERS: IssuerSpec[] = [
  { issuerId: "issuer-target", issuerName: "Target Wrappers", coinId: TARGET_COIN, solana: TARGET_MINT, seed: 0 },
  { issuerId: "issuer-a", issuerName: "Alpha Wrappers", coinId: "coin-a", solana: "AlphaMint111111111111111111111111111111111", seed: 1 },
  { issuerId: "issuer-b", issuerName: "Beta Wrappers", coinId: "coin-b", solana: null, seed: 2 },
  { issuerId: "issuer-c", issuerName: "Gamma Wrappers", coinId: "coin-c", solana: "GammaMint111111111111111111111111111111111", seed: 3 },
  { issuerId: "issuer-d", issuerName: "Delta Wrappers", coinId: "coin-d", solana: null, seed: 4 },
];

/** Deterministic per-issuer wiggle: small, signed, reproducible. */
function wiggle(seed: number, i: number): number {
  return (((i * 7 + seed * 13) % 5) - 2) * 0.0001;
}

/** Chart price for issuer `seed` at bucket index `i` (0 = oldest). */
function priceAt(
  spec: IssuerSpec,
  i: number,
  buckets: number,
  jumpPct: number,
  jumpIssuerId: string = TARGET_ISSUER,
): number {
  const drift = 0.0005 * i;
  const jump = spec.issuerId === jumpIssuerId && i === buckets - 1 ? 1 + jumpPct : 1;
  return 100 * (1 + drift + wiggle(spec.seed, i)) * jump;
}

/** The complete-bucket series' first bucket for `buckets` chart points. */
export function windowBaseHour(buckets: number): number {
  return WINDOW_BUCKET - (buckets - 1) * HOUR_MS;
}

/** Full-precision divergence of the target at the last bucket, recomputed
 * from the same deterministic prices the fixture serves. */
export function expectedCurrentDivergence(buckets: number, jumpPct: number): number {
  const returns = ISSUERS.map((spec) => {
    const p0 = priceAt(spec, 0, buckets, jumpPct);
    const pLast = priceAt(spec, buckets - 1, buckets, jumpPct);
    return pLast / p0 - 1;
  });
  const peers = returns.slice(1).sort((a, b) => a - b);
  const mid = peers.length >> 1;
  const peerMedian =
    peers.length % 2 === 1 ? peers[mid] : (peers[mid - 1] + peers[mid]) / 2;
  return returns[0] - peerMedian;
}

function detailPayload(): unknown {
  return {
    id: RWA_ID,
    symbol: "tgold",
    name: RWA_NAME,
    asset_type: "commodity",
    image: null,
    web_slug: null,
    last_updated: NOW.toISOString(),
    tokenized_market_data: null,
    tokens: ISSUERS.map((spec) => ({
      id: spec.coinId,
      symbol: spec.coinId.replace("coin-", ""),
      name: `${spec.issuerName} ${RWA_NAME}`,
      platforms:
        spec.solana === null ? { ethereum: "0x0" } : { solana: spec.solana },
      issuer_details: { id: spec.issuerId, name: spec.issuerName },
      perps_market_data: null,
    })),
  };
}

function marketsPayload(opts: ResolvedOptions): unknown[] {
  const jumpIssuerId = opts.jumpIssuerId ?? TARGET_ISSUER;
  return ISSUERS.map((spec, k) => ({
    id: spec.coinId,
    symbol: spec.coinId.replace("coin-", ""),
    name: `${spec.issuerName} ${RWA_NAME}`,
    current_price:
      k === 0 && opts.targetCurrentPrice !== undefined
        ? opts.targetCurrentPrice
        : priceAt(spec, opts.buckets - 1, opts.buckets, opts.targetJumpPct, jumpIssuerId),
    total_volume: k === 0 ? 5_000_000 : 1_000_000,
    last_updated:
      opts.marketsLastUpdatedIso ?? new Date(NOW_MS - 30_000).toISOString(),
  }));
}

function baseTicker(coinId: string, volumeUsd: number, spread: number): Ticker {
  return {
    base: "XAU",
    target: "USD",
    market: { name: `Venue for ${coinId}`, identifier: `venue-${coinId}` },
    last: 100,
    volume: volumeUsd,
    converted_last: { usd: 100 },
    converted_volume: { usd: volumeUsd },
    bid_ask_spread_percentage: spread,
    timestamp: new Date(NOW_MS - 60_000).toISOString(),
    last_traded_at: new Date(NOW_MS - 2 * 60_000).toISOString(),
    last_fetch_at: new Date(NOW_MS - 60_000).toISOString(),
    is_anomaly: false,
    is_stale: false,
    trade_url: null,
    token_info_url: null,
    coin_id: coinId,
    target_coin_id: null,
    coin_mcap_usd: 1_000_000_000,
  };
}

function tickersPayload(opts: ResolvedOptions): unknown {
  const byCoin = new Map<string, Ticker[]>();
  for (const spec of ISSUERS) {
    const volume = spec.issuerId === TARGET_ISSUER ? 60_000 : 10_000;
    byCoin.set(spec.coinId, [baseTicker(spec.coinId, volume, 0.1)]);
  }
  const targetOverrides = opts.targetTickers;
  if (targetOverrides !== undefined && targetOverrides.length > 0) {
    byCoin.set(TARGET_COIN, targetOverrides);
  }
  return { name: RWA_NAME, tickers: [...byCoin.values()].flat() };
}

function chartPayload(coinId: string, opts: ResolvedOptions): unknown {
  const jumpIssuerId = opts.jumpIssuerId ?? TARGET_ISSUER;
  const spec = ISSUERS.find((entry) => entry.coinId === coinId);
  if (spec === undefined) {
    return { prices: [], market_caps: [], total_volumes: [] };
  }
  const points: [number, number][] = [];
  for (let i = 0; i < opts.buckets; i++) {
    const ts = windowBaseHour(opts.buckets) + i * HOUR_MS;
    points.push([ts, priceAt(spec, i, opts.buckets, opts.targetJumpPct, jumpIssuerId)]);
  }
  return {
    prices: points,
    market_caps: points.map(([ts, p]) => [ts, p * 1_000_000]),
    total_volumes: points.map(([ts, p]) => [ts, p * 10_000]),
  };
}

function onchainInfoPayload(): unknown {
  return {
    data: {
      attributes: {
        decimals: 6,
        coingecko_coin_id: TARGET_COIN,
        gt_verified: true,
        holders: { count: 1200 },
        mint_authority: null,
        freeze_authority: null,
      },
    },
  };
}

function onchainPoolsPayload(): unknown {
  return {
    data: [
      {
        attributes: {
          address: "poolLargest1111111111111111111111111111111",
          pool_created_at: new Date(NOW_MS - 90 * 86_400_000).toISOString(),
          reserve_in_usd: "500000",
          volume_usd: { h24: "300000" },
          transactions: {
            h24: { buys: 210, sells: 190, buyers: 80, sellers: 77 },
          },
        },
      },
      {
        attributes: {
          address: "poolSmaller111111111111111111111111111111",
          pool_created_at: new Date(NOW_MS - 30 * 86_400_000).toISOString(),
          reserve_in_usd: "100000",
          volume_usd: { h24: "50000" },
          transactions: { h24: { buys: 40, sells: 38, buyers: 20, sellers: 19 } },
        },
      },
    ],
  };
}

function onchainTradesPayload(): unknown {
  return {
    data: [
      {
        attributes: {
          block_timestamp: new Date(NOW_MS - 9 * 60_000).toISOString(),
          tx_hash: "sigNewest111111111111111111111111111111111",
          price_from_in_usd: "99.9",
          price_to_in_usd: "100.1",
          is_anomalous: false,
        },
      },
      {
        attributes: {
          block_timestamp: new Date(NOW_MS - 40 * 60_000).toISOString(),
          tx_hash: "sigOlder11111111111111111111111111111111111",
          price_from_in_usd: "99.5",
          price_to_in_usd: "99.8",
          is_anomalous: false,
        },
      },
    ],
  };
}

function jupiterOkBody(): Record<string, unknown> {
  return {
    outUsdValue: 100,
    priceImpact: 0.0001,
    feeBps: 5,
    routePlan: [{ swapInfo: { label: "FixturePool" } }],
  };
}

export type QuoteMode = "ok" | "no-route" | "cross-check";

export type FixtureOptions = {
  buckets?: number;
  /** Final-bucket target price jump driving the divergence (default 6%). */
  targetJumpPct?: number;
  cgKey?: string;
  marketsLastUpdatedIso?: string;
  /** Override for the target's /coins/markets current_price (quote tests). */
  targetCurrentPrice?: number;
  /** Whose final-bucket price jumps (the fixture's expected target). */
  jumpIssuerId?: string;
  /** Full replacement ticker list served for the target coin. */
  targetTickers?: Ticker[];
  /** When false, no frozen cohort row is seeded (lazy-freeze path). */
  freezeCohort?: boolean;
  /** issuerId → termsReviewStatus override (default all "approved"). */
  issuerTerms?: Record<string, string>;
  /** Corporate-action check row for the target; null seeds no row. */
  corporateAction?: {
    pendingMultiplier: number | null;
    activationIso: string | null;
  } | null;
  /** Pre-seeded persistence snapshots (same positive sign), default 3. */
  snapshots?: number;
  /** Scripted verifyMint result overrides. */
  mint?: Partial<MintCheck>;
  quoteMode?: QuoteMode;
  /** Seed a stale cache entry for the detail endpoint and fail fetches. */
  seedStaleCache?: boolean;
  rpcUrl?: string;
  jupiterApiKey?: string;
  /** Overrides the fixed fixture clock (rerun tests advance it). */
  now?: Date;
};

type FetchFailureMode = "rate-limited" | "unavailable" | "config" | null;

/** FixtureOptions with the defaults resolved — what the payload builders read. */
type ResolvedOptions = FixtureOptions & {
  buckets: number;
  targetJumpPct: number;
  cgKey: string;
  freezeCohort: boolean;
  snapshots: number;
  quoteMode: QuoteMode;
};

export type Fixture = {
  deps: EvalDeps;
  repos: Repos;
  fetchMock: FetchLike & {
    calls: string[];
    inFlightMax: number;
    setFailureMode: (mode: FetchFailureMode) => void;
  };
  jupiterCalls: () => number;
  /** The cohortHash the fixture froze (null on the lazy-freeze path). */
  cohortHash: string | null;
  baseHour: number;
};

export function buildFixture(options: FixtureOptions = {}): Fixture {
  const opts: ResolvedOptions = {
    buckets: options.buckets ?? 150,
    targetJumpPct: options.targetJumpPct ?? 0.06,
    cgKey: options.cgKey ?? "test-cg-key",
    freezeCohort: options.freezeCohort ?? true,
    snapshots: options.snapshots ?? 3,
    quoteMode: options.quoteMode ?? "ok",
    marketsLastUpdatedIso: options.marketsLastUpdatedIso,
    targetCurrentPrice: options.targetCurrentPrice,
    jumpIssuerId: options.jumpIssuerId,
    targetTickers: options.targetTickers,
    issuerTerms: options.issuerTerms,
    corporateAction: options.corporateAction,
    mint: options.mint,
    seedStaleCache: options.seedStaleCache,
    rpcUrl: options.rpcUrl ?? "https://api.mainnet-beta.solana.com",
    jupiterApiKey: options.jupiterApiKey,
  };

  const repos = createRepos("memory");

  // ——— frozen cohort (the default path; lazy freeze tests omit it) ———
  let cohortHash: string | null = null;
  const baseHour = windowBaseHour(opts.buckets);
  if (opts.freezeCohort) {
    const frozen = freezeCohort({
      canonicalId: RWA_ID,
      targetIssuerId: TARGET_ISSUER,
      issuerIds: ISSUERS.map((spec) => spec.issuerId),
      baseHour,
      formulaVersion: FORMULA_VERSION,
    });
    cohortHash = frozen.cohortHash;
    void repos.cohorts.put({
      cohortHash: frozen.cohortHash,
      canonicalId: RWA_ID,
      issuerTokenIds: ISSUERS.map((spec) => spec.coinId).sort(),
      baseHour,
      formulaVersion: FORMULA_VERSION,
      createdAt: new Date(NOW_MS - 6 * HOUR_MS).toISOString(),
      completeBucketCount: opts.buckets,
    });
  }

  // ——— issuers (terms review status feeds the pre-freeze exclusion) ———
  for (const spec of ISSUERS) {
    void repos.issuers.put({
      id: spec.issuerId,
      name: spec.issuerName,
      termsUrl: `https://example.com/terms/${spec.issuerId}`,
      termsReviewedAt: new Date(NOW_MS - 86_400_000).toISOString(),
      termsReviewStatus: opts.issuerTerms?.[spec.issuerId] ?? "approved",
      reviewer: "fixture-reviewer",
    });
  }

  // ——— corporate-action checks: clear rows for every issuer; the option
  // overrides only the target issuer's row (latest by fetchedAt wins) ———
  if (opts.corporateAction !== null) {
    for (const spec of ISSUERS) {
      const isTarget = spec.issuerId === TARGET_ISSUER;
      const action = isTarget ? (opts.corporateAction ?? { pendingMultiplier: null, activationIso: null }) : null;
      void repos.corporateActions.put({
        issuerId: spec.issuerId,
        currentMultiplier: 1,
        pendingMultiplier: action?.pendingMultiplier ?? null,
        activationDateTime: action?.activationIso ?? null,
        sourceUrl: "https://example.com/xstocks-multipliers",
        fetchedAt: new Date(NOW_MS - (isTarget ? 29 : 30) * 60_000).toISOString(),
        status: "ok",
        notes: "",
      });
    }
  }

  // ——— persistence snapshots (same positive sign, ≥ 5 min apart) ———
  for (let i = opts.snapshots; i >= 1; i--) {
    void repos.paths.append({
      cohortHash: cohortHash ?? "unfrozen",
      at: new Date(NOW_MS - i * HOUR_MS).toISOString(),
      points: [
        {
          issuerId: TARGET_ISSUER,
          bucketMs: WINDOW_BUCKET - i * HOUR_MS,
          cumulativeReturn: 0.01,
          peerMedianReturn: 0.005,
          divergence: 0.005,
        },
      ],
    });
  }

  // ——— stale-cache seeding: beyond-TTL detail entry, fetches fail ———
  if (opts.seedStaleCache) {
    void repos.cache.put({
      key: `cg:rwas:${RWA_ID}:detail`,
      payload: detailPayload(),
      fetchedAt: new Date(Date.now() - 7 * HOUR_MS).toISOString(),
      asOf: new Date(Date.now() - 7 * HOUR_MS).toISOString(),
      cacheStatus: "LIVE",
      responseHash: "a".repeat(64),
    });
  }

  // ——— scripted fetch ———
  let jupiterCount = 0;
  let failureMode: FetchFailureMode = null;
  const fetchMock = Object.assign(
    (async (url: string | URL): Promise<FetchResponseLike> => {
      const href = String(url);
      fetchMock.calls.push(href);
      fetchMock.inFlight += 1;
      fetchMock.inFlightMax = Math.max(fetchMock.inFlightMax, fetchMock.inFlight);
      try {
        if (opts.seedStaleCache) throw new TypeError("network down");
        if (failureMode === "rate-limited") {
          return response(429, { status: "error", code: 429 }, { "retry-after": "1" });
        }
        if (failureMode === "unavailable") return response(500, { status: "error", code: 500 });
        if (failureMode === "config") return response(401, { status: "error", code: 401 });
        if (href.startsWith(JUPITER_ORDER_URL)) {
          jupiterCount += 1;
          if (opts.quoteMode === "no-route") return response(404, { error: "no route" });
          if (opts.quoteMode === "cross-check") {
            return response(200, { ...jupiterOkBody(), outUsdValue: 130 });
          }
          return response(200, jupiterOkBody());
        }
        if (href.includes("/coins/markets")) return response(200, marketsPayload(opts));
        if (href.includes("/market_chart")) {
          const coinId = decodeURIComponent(
            href.split("/coins/")[1]?.split("/")[0] ?? "",
          );
          return response(200, chartPayload(coinId, opts));
        }
        if (href.includes(`/rwas/${RWA_ID}/tickers`)) {
          return response(200, tickersPayload(opts));
        }
        if (href.includes(`/rwas/${RWA_ID}`)) return response(200, detailPayload());
        if (ISSUERS.some((spec) => spec.solana !== null && href.includes(spec.solana))) {
          if (href.includes("/info")) return response(200, onchainInfoPayload());
          if (href.includes("/pools")) return response(200, onchainPoolsPayload());
          if (href.includes("/trades")) return response(200, onchainTradesPayload());
        }
        return response(404, { error: "fixture: unrouted URL" });
      } finally {
        fetchMock.inFlight -= 1;
      }
    }) as FetchLike & {
      calls: string[];
      inFlight: number;
      inFlightMax: number;
      setFailureMode: (mode: FetchFailureMode) => void;
    },
    {
      calls: [] as string[],
      inFlight: 0,
      inFlightMax: 0,
      setFailureMode: (mode: FetchFailureMode) => {
        failureMode = mode;
      },
    },
  );

  const client = new CoinGeckoClient({
    apiKey: opts.cgKey,
    limiter: new RateLimiter(),
    cache: repos.cache,
    usage: { count: () => {} },
    fetchImpl: fetchMock,
  });

  const mint: MintCheck = {
    mint: TARGET_MINT,
    ownerProgram: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
    decimals: 6,
    supplyRaw: "1000000",
    supplyUi: "1",
    accountSlot: 1,
    supplySlot: 2,
    rpcUrlLabel: "fixture-rpc",
    status: "OK",
    ...(options.mint ?? {}),
  };

  // The quote module types fetchImpl as the platform fetch; the scripted
  // mock satisfies the runtime surface (ok, status, text) the quote reads.
  const quoteFetch = fetchMock as unknown as typeof fetch;

  const deps: EvalDeps = {
    // Test seam: the memory lease path is selected when no drizzle db is
    // bound (production always binds getDb(); see evaluate.ts).
    db: undefined as unknown as NeonDB,
    repos,
    client,
    fetchQuoteOrder: (input) => realFetchQuoteOrder({ ...input, fetchImpl: quoteFetch }),
    verifyMint: async () => mint,
    now: () => options.now ?? NOW,
    rpcUrl: opts.rpcUrl,
    jupiterApiKey: opts.jupiterApiKey,
  };

  return {
    deps,
    repos,
    fetchMock,
    jupiterCalls: () => jupiterCount,
    cohortHash,
    baseHour,
  };
}

/** Minimal HTTP response stand-in; matches the client's FetchLike surface. */
function response(
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
): FetchResponseLike {
  const text = JSON.stringify(body);
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => text,
    headers: { get: (name) => headers[name.toLowerCase()] ?? null },
  };
}
