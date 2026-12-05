import { afterEach, describe, expect, it, vi } from "vitest";
import { createRepos, type Repos } from "@/lib/repositories/types";
import {
  CoinGeckoClient,
  RateLimiter,
  SchemaDriftError,
  UpstreamError,
  type FetchLike,
  type FetchResponseLike,
  type UsagePort,
} from "@/lib/cg/client";

// CoinGeckoClient unit tests (plan Task 8): injected fetch, memory cache
// repositories, recording usage port. No live service is ever called
// (Global Constraints): every response is a hand-built object standing in
// for the HTTP layer.

const MARKET_ROW = {
  id: "rwa-one",
  symbol: "one",
  name: "RWA One",
  current_price: 1.5,
  total_volume: 100,
  last_updated: "2026-12-05T00:00:00Z",
};

function marketsPayload(): unknown {
  return [MARKET_ROW];
}

/** Minimal HTTP response stand-in; matches the client's FetchLike surface. */
function cgResponse(
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
): FetchResponseLike {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => text,
    headers: {
      get: (name: string) => headers[name.toLowerCase()] ?? null,
    },
  };
}

function recordingUsage(): UsagePort & {
  calls: { provider: string; endpoint: string; ok: boolean }[];
} {
  const calls: { provider: string; endpoint: string; ok: boolean }[] = [];
  return {
    calls,
    count(provider, endpoint, ok): void {
      calls.push({ provider, endpoint, ok });
    },
  };
}

function makeClient(fetchImpl?: FetchLike) {
  const repos: Repos = createRepos("memory");
  const limiter = new RateLimiter();
  const usage = recordingUsage();
  const client = new CoinGeckoClient({
    apiKey: "test-key",
    limiter,
    cache: repos.cache,
    usage,
    fetchImpl,
  });
  return { client, limiter, usage };
}

function fakeTimers(): void {
  vi.useFakeTimers({
    // Date is faked too: cache TTL checks read Date.now and the backoff
    // sleeps must move on the same virtual clock.
    toFake: ["setTimeout", "clearTimeout", "Date"],
  });
}

afterEach(() => {
  vi.useRealTimers();
});

