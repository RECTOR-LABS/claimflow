// Cache policy for CoinGecko provider responses (SPEC-BE §4.3): the pinned
// per-endpoint TTLs and the metadata every cached response carries
// (fetchedAt, asOf, cacheStatus, response hash). Within-window serves are
// CACHED; beyond-window entries served after a failed refetch are
// STALE_CACHE — inspectable, but they can never create a new live claim.

/**
 * Pinned TTLs in milliseconds, one per endpoint family (§4.3). The
 * /coins/markets window is pinned at 75 s inside the 60–90 s band.
 */
export const CACHE_TTL_MS = {
  rwasList: 24 * 60 * 60 * 1000,
  cohortDetail: 6 * 60 * 60 * 1000,
  coinsMarkets: 75 * 1000,
  marketChart: 15 * 60 * 1000,
  tickers: 60 * 1000,
  onchainPoolInfo: 5 * 60 * 1000,
  onchainTrades: 60 * 1000,
  key: 15 * 60 * 1000,
} as const;

export type CacheTtlKey = keyof typeof CACHE_TTL_MS;

export type CacheStatus = "LIVE" | "CACHED" | "STALE_CACHE";

export interface CacheMeta {
  /** When this response was received from the provider. */
  fetchedAt: string;
  /**
   * Data vintage (§7.2): the oldest load-bearing fetchedAt feeding the
   * value. Single-response endpoints carry asOf === fetchedAt; the
   * evaluation layer takes the cross-endpoint minimum itself.
   */
  asOf: string;
  cacheStatus: CacheStatus;
  /** SHA-256 hex digest of the raw response body as received. */
  responseHash: string;
}

export interface Cached<T> {
  data: T;
  meta: CacheMeta;
}
