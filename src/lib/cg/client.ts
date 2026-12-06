import { createHash } from "node:crypto";
import { z } from "zod";
import {
  CACHE_TTL_MS,
  type CacheStatus,
  type Cached,
} from "@/lib/cg/cache-policy";
import {
  CoinsMarketsSchema,
  MarketChartSchema,
  RwaDetailSchema,
  RwaListSchema,
  RwasTickersSchema,
  type MarketChart,
  type RwaDetail,
  type RwaList,
  type TickerPage,
} from "@/lib/cg/schemas";
import {
  CgKeySchema,
  OnchainInfoSchema,
  OnchainPoolsSchema,
  OnchainTradesSchema,
  type CgKey,
  type OnchainInfo,
  type OnchainPools,
  type OnchainTrades,
} from "@/lib/cg/schemas-onchain";
import {
  nowIso,
  type CacheEntry,
  type CacheRepo,
} from "@/lib/repositories/types";

// CoinGecko client (SPEC-BE §4.1–§4.5): rate-limited cached fetches with the
// pinned retry policy. Rate limits: 20 req/min sustained, 200/min burst
// ceiling, ≤ 4 concurrent upstream requests — semaphore + sliding window.
// Errors count toward the budget exactly like successes. Retry ONLY
// transient 429/5xx, exponential backoff with full jitter, ≤ 3 attempts;
// 400/401/403/1020 (and every other non-transient status) never retry.
// Cache semantics (§4.3): within TTL → CACHED; beyond TTL → refetch, on
// success LIVE, on transient upstream failure (5xx exhaustion, network
// error) the stale entry is served as STALE_CACHE (inspectable; never
// creates a new live claim). RATE_LIMITED exhaustion always propagates —
// it stops the whole evaluation (§4.4) — and CONFIG always propagates too
// (§4.4: surface the sanitized access error; a revoked key is never masked
// endpoint-by-endpoint). SCHEMA_DRIFT and budget aborts are never masked
// by a stale serve.

export type CoinsMarkets = z.infer<typeof CoinsMarketsSchema>;

/** The minimal HTTP response surface the client consumes. */
export interface FetchResponseLike {
  status: number;
  ok: boolean;
  text(): Promise<string>;
  headers: { get(name: string): string | null };
}

export interface FetchInitLike {
  headers?: Record<string, string>;
  /** Provider responses are never double-cached by the platform fetch. */
  cache?: "no-store";
}

export type FetchLike = (
  url: string,
  init?: FetchInitLike,
) => Promise<FetchResponseLike>;

/**
 * The budget hook (plan Task 8): called once per upstream attempt, success
 * or failure alike. Task 9's UsageRecorder satisfies it and throws
 * BudgetExceededError from `count` when a ceiling would be crossed — that
 * error aborts the evaluation and is never swallowed here.
 */
export interface UsagePort {
  count(provider: string, endpoint: string, ok: boolean): void;
}

/** A response is missing or mistyping a load-bearing field (§4.2). */
export class SchemaDriftError extends Error {
  readonly endpoint: string;
  readonly field: string;