describe("cache semantics", () => {
  it("second call within ttl is CACHED with no network call", async () => {
    const fetchMock = vi.fn(async () => cgResponse(200, marketsPayload()));
    const { client } = makeClient(fetchMock);

    const first = await client.markets(["rwa-one"]);
    expect(first.meta.cacheStatus).toBe("LIVE");
    expect(first.meta.fetchedAt).toBe(first.meta.asOf);
    expect(first.meta.responseHash).toMatch(/^[0-9a-f]{64}$/);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const second = await client.markets(["rwa-one"]);
    expect(second.meta.cacheStatus).toBe("CACHED");
    expect(second.data).toEqual(first.data);
    expect(second.meta.responseHash).toBe(first.meta.responseHash);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("distinct request parameters cache under distinct keys", async () => {
    const fetchMock = vi.fn(async () => cgResponse(200, marketsPayload()));
    const { client } = makeClient(fetchMock);

    await client.markets(["rwa-one"]);
    const other = await client.markets(["rwa-two"]);
    expect(other.meta.cacheStatus).toBe("LIVE");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("fetch failure with stale cache returns STALE_CACHE", async () => {
    fakeTimers();
    let failing = false;
    const fetchMock = vi.fn(async () => {
      if (failing) throw new TypeError("network down");
      return cgResponse(200, marketsPayload());
    });
    const { client } = makeClient(fetchMock);

    const first = await client.markets(["rwa-one"]);
    expect(first.meta.cacheStatus).toBe("LIVE");

    // Beyond the pinned 75 s /coins/markets TTL the client refetches; the
    // refetch fails (transient network rejection) and the cached entry
    // is served as inspectable STALE_CACHE.
    await vi.advanceTimersByTimeAsync(76_000);
    failing = true;
    const second = await client.markets(["rwa-one"]);
    expect(second.meta.cacheStatus).toBe("STALE_CACHE");
    expect(second.data).toEqual(first.data);
    expect(second.meta.fetchedAt).toBe(first.meta.fetchedAt);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("RATE_LIMITED exhaustion is never masked by a stale cache", async () => {
    fakeTimers();
    let failing = false;
    const fetchMock = vi.fn(async () => {
      if (failing) {
        return cgResponse(429, { status: { error_code: 429 } }, {
          "retry-after": "1",
        });
      }
      return cgResponse(200, marketsPayload());
    });
    const { client } = makeClient(fetchMock);

    const first = await client.markets(["rwa-one"]);
    expect(first.meta.cacheStatus).toBe("LIVE");

    // Exhaustion stops the whole evaluation (§4.4): even with a cached
    // entry available, 429 exhaustion propagates instead of serving stale.
    await vi.advanceTimersByTimeAsync(76_000);
    failing = true;
    const outcomePromise = client
      .markets(["rwa-one"])
      .then(() => null)
      .catch((error) => error);
    await vi.runAllTimersAsync();
    const outcome = await outcomePromise;

    expect(outcome).toBeInstanceOf(UpstreamError);
    expect(outcome.kind).toBe("RATE_LIMITED");
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("CONFIG access errors are never masked by a stale cache", async () => {
    fakeTimers();
    let failing = false;
    const fetchMock = vi.fn(async () => {
      if (failing) return cgResponse(401, { status: { error_code: 401 } });
      return cgResponse(200, marketsPayload());
    });
    const { client } = makeClient(fetchMock);

    await client.markets(["rwa-one"]);

    await vi.advanceTimersByTimeAsync(76_000);
    failing = true;
    const outcome = await client
      .markets(["rwa-one"])
      .then(() => null)
      .catch((error) => error);

    expect(outcome).toBeInstanceOf(UpstreamError);
    expect(outcome.kind).toBe("CONFIG");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("retry policy", () => {
  it("429 retries with backoff up to three attempts then throws RATE_LIMITED", async () => {
    fakeTimers();
    const fetchMock = vi.fn(async () =>
      cgResponse(429, { status: { error_code: 429 } }, { "retry-after": "1" }),
    );
    const { client, usage } = makeClient(fetchMock);

    const outcomePromise = client
      .markets(["rwa-one"])
      .then(() => null)
      .catch((error) => error);
    // The backoff sleeps run on the fake clock; advance them to exhaustion.
    await vi.runAllTimersAsync();
    const outcome = await outcomePromise;

    expect(outcome).toBeInstanceOf(UpstreamError);
    expect(outcome.kind).toBe("RATE_LIMITED");
    expect(outcome.httpStatus).toBe(429);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    // Errors count toward the budget: every attempt is recorded.
    expect(usage.calls).toHaveLength(3);
    expect(usage.calls.every((call) => !call.ok)).toBe(true);
  });

  it("5xx exhausts retry budget then throws UPSTREAM_UNAVAILABLE", async () => {
    fakeTimers();
    const fetchMock = vi.fn(async () => cgResponse(500, "upstream boom"));
    const { client } = makeClient(fetchMock);

    const outcomePromise = client
      .markets(["rwa-one"])
      .then(() => null)
      .catch((error) => error);
    await vi.runAllTimersAsync();
    const outcome = await outcomePromise;

    expect(outcome).toBeInstanceOf(UpstreamError);
    expect(outcome.kind).toBe("UPSTREAM_UNAVAILABLE");
    expect(outcome.httpStatus).toBe(500);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("400 401 403 and 1020 are never retried", async () => {
    for (const status of [400, 401, 403, 1020]) {
      const fetchMock = vi.fn(async () =>
        cgResponse(status, {
          status: { error_code: status, error_message: "SECRET_BODY_MARKER" },
        }),
      );
      const { client } = makeClient(fetchMock);

      const outcome = await client
        .markets(["rwa-one"])
        .then(() => null)
        .catch((error) => error);

      expect(outcome).toBeInstanceOf(UpstreamError);
      expect(outcome.kind).toBe("CONFIG");
      expect(outcome.httpStatus).toBe(status);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      // Upstream error bodies are never surfaced verbatim (SPEC-BE §14).
      expect(String(outcome)).not.toContain("SECRET_BODY_MARKER");
    }
  });
});

describe("budget hooks", () => {
  it("errors count toward the budget", async () => {
    fakeTimers();
    const fetchMock = vi.fn(async () => cgResponse(503, "unavailable"));
    const { client, usage } = makeClient(fetchMock);

    const outcomePromise = client
      .markets(["rwa-one"])
      .then(() => null)
      .catch((error) => error);
    await vi.runAllTimersAsync();
    await outcomePromise;

    expect(usage.calls).toHaveLength(3);
    expect(usage.calls.every((call) => call.provider === "coingecko")).toBe(
      true,
    );
    expect(usage.calls.every((call) => call.endpoint === "/coins/markets")).toBe(
      true,
    );
    expect(usage.calls.every((call) => !call.ok)).toBe(true);
  });

  it("a successful call records exactly one ok usage event", async () => {
    const fetchMock = vi.fn(async () => cgResponse(200, marketsPayload()));
    const { client, usage } = makeClient(fetchMock);

    await client.markets(["rwa-one"]);
    expect(usage.calls).toEqual([
      { provider: "coingecko", endpoint: "/coins/markets", ok: true },
    ]);
  });

  it("cached serves do not count toward the budget", async () => {
    const fetchMock = vi.fn(async () => cgResponse(200, marketsPayload()));
    const { client, usage } = makeClient(fetchMock);

    await client.markets(["rwa-one"]);
    await client.markets(["rwa-one"]);
    expect(usage.calls).toHaveLength(1);
  });
});

describe("schema enforcement", () => {
  it("missing load-bearing field throws SchemaDriftError with endpoint and field", async () => {
    const missingPrice = {
      id: MARKET_ROW.id,
      symbol: MARKET_ROW.symbol,
      name: MARKET_ROW.name,
      total_volume: MARKET_ROW.total_volume,
      last_updated: MARKET_ROW.last_updated,
    };
    const fetchMock = vi.fn(async () => cgResponse(200, [missingPrice]));
    const { client } = makeClient(fetchMock);

    const outcome = await client
      .markets(["rwa-one"])
      .then(() => null)
      .catch((error) => error);

    expect(outcome).toBeInstanceOf(SchemaDriftError);
    expect(outcome.endpoint).toContain("/coins/markets");
    expect(outcome.field).toContain("current_price");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("concurrency", () => {
  it("concurrency never exceeds four", async () => {
    fakeTimers();
    let maxObserved = 0;
    const fetchMock = vi.fn(async () => {
      maxObserved = Math.max(maxObserved, limiter.inFlight);
      const { promise, resolve } = Promise.withResolvers<void>();
      setTimeout(resolve, 5);
      await promise;
      return cgResponse(200, marketsPayload());
    });
    const { client, limiter } = makeClient(fetchMock);

    // Ten parallel evaluations against distinct cache keys; fake timers
    // advance the fetch delays and the semaphore hand-offs together.
    const pending = Promise.all(
      Array.from({ length: 10 }, (_, i) => client.markets([`rwa-${i}`])),
    );
    await vi.runAllTimersAsync();
    await pending;

    expect(maxObserved).toBe(4);
    expect(limiter.inFlight).toBe(0);
    expect(fetchMock).toHaveBeenCalledTimes(10);
  });
});
