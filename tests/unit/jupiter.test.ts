import { describe, expect, it, vi } from "vitest";
import {
  InsufficientQuoteAmountError,
  QUOTE_NOTIONAL_USD,
  USDC_MINT,
  fetchQuoteOrder,
  quoteInputAmount,
  quoteTolerance,
} from "@/lib/jupiter";

// Jupiter quote-only contract (SPEC-BE §5, ADR-005): a $100 notional
// ExactIn order against USDC with slippageBps 50 and no taker is priced
// and cross-checked against the CoinGecko price; nothing is ever built,
// signed, simulated, or submitted. All responses are hand-built objects
// standing in for the HTTP layer — no live service is called.

const RWA_MINT = "RwaMint111111111111111111111111111111111111";

type FetchCall = {
  url: string;
  method: string | undefined;
  headers: Record<string, string>;
  cache: string | undefined;
};

/** The module sends a plain header record; normalize once at the boundary. */
function captureInit(init: RequestInit | undefined, url: string): FetchCall {
  const headers: Record<string, string> = {};
  const sent = init?.headers;
  if (sent != null && typeof sent === "object") {
    for (const [key, value] of Object.entries(sent)) {
      if (typeof value === "string") headers[key] = value;
    }
  }
  return { url, method: init?.method, headers, cache: init?.cache };
}

/** JSON body stand-in for the HTTP response the plain fetch returns. */
function makeFetch(
  body: unknown,
  status = 200,
): { fetch: typeof fetch; calls: FetchCall[] } {
  const calls: FetchCall[] = [];
  const impl = vi.fn(async (url: string | URL, init?: RequestInit) => {
    calls.push(captureInit(init, String(url)));
    const text = JSON.stringify(body);
    return {
      ok: status >= 200 && status < 300,
      status,
      text: async () => text,
    } as unknown as Response;
  });
  return { fetch: impl as unknown as typeof fetch, calls };
}

function makeRawFetch(
  text: string,
  status = 200,
): { fetch: typeof fetch; calls: FetchCall[] } {
  const calls: FetchCall[] = [];
  const impl = vi.fn(async (url: string | URL, init?: RequestInit) => {
    calls.push(captureInit(init, String(url)));
    return {
      ok: status >= 200 && status < 300,
      status,
      text: async () => text,
    } as unknown as Response;
  });
  return { fetch: impl as unknown as typeof fetch, calls };
}

function routeStep(
  label: string,
  ammKey: string,
): Record<string, unknown> {
  return {
    swapInfo: {
      ammKey,
      label,
      inputMint: RWA_MINT,
      outputMint: USDC_MINT,
      inAmount: "66",
      outAmount: "99000000",
    },
    percent: 100,
    bps: 10000,
  };
}

/** A Jupiter Swap API V2 `/order` 200 payload (verified 2026-12-04). */
function orderPayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    mode: "manual",
    inputMint: RWA_MINT,
    outputMint: USDC_MINT,
    inAmount: "66",
    outAmount: "99000000",
    inUsdValue: 100,
    outUsdValue: 99.5,
    priceImpact: 0.3,
    otherAmountThreshold: "98000000",
    swapMode: "ExactIn",
    slippageBps: 50,
    feeBps: 5,
    router: "metis",
    transaction: null,
    routePlan: [routeStep("Orca", "amm-key-one")],
    ...overrides,
  };
}

function fetchQuote(
  fetchImpl: typeof fetch,
  overrides: Partial<Parameters<typeof fetchQuoteOrder>[0]> = {},
) {
  return fetchQuoteOrder({
    inputMint: RWA_MINT,
    priceUsd: 150,
    decimals: 2,
    spreadFraction: null,
    fetchImpl,
    ...overrides,
  });
}

describe("quoteInputAmount", () => {
  it("input amount is floor of 100 over price scaled by decimals", () => {
    expect(QUOTE_NOTIONAL_USD).toBe(100);
    expect(quoteInputAmount(150, 2)).toBe(66); // 100/150×100 = 66.66
    expect(quoteInputAmount(0.5, 6)).toBe(200_000_000);
  });

  it("zero or negative input amount is INSUFFICIENT_QUOTE_AMOUNT", () => {
    // 100/1.5e13 × 10² ≈ 6.7e-10 → floor 0. Never rounded up.
    expect(() => quoteInputAmount(1.5e13, 2)).toThrow(
      InsufficientQuoteAmountError,
    );
    expect(() => quoteInputAmount(0, 6)).toThrow(InsufficientQuoteAmountError);
  });
});

describe("quoteTolerance", () => {
  it("tolerance is spread plus half a percent plus price impact floored at one percent", () => {
    expect(quoteTolerance(0.004, 0.3)).toBe(0.012); // 0.004 + 0.005 + 0.003
    expect(quoteTolerance(null, 0)).toBe(0.01);
    expect(quoteTolerance(0.004, -0.3)).toBe(0.012); // |price impact|
    expect(quoteTolerance(0.002, 0)).toBe(0.01); // 0.007 floored at 0.01
  });
});