  constructor(endpoint: string, field: string) {
    super(
      `SCHEMA_DRIFT: ${endpoint} missing or mistyping load-bearing field "${field}"`,
    );
    this.name = "SchemaDriftError";
    this.endpoint = endpoint;
    this.field = field;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export type UpstreamErrorKind =
  | "RATE_LIMITED"
  | "UPSTREAM_UNAVAILABLE"
  | "CONFIG";

export interface UpstreamErrorOptions {
  requestId?: string;
  /** Server-provided reset hint (Retry-After), 429s only. */
  retryAfterMs?: number;
  cause?: unknown;
}

/** An upstream call failed; kind drives the closed status taxonomy (§9.2). */
export class UpstreamError extends Error {
  readonly httpStatus: number;
  readonly kind: UpstreamErrorKind;
  readonly requestId?: string;
  readonly retryAfterMs?: number;

  constructor(
    httpStatus: number,
    kind: UpstreamErrorKind,
    options: UpstreamErrorOptions = {},
  ) {
    const { requestId, retryAfterMs, cause } = options;
    super(
      `CoinGecko request failed: ${kind} (HTTP ${httpStatus})${
        requestId === undefined ? "" : `; request ${requestId}`
      }`,
      { cause },
    );
    this.name = "UpstreamError";
    this.httpStatus = httpStatus;
    this.kind = kind;
    this.requestId = requestId;
    this.retryAfterMs = retryAfterMs;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export interface RateLimiterOptions {
  sustainedPerMinute?: number;
  burstPerMinute?: number;
  maxConcurrent?: number;
  windowMs?: number;
}

/**
 * Semaphore + sliding window (SPEC-BE §4.4): at most `maxConcurrent`
 * requests in flight, and at most `sustainedPerMinute` (burst ceiling
 * `burstPerMinute`) attempts in any `windowMs`. Errors pass through the
 * window exactly like successes — they count toward the budget.
 */
export class RateLimiter {
  private readonly sustainedPerMinute: number;
  private readonly burstPerMinute: number;
  private readonly maxConcurrent: number;
  private readonly windowMs: number;
  /** Attempt timestamps inside the current window, oldest first. */
  private readonly attempts: number[] = [];
  private inFlightCount = 0;
  private readonly slotWaiters: Array<() => void> = [];

  constructor(options: RateLimiterOptions = {}) {
    this.sustainedPerMinute = options.sustainedPerMinute ?? 20;
    this.burstPerMinute = options.burstPerMinute ?? 200;
    this.maxConcurrent = options.maxConcurrent ?? 4;
    this.windowMs = options.windowMs ?? 60_000;
  }

  /** Requests currently inside the guarded section. */
  get inFlight(): number {
    return this.inFlightCount;
  }

  /** Run `fn` under the concurrency semaphore and the sliding rate window. */
  async run<T>(fn: () => Promise<T>): Promise<T> {
    await this.acquireSlot();
    try {
      await this.waitForWindowCapacity();
      this.attempts.push(Date.now());
      return await fn();
    } finally {
      this.releaseSlot();
    }
  }

  private acquireSlot(): Promise<void> {
    if (this.inFlightCount < this.maxConcurrent) {
      this.inFlightCount++;
      return Promise.resolve();
    }
    const { promise, resolve } = Promise.withResolvers<void>();
    this.slotWaiters.push(resolve);
    return promise;
  }

  private releaseSlot(): void {
    this.inFlightCount--;
    const next = this.slotWaiters.shift();
    if (next === undefined) return;
    // The slot hands over directly: the waiter counts as in flight from
    // this synchronous hand-off on.
    this.inFlightCount++;
    next();
  }

  private async waitForWindowCapacity(): Promise<void> {
    for (;;) {
      const now = Date.now();
      const expiry = now - this.windowMs;
      while (this.attempts.length > 0 && this.attempts[0] <= expiry) {
        this.attempts.shift();
      }
      // The sustained floor binds long before the burst ceiling can; the
      // burst check stays explicit so a future sustained-raise keeps the
      // provider ceiling honest.
      if (
        this.attempts.length < this.sustainedPerMinute &&
        this.attempts.length < this.burstPerMinute
      ) {
        return;
      }
      await sleep(Math.max(this.attempts[0] + this.windowMs - now, 1));
    }
  }
}

/** The single timer seam the window wait and the backoff share. */
function sleep(ms: number): Promise<void> {
  const { promise, resolve } = Promise.withResolvers<void>();
  setTimeout(resolve, ms);
  return promise;
}

const BASE_BACKOFF_MS = 500;
const MAX_BACKOFF_MS = 8_000;
const MAX_ATTEMPTS = 3;
const PROVIDER = "coingecko";

/**
 * The `/key` cache entry (§4.3: 15 min + after each run). The watchlist
 * cycle drops it before the after-run poll so the read is fresh.
 */
export const KEY_CACHE_KEY = "cg:key";

/** Never retried (§4.4): client errors and Cloudflare access blocks. */
const NEVER_RETRY_STATUSES: ReadonlySet<number> = new Set([
  400,
  401,
  403,
  1020,
]);

/**
 * The transient set worth retrying (§4.4): 429 and 5xx. Status 1020 is
 * numerically ≥ 500 but is a Cloudflare access block — never transient.
 */
function isTransient(status: number): boolean {
  return status === 429 || (status >= 500 && !NEVER_RETRY_STATUSES.has(status));
}

/**
 * Exponential backoff with full jitter (§4.4): a uniform draw from
 * [0, base·2^(attempt−1)] capped at MAX_BACKOFF_MS, floored by any
 * server-provided Retry-After hint.
 */
function backoffDelay(attempt: number, floorMs: number | undefined): number {
  const exponential = Math.min(
    MAX_BACKOFF_MS,
    BASE_BACKOFF_MS * 2 ** (attempt - 1),
  );
  return Math.max(Math.random() * exponential, floorMs ?? 0);
}

function responseHash(body: string): string {
  return createHash("sha256").update(body).digest("hex");
}

/**
 * Sanitized request id for error reporting (§4.4, §14): a response header
 * or the error body's own request_id field — never the error body itself,
 * which is never surfaced verbatim.
 */
function extractRequestId(
  response: FetchResponseLike,
  body: string,
): string | undefined {
  const header = response.headers.get("x-request-id");
  if (header !== null && header !== "") return header;
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    // Error bodies are sometimes not JSON (e.g. Cloudflare 1020 pages).
    return undefined;
  }
  if (typeof json !== "object" || json === null) return undefined;
  const source =
    "status" in json && typeof json.status === "object" && json.status !== null
      ? json.status
      : json;
  if (!("request_id" in source)) return undefined;
  const value = source.request_id;
  return typeof value === "string" && value !== "" ? value : undefined;
}

interface EndpointSpec<S extends z.ZodType> {
  /** Canonical endpoint label for usage rows and drift errors. */
  readonly endpoint: string;
  readonly url: string;
  /** Cache key; covers every request parameter. */
  readonly cacheKey: string;
  readonly ttlMs: number;
  readonly schema: S;
}

export interface CoinGeckoClientOptions {
  /**
   * The single Analyst key (ADR-008); travels only in the
   * x-cg-pro-api-key request header — never logged, cached, or persisted.
   */
  apiKey: string;
  baseUrl?: string;
  limiter: RateLimiter;
  cache: CacheRepo;
  usage: UsagePort;
  fetchImpl?: FetchLike;
}

/** Provider-cache key of the cached `/rwas/list` payload (24 h TTL). */
export const RWAS_LIST_CACHE_KEY = "cg:rwas:list";

export class CoinGeckoClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly limiter: RateLimiter;
  private readonly cache: CacheRepo;
  private usage: UsagePort;
  private readonly fetchImpl: FetchLike;

  constructor(options: CoinGeckoClientOptions) {
    this.apiKey = options.apiKey;
    this.baseUrl = options.baseUrl ?? "https://pro-api.coingecko.com/api/v3";
    this.limiter = options.limiter;
    this.cache = options.cache;
    this.usage = options.usage;
    this.fetchImpl = options.fetchImpl ?? ((url, init) => fetch(url, init));
  }

  rwaList(): Promise<Cached<RwaList>> {
    return this.fetchCached({
      endpoint: "/rwas/list",
      url: `${this.baseUrl}/rwas/list`,
      cacheKey: RWAS_LIST_CACHE_KEY,
      ttlMs: CACHE_TTL_MS.rwasList,
      schema: RwaListSchema,
    });
  }

  rwaDetail(id: string): Promise<Cached<RwaDetail>> {
    const encoded = encodeURIComponent(id);
    return this.fetchCached({
      endpoint: "/rwas/{id}",
      url: `${this.baseUrl}/rwas/${encoded}?tokens=true&tokenized_market_data=true`,
      cacheKey: `cg:rwas:${encoded}:detail`,
      ttlMs: CACHE_TTL_MS.cohortDetail,
      schema: RwaDetailSchema,
    });
  }

  markets(ids: string[]): Promise<Cached<CoinsMarkets>> {
    const idsParam = ids.map((id) => encodeURIComponent(id)).join(",");
    return this.fetchCached({
      endpoint: "/coins/markets",
      url: `${this.baseUrl}/coins/markets?vs_currency=usd&ids=${idsParam}`,
      cacheKey: `cg:coins:markets:${idsParam}`,
      ttlMs: CACHE_TTL_MS.coinsMarkets,
      schema: CoinsMarketsSchema,
    });
  }

  marketChart(coinId: string, days = 7): Promise<Cached<MarketChart>> {
    const encoded = encodeURIComponent(coinId);
    return this.fetchCached({
      endpoint: "/coins/{id}/market_chart",
      url: `${this.baseUrl}/coins/${encoded}/market_chart?vs_currency=usd&days=${days}&interval=hourly`,
      cacheKey: `cg:coins:${encoded}:market_chart:${days}`,
      ttlMs: CACHE_TTL_MS.marketChart,
      schema: MarketChartSchema,
    });
  }

  tickers(rwaId: string, page?: number): Promise<Cached<TickerPage>> {
    const encoded = encodeURIComponent(rwaId);
    return this.fetchCached({
      endpoint: "/rwas/{id}/tickers",
      url: `${this.baseUrl}/rwas/${encoded}/tickers?depth=true&dex_pair_format=symbol${
        page === undefined ? "" : `&page=${page}`
      }`,
      cacheKey: `cg:rwas:${encoded}:tickers:${page ?? 1}`,
      ttlMs: CACHE_TTL_MS.tickers,
      schema: RwasTickersSchema,
    });
  }

  onchainPools(address: string): Promise<Cached<OnchainPools>> {
    const encoded = encodeURIComponent(address);
    return this.fetchCached({
      endpoint: "/onchain/networks/solana/tokens/{address}/pools",
      url: `${this.baseUrl}/onchain/networks/solana/tokens/${encoded}/pools?include=base_token,quote_token,dex`,
      cacheKey: `cg:onchain:solana:${encoded}:pools`,
      ttlMs: CACHE_TTL_MS.onchainPoolInfo,
      schema: OnchainPoolsSchema,
    });
  }

  onchainInfo(address: string): Promise<Cached<OnchainInfo>> {
    const encoded = encodeURIComponent(address);
    return this.fetchCached({
      endpoint: "/onchain/networks/solana/tokens/{address}/info",
      url: `${this.baseUrl}/onchain/networks/solana/tokens/${encoded}/info`,
      cacheKey: `cg:onchain:solana:${encoded}:info`,
      ttlMs: CACHE_TTL_MS.onchainPoolInfo,
      schema: OnchainInfoSchema,
    });
  }

  onchainTrades(address: string): Promise<Cached<OnchainTrades>> {
    const encoded = encodeURIComponent(address);
    return this.fetchCached({
      endpoint: "/onchain/networks/solana/tokens/{address}/trades",
      url: `${this.baseUrl}/onchain/networks/solana/tokens/${encoded}/trades?trading_period=1d&include_anomalous=false`,
      cacheKey: `cg:onchain:solana:${encoded}:trades`,
      ttlMs: CACHE_TTL_MS.onchainTrades,
      schema: OnchainTradesSchema,
    });
  }

  key(): Promise<Cached<CgKey>> {
    return this.fetchCached({
      endpoint: "/key",
      url: `${this.baseUrl}/key`,
      cacheKey: KEY_CACHE_KEY,
      ttlMs: CACHE_TTL_MS.key,
      schema: CgKeySchema,
    });
  }

  /**
   * Re-binds the budget hook (§4.4). The watchlist cycle injects its own
   * recorder so every member call inside the cycle is billed against the
   * per-member and per-cycle ceilings, whatever port the client was built
   * with.
   */
  setUsage(usage: UsagePort): void {
    this.usage = usage;
  }

  private async fetchCached<S extends z.ZodType>(
    spec: EndpointSpec<S>,
  ): Promise<Cached<z.output<S>>> {
    const cached = await this.cache.get(spec.cacheKey);
    if (cached !== null && this.isFresh(cached.fetchedAt, spec.ttlMs)) {
      return this.servedEntry<z.output<S>>(cached, "CACHED");
    }
    try {
      const body = await this.fetchWithRetry(spec.url, spec.endpoint);
      const data = this.parseOrDrift(spec, body);
      const fetchedAt = nowIso();
      const entry: CacheEntry = {
        key: spec.cacheKey,
        payload: data,
        fetchedAt,
        asOf: fetchedAt,
        cacheStatus: "LIVE",
        responseHash: responseHash(body),
      };
      await this.cache.put(entry);
      return {
        data,
        meta: {
          fetchedAt,
          asOf: fetchedAt,
          cacheStatus: "LIVE",
          responseHash: entry.responseHash,
        },
      };
    } catch (error: unknown) {
      // A stale serve absorbs only transient upstream unavailability
      // (UPSTREAM_UNAVAILABLE: 5xx exhaustion or network failure).
      // RATE_LIMITED always propagates — exhaustion stops the whole
      // evaluation (§4.4) — and CONFIG always propagates: a revoked key or
      // access block is never masked behind stale serves. SCHEMA_DRIFT and
      // any budget abort from the usage port propagate as well.
      if (
        cached !== null &&
        error instanceof UpstreamError &&
        error.kind === "UPSTREAM_UNAVAILABLE"
      ) {
        await this.cache.put({ ...cached, cacheStatus: "STALE_CACHE" });
        return this.servedEntry<z.output<S>>(cached, "STALE_CACHE");
      }
      throw error;
    }
  }

  private isFresh(fetchedAt: string, ttlMs: number): boolean {
    const ageMs = Date.now() - Date.parse(fetchedAt);
    return Number.isFinite(ageMs) && ageMs < ttlMs;
  }

  /** Payloads were parsed at write time; serve them with their stored meta. */
  private servedEntry<T>(
    entry: CacheEntry,
    cacheStatus: CacheStatus,
  ): Cached<T> {
    return {
      data: entry.payload as T,
      meta: {
        fetchedAt: entry.fetchedAt,
        asOf: entry.asOf,
        cacheStatus,
        responseHash: entry.responseHash,
      },
    };
  }

  private async fetchWithRetry(
    url: string,
    endpoint: string,
  ): Promise<string> {
    for (let attempt = 1; ; attempt++) {
      try {
        return await this.attemptOnce(url, endpoint);
      } catch (error: unknown) {
        if (!(error instanceof UpstreamError)) throw error;
        if (!isTransient(error.httpStatus) || attempt >= MAX_ATTEMPTS) {
          throw error;
        }
        await sleep(backoffDelay(attempt, error.retryAfterMs));
      }
    }
  }

  private async attemptOnce(
    url: string,
    endpoint: string,
  ): Promise<string> {
    let response: FetchResponseLike;
    try {
      response = await this.limiter.run(() =>
        this.fetchImpl(url, {
          headers: {
            accept: "application/json",
            "x-cg-pro-api-key": this.apiKey,
          },
          cache: "no-store",
        }),
      );
    } catch (cause: unknown) {
      this.usage.count(PROVIDER, endpoint, false);
      throw new UpstreamError(0, "UPSTREAM_UNAVAILABLE", { cause });
    }
    const ok = response.status >= 200 && response.status < 300;
    this.usage.count(PROVIDER, endpoint, ok);
    const body = await response.text();
    if (ok) return body;
    const requestId = extractRequestId(response, body);
    if (response.status === 429) {
      const retryAfter = Number(response.headers.get("retry-after"));
      throw new UpstreamError(429, "RATE_LIMITED", {
        requestId,
        retryAfterMs:
          Number.isFinite(retryAfter) && retryAfter >= 0
            ? retryAfter * 1000
            : undefined,
      });
    }
    if (isTransient(response.status)) {
      throw new UpstreamError(response.status, "UPSTREAM_UNAVAILABLE", {
        requestId,
      });
    }
    // 400/401/403/1020 and every other non-transient status: a sanitized
    // configuration/access error (§4.4); never retried.
    throw new UpstreamError(response.status, "CONFIG", { requestId });
  }

  private parseOrDrift<S extends z.ZodType>(
    spec: EndpointSpec<S>,
    body: string,
  ): z.output<S> {
    let json: unknown;
    try {
      json = JSON.parse(body);
    } catch {
      throw new SchemaDriftError(spec.endpoint, "(json)");
    }
    const result = spec.schema.safeParse(json);
    if (!result.success) {
      const issue = result.error.issues[0];
      throw new SchemaDriftError(
        spec.endpoint,
        issue === undefined
          ? "(unknown)"
          : issue.path.map(String).join("."),
      );
    }
    return result.data;
  }
}
