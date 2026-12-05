import type { FetchLike, FetchResponseLike, UsagePort } from "@/lib/cg/client";
import { CoinGeckoClient, RateLimiter } from "@/lib/cg/client";
import type { Ticker } from "@/lib/cg/schemas";
import { FORMULA_VERSION, freezeCohort } from "@/lib/cohort/freeze";
import { JUPITER_ORDER_URL, fetchQuoteOrder as realFetchQuoteOrder } from "@/lib/jupiter";
import type { EvalDeps } from "@/lib/pipeline/evaluate";
import { createRepos } from "@/lib/repositories/types";
import type { AuditEventInsert, NeonDB, Repos } from "@/lib/repositories/types";
import { NOW, NOW_MS, windowBaseHour } from "./fixtures";

// Multi-member fixture for the watchlist cycle (plan Task 14): one shared
// memory repo set and one scripted fetch serving N independent RWA members
// through the same payload shapes as the single-RWA fixture — never a live
// service. Each member has its own issuers, coins, and Solana mints, so
// cache keys never collide and every member's calls are billed separately.

const HOUR_MS = 3_600_000;
const BUCKETS = 150;
const LETTERS = ["a", "b", "c", "d", "e"] as const;

type IssuerSpec = {
  issuerId: string;
  issuerName: string;
  coinId: string;
  solana: string | null;
  seed: number;
};

type MemberSpec = {
  rwaId: string;
  rwaName: string;
  index: number;
  issuers: IssuerSpec[];
  target: IssuerSpec;
  targetMint: string;
  jumpPct: number;
  freeze: boolean;
  drift: boolean;
  stale: boolean;
};

export type CycleMemberHandle = {
  rwaId: string;
  rwaName: string;
  targetIssuerId: string;
  targetCoinId: string;
  targetMint: string;
  cohortHash: string | null;
  baseHour: number;
};

export type CycleFixtureOptions = {
  memberCount?: number;
  /** Per-member freeze override (default: every cohort frozen). */
  freeze?: boolean[];
  /** Member indices (0-based) whose detail response drifts the schema. */
  driftMembers?: number[];
  /** Member indices (0-based) whose markets last_updated is 20 min old. */
  staleMembers?: number[];
  cgKey?: string;
  usage?: UsagePort;
  now?: Date;
};

export type CycleFixture = {
  deps: EvalDeps;
  repos: Repos;
  fetchMock: FetchLike & {
    calls: string[];
    setFailureMode: (mode: "rate-limited" | "unavailable" | "config" | null) => void;
  };
  jupiterCalls: () => number;
  members: CycleMemberHandle[];
  /** Every audit event appended through the repos (append stays intact). */
  audits: () => AuditEventInsert[];
};

/** Deterministic per-issuer wiggle: small, signed, reproducible. */
function wiggle(seed: number, i: number): number {
  return (((i * 7 + seed * 13) % 5) - 2) * 0.0001;
}