describe("fetchQuoteOrder", () => {
  it("request carries ExactIn slippageBps 50 USDC output and no taker", async () => {
    const mock = makeFetch(orderPayload());
    await fetchQuote(mock.fetch);

    expect(USDC_MINT).toBe("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v");
    expect(mock.calls).toHaveLength(1);
    const call = mock.calls[0];
    const parsed = new URL(call.url);
    expect(`${parsed.origin}${parsed.pathname}`).toBe(
      "https://api.jup.ag/swap/v2/order",
    );
    const q = parsed.searchParams;
    expect(q.get("inputMint")).toBe(RWA_MINT);
    expect(q.get("outputMint")).toBe(USDC_MINT);
    expect(q.get("amount")).toBe("66"); // floor(100/150 × 10²)
    expect(q.get("swapMode")).toBe("ExactIn");
    expect(q.get("slippageBps")).toBe("50");
    expect(q.get("taker")).toBeNull(); // quote-only: no taker, ever
    expect(call.method).toBe("GET");
    expect(call.cache).toBe("no-store"); // the quote is never cached
    expect(call.headers["x-api-key"]).toBeUndefined();
  });

  it("x-api-key header travels only when an api key is given", async () => {
    const keyed = makeFetch(orderPayload());
    await fetchQuote(keyed.fetch, { apiKey: "jup-probe-key" });
    expect(keyed.calls[0].headers["x-api-key"]).toBe("jup-probe-key");

    const unkeyed = makeFetch(orderPayload());
    await fetchQuote(unkeyed.fetch);
    expect(unkeyed.calls[0].headers["x-api-key"]).toBeUndefined();
  });

  it("quote within tolerance returns the quote evidence", async () => {
    const mock = makeFetch(
      orderPayload({
        routePlan: [
          routeStep("Orca", "amm-key-one"),
          routeStep("Raydium CLMM", "amm-key-two"),
        ],
      }),
    );
    const result = await fetchQuote(mock.fetch);

    if (!result.ok) throw new Error(`expected ok quote, got ${result.status}`);
    expect(result.outUsdValue).toBe(99.5);
    expect(result.priceImpact).toBe(0.3);
    expect(result.feeBps).toBe(5);
    expect(result.routePlanSummary).toBe("Orca → Raydium CLMM");
    expect(result.tolerance).toBe(0.01);
    expect(result.difference).toBeCloseTo(0.0050505, 6); // 99.5/0.66/150 − 1
    expect(Number.isNaN(Date.parse(result.quoteFetchedAt))).toBe(false);
  });

  it("quote beyond tolerance is CROSS_CHECK_FAILED with actual difference", async () => {
    const mock = makeFetch(orderPayload({ outUsdValue: 95 }));
    const result = await fetchQuote(mock.fetch);

    if (result.ok) throw new Error("expected CROSS_CHECK_FAILED");
    expect(result.status).toBe("CROSS_CHECK_FAILED");
    expect(result.detail).toContain("tolerance");
    expect(result.detail).toMatch(/0\.0404/); // 95/0.66/150 − 1 ≈ −0.0404
  });

  it("missing or non-positive outUsdValue is CROSS_CHECK_FAILED", async () => {
    const noOutValue = orderPayload();
    delete noOutValue.outUsdValue;
    const absent = makeFetch(noOutValue);
    const absentResult = await fetchQuote(absent.fetch);
    if (absentResult.ok) throw new Error("expected CROSS_CHECK_FAILED");
    expect(absentResult.status).toBe("CROSS_CHECK_FAILED");

    const zero = makeFetch(orderPayload({ outUsdValue: 0 }));
    const zeroResult = await fetchQuote(zero.fetch);
    if (zeroResult.ok) throw new Error("expected CROSS_CHECK_FAILED");
    expect(zeroResult.status).toBe("CROSS_CHECK_FAILED");
  });

  it("non-ok response is NO_ROUTE", async () => {
    const mock = makeFetch({ error: "No routes found" }, 400);
    const result = await fetchQuote(mock.fetch);

    if (result.ok) throw new Error("expected NO_ROUTE");
    expect(result.status).toBe("NO_ROUTE");
    expect(result.detail).toContain("400");
    expect(result.detail).toContain("No routes found");
  });

  it("unparseable 200 response is CROSS_CHECK_FAILED", async () => {
    const mock = makeRawFetch("<html>gateway noise</html>", 200);
    const result = await fetchQuote(mock.fetch);

    if (result.ok) throw new Error("expected CROSS_CHECK_FAILED");
    expect(result.status).toBe("CROSS_CHECK_FAILED");
  });

  it("insufficient input amount short-circuits without calling Jupiter", async () => {
    const mock = makeFetch(orderPayload());
    const result = await fetchQuote(mock.fetch, { priceUsd: 1.5e13 });

    if (result.ok) throw new Error("expected INSUFFICIENT_QUOTE_AMOUNT");
    expect(result.status).toBe("INSUFFICIENT_QUOTE_AMOUNT");
    expect(mock.calls).toHaveLength(0);
  });
});