function buildMemberSpecs(options: CycleFixtureOptions): MemberSpec[] {
  const count = options.memberCount ?? 3;
  return Array.from({ length: count }, (_, index) => {
    const n = index + 1;
    const issuers: IssuerSpec[] = LETTERS.map((letter, letterIndex) => ({
      issuerId: `m${n}-issuer-${letter}`,
      issuerName: `Member ${n} ${letter.toUpperCase()} Wrappers`,
      coinId: `m${n}-coin-${letter}`,
      solana: letter === "a" || letter === "c" ? `Mint${n}${letter}${"1".repeat(38)}` : null,
      seed: index * 10 + letterIndex,
    }));
    const target = issuers[0]!;
    return {
      rwaId: `cycle-rwa-${n}`,
      rwaName: `Cycle RWA ${n}`,
      index,
      issuers,
      target,
      targetMint: `Mint${n}Target${"1".repeat(35)}`,
      jumpPct: 0.06 + index * 0.01,
      freeze: options.freeze?.[index] ?? true,
      drift: options.driftMembers?.includes(index) ?? false,
      stale: options.staleMembers?.includes(index) ?? false,
    };
  });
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

function chartPrices(spec: IssuerSpec, member: MemberSpec): [number, number][] {
  const points: [number, number][] = [];
  for (let i = 0; i < BUCKETS; i++) {
    const ts = windowBaseHour(BUCKETS) + i * HOUR_MS;
    const drift = 0.0005 * i;
    const jump =
      spec.issuerId === member.target.issuerId && i === BUCKETS - 1
        ? 1 + member.jumpPct
        : 1;
    points.push([ts, 100 * (1 + drift + wiggle(spec.seed, i)) * jump]);
  }
  return points;
}

function chartPayload(spec: IssuerSpec, member: MemberSpec): unknown {
  const points = chartPrices(spec, member);
  return {
    prices: points,
    market_caps: points.map(([ts, p]) => [ts, p * 1_000_000]),
    total_volumes: points.map(([ts, p]) => [ts, p * 10_000]),
  };
}

function marketRow(coinId: string, hit: { spec: IssuerSpec; member: MemberSpec }): unknown {
  const { spec, member } = hit;
  const isTarget = spec.issuerId === member.target.issuerId;
  const prices = chartPrices(spec, member);
  const current = isTarget
    ? prices[prices.length - 1]![1]
    : 100 * (1 + 0.0005 * (BUCKETS - 1) + wiggle(spec.seed, BUCKETS - 1));
  return {
    id: coinId,
    symbol: coinId.replace(/m\d+-coin-/, ""),
    name: `${spec.issuerName} ${member.rwaName}`,
    current_price: current,
    total_volume: isTarget ? 5_000_000 : 1_000_000,
    last_updated: member.stale
      ? new Date(NOW_MS - 20 * 60_000).toISOString()
      : new Date(NOW_MS - 30_000).toISOString(),
  };
}

function detailPayload(member: MemberSpec): unknown {
  if (member.drift) {
    // asset_type outside the closed enum — parse drifts (§4.2).
    return { id: member.rwaId, symbol: "x", name: "x", asset_type: "bogus", tokens: [] };
  }
  return {
    id: member.rwaId,
    symbol: `sym${member.index + 1}`,
    name: member.rwaName,
    asset_type: "commodity",
    image: null,
    web_slug: null,
    last_updated: NOW.toISOString(),
    tokenized_market_data: null,
    tokens: member.issuers.map((spec) => ({
      id: spec.coinId,
      symbol: spec.coinId.replace(/m\d+-coin-/, ""),
      name: `${spec.issuerName} ${member.rwaName}`,
      platforms: spec.solana === null ? { ethereum: "0x0" } : { solana: spec.solana },
      issuer_details: { id: spec.issuerId, name: spec.issuerName },
      perps_market_data: null,
    })),
  };
}

function tickersPayload(member: MemberSpec): unknown {
  return {
    name: member.rwaName,
    tickers: member.issuers.map((spec) =>
      baseTicker(
        spec.coinId,
        spec.issuerId === member.target.issuerId ? 60_000 : 10_000,
        0.1,
      ),
    ),
  };
}

function onchainInfoPayload(): unknown {
  return {
    data: {
      attributes: {
        decimals: 6,
        coingecko_coin_id: "coin",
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
          transactions: { h24: { buys: 210, sells: 190, buyers: 80, sellers: 77 } },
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

/** Seed the repo prerequisites per member: issuer rows, corporate-action
 * clears, frozen cohorts, and their positive-sign persistence snapshots. */
function seedRepos(repos: Repos, specs: MemberSpec[]): void {
  for (const member of specs) {
    for (const spec of member.issuers) {
      void repos.issuers.put({
        id: spec.issuerId,
        name: spec.issuerName,
        termsUrl: `https://example.com/terms/${spec.issuerId}`,
        termsReviewedAt: new Date(NOW_MS - 86_400_000).toISOString(),
        termsReviewStatus: "approved",
        reviewer: "fixture-reviewer",
      });
      void repos.corporateActions.put({
        issuerId: spec.issuerId,
        currentMultiplier: 1,
        pendingMultiplier: null,
        activationDateTime: null,
        sourceUrl: "https://example.com/xstocks-multipliers",
        fetchedAt: new Date(NOW_MS - (spec === member.target ? 29 : 30) * 60_000).toISOString(),
        status: "ok",
        notes: "",
      });
    }
    if (!member.freeze) {
      // Unfrozen member: the cycle's lazy §3.4 freeze derives this exact
      // hash (same deterministic target and baseHour the evaluator picks),
      // so the freshly frozen cohort opens with a live persistence chain
      // instead of a Day-1 zero count.
      const expected = freezeCohort({
        canonicalId: member.rwaId,
        targetIssuerId: member.target.issuerId,
        issuerIds: member.issuers.map((spec) => spec.issuerId),
        baseHour: windowBaseHour(BUCKETS),
        formulaVersion: FORMULA_VERSION,
      });
      for (let i = 3; i >= 1; i--) {
        void repos.paths.append({
          cohortHash: expected.cohortHash,
          at: new Date(NOW_MS - i * HOUR_MS).toISOString(),
          points: [
            {
              issuerId: member.target.issuerId,
              bucketMs: windowBaseHour(BUCKETS) + (BUCKETS - 1 - i) * HOUR_MS,
              cumulativeReturn: 0.01,
              peerMedianReturn: 0.005,
              divergence: 0.005,
            },
          ],
        });
      }
      continue;
    }
    const baseHour = windowBaseHour(BUCKETS);
    const frozen = freezeCohort({
      canonicalId: member.rwaId,
      targetIssuerId: member.target.issuerId,
      issuerIds: member.issuers.map((spec) => spec.issuerId),
      baseHour,
      formulaVersion: FORMULA_VERSION,
    });
    void repos.cohorts.put({
      cohortHash: frozen.cohortHash,
      canonicalId: member.rwaId,
      issuerTokenIds: member.issuers.map((spec) => spec.coinId).sort(),
      baseHour,
      formulaVersion: FORMULA_VERSION,
      createdAt: new Date(NOW_MS - 6 * HOUR_MS).toISOString(),
      completeBucketCount: BUCKETS,
    });
    for (let i = 3; i >= 1; i--) {
      void repos.paths.append({
        cohortHash: frozen.cohortHash,
        at: new Date(NOW_MS - i * HOUR_MS).toISOString(),
        points: [
          {
            issuerId: member.target.issuerId,
            bucketMs: windowBaseHour(BUCKETS) + (BUCKETS - 1 - i) * HOUR_MS,
            cumulativeReturn: 0.01,
            peerMedianReturn: 0.005,
            divergence: 0.005,
          },
        ],
      });
    }
  }
}

export function buildCycleFixture(options: CycleFixtureOptions = {}): CycleFixture {
  const specs = buildMemberSpecs(options);
  const byCoin = new Map<string, { spec: IssuerSpec; member: MemberSpec }>();
  const byRwaId = new Map<string, MemberSpec>();
  const byMint = new Map<string, MemberSpec>();
  for (const member of specs) {
    byRwaId.set(member.rwaId, member);
    for (const spec of member.issuers) {
      if (spec.solana !== null) byMint.set(spec.solana, member);
      byCoin.set(spec.coinId, { spec, member });
    }
  }

  const repos = createRepos("memory");
  seedRepos(repos, specs);
  const auditTrail: AuditEventInsert[] = [];
  const appendAudit = repos.audits.append.bind(repos.audits);
  repos.audits.append = async (event) => {
    auditTrail.push(event);
    await appendAudit(event);
  };

  let jupiterCount = 0;
  let failureMode: "rate-limited" | "unavailable" | "config" | null = null;

  const fetchMock = Object.assign(
    (async (url: string | URL): Promise<FetchResponseLike> => {
      const href = String(url);
      fetchMock.calls.push(href);
      if (failureMode === "rate-limited") {
        return response(429, { status: "error", code: 429 }, { "retry-after": "1" });
      }
      if (failureMode === "unavailable") return response(500, { status: "error", code: 500 });
      if (failureMode === "config") return response(401, { status: "error", code: 401 });
      if (href.startsWith(JUPITER_ORDER_URL)) {
        jupiterCount += 1;
        return response(200, jupiterOkBody());
      }
      if (href.endsWith("/key")) {
        return response(200, {
          rate_limit_request_per_minute: 999,
          monthly_call_credit: 500_000,
          current_total_monthly_calls: 1_000,
          current_remaining_monthly_calls: 499_000,
        });
      }
      if (href.includes("/coins/markets")) {
        const ids = (href.split("ids=")[1] ?? "").split(",").map(decodeURIComponent);
        return response(200, ids.map((coinId) => marketRow(coinId, byCoin.get(coinId)!)));
      }
      if (href.includes("/market_chart")) {
        const coinId = decodeURIComponent(href.split("/coins/")[1]?.split("/")[0] ?? "");
        const hit = byCoin.get(coinId);
        return response(200, hit === undefined ? { prices: [] } : chartPayload(hit.spec, hit.member));
      }
      const tickersMatch = href.match(/\/rwas\/([^/]+)\/tickers/);
      if (tickersMatch !== null) {
        const member = byRwaId.get(decodeURIComponent(tickersMatch[1]!));
        if (member === undefined) return response(404, { error: "fixture: unknown rwa" });
        return response(200, tickersPayload(member));
      }
      const detailMatch = href.match(/\/rwas\/([^/?]+)/);
      if (detailMatch !== null) {
        const member = byRwaId.get(decodeURIComponent(detailMatch[1]!));
        if (member === undefined) return response(404, { error: "fixture: unknown rwa" });
        return response(200, detailPayload(member));
      }
      if ([...byMint.keys()].some((mint) => href.includes(mint))) {
        if (href.includes("/info")) return response(200, onchainInfoPayload());
        if (href.includes("/pools")) return response(200, onchainPoolsPayload());
        if (href.includes("/trades")) return response(200, onchainTradesPayload());
      }
      return response(404, { error: "fixture: unrouted URL" });
    }) as FetchLike & {
      calls: string[];
      setFailureMode: (mode: "rate-limited" | "unavailable" | "config" | null) => void;
    },
    {
      calls: [] as string[],
      setFailureMode: (mode: "rate-limited" | "unavailable" | "config" | null) => {
        failureMode = mode;
      },
    },
  );

  const client = new CoinGeckoClient({
    apiKey: options.cgKey ?? "test-cg-key",
    // Wide-open limiter: a 3-member cycle bills ~33 calls, far past the
    // default 20/min sliding window — real throttling sleeps would blow
    // the test deadline. Budget accounting is the UsageRecorder's job.
    limiter: new RateLimiter({ sustainedPerMinute: 10_000, burstPerMinute: 10_000 }),
    cache: repos.cache,
    usage: options.usage ?? { count: () => {} },
    fetchImpl: fetchMock,
  });

  const quoteFetch = fetchMock as unknown as typeof fetch;
  const deps: EvalDeps = {
    db: undefined as unknown as NeonDB,
    repos,
    client,
    fetchQuoteOrder: (input) => realFetchQuoteOrder({ ...input, fetchImpl: quoteFetch }),
    verifyMint: async () => ({
      mint: specs[0]!.targetMint,
      ownerProgram: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
      decimals: 6,
      supplyRaw: "1000000",
      supplyUi: "1",
      accountSlot: 1,
      supplySlot: 2,
      rpcUrlLabel: "fixture-rpc",
      status: "OK",
    }),
    now: () => options.now ?? NOW,
    rpcUrl: "https://api.mainnet-beta.solana.com",
  };

  const members: CycleMemberHandle[] = specs.map((member) => {
    const baseHour = windowBaseHour(BUCKETS);
    let cohortHash: string | null = null;
    if (member.freeze) {
      const frozen = freezeCohort({
        canonicalId: member.rwaId,
        targetIssuerId: member.target.issuerId,
        issuerIds: member.issuers.map((spec) => spec.issuerId),
        baseHour,
        formulaVersion: FORMULA_VERSION,
      });
      cohortHash = frozen.cohortHash;
    }
    return {
      rwaId: member.rwaId,
      rwaName: member.rwaName,
      targetIssuerId: member.target.issuerId,
      targetCoinId: member.target.coinId,
      targetMint: member.target.solana ?? member.targetMint,
      cohortHash,
      baseHour,
    };
  });

  return {
    deps,
    repos,
    fetchMock,
    jupiterCalls: () => jupiterCount,
    members,
    audits: () => auditTrail,
  };
}
