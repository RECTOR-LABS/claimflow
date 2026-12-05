import { nowIso } from "@/lib/repositories/types";

// Jupiter quote-only contract (SPEC-BE §5, ADR-005): a plain-fetch GET
// /swap/v2/order for a $100 ExactIn notional against USDC, slippageBps 50,
// and no `taker` — quote-only response. The quote is never cached, and no
// transaction is ever built, signed, simulated, or submitted (PRD §8
// KEEP-OUT permanent). `outUsdValue` cross-checks the CoinGecko price:
// Q_i = outUsdValue / (inAmount / 10^d); quoteDifference = Q_i / P_i(t) − 1;
// |quoteDifference| > τ ⇒ CROSS_CHECK_FAILED. `otherAmountThreshold`,
// `priceImpact`, `feeBps`, `router`, and the route summary are evidence,
// not formula inputs (§5.6).

/** USDC mint — the quote's fixed output mint (SPEC-BE §5.3). */
export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

/** The check's fixed notional, in USD (SPEC-BE §5.2). */
export const QUOTE_NOTIONAL_USD = 100;

/** Swap API V2 order endpoint (verified 2026-12-04 against developers.jup.ag). */
export const JUPITER_ORDER_URL = "https://api.jup.ag/swap/v2/order";

/** Thrown when the $100 notional floors to ≤ 0 raw units — never rounded up. */
export class InsufficientQuoteAmountError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InsufficientQuoteAmountError";
  }
}

export type QuoteFailureStatus =
  | "NO_ROUTE"
  | "CROSS_CHECK_FAILED"
  | "INSUFFICIENT_QUOTE_AMOUNT";

export type QuoteResult =
  | {
      ok: true;
      outUsdValue: number;
      priceImpact: number;
      feeBps: number;
      routePlanSummary: string;
      quoteFetchedAt: string;
      tolerance: number;
      difference: number;
    }
  | {
      ok: false;
      status: QuoteFailureStatus;
      detail: string;
    };

export interface QuoteInput {
  inputMint: string;
  priceUsd: number;
  decimals: number;
  /** Qualified ticker spread as a fraction, or null when unavailable. */
  spreadFraction: number | null;
  apiKey?: string;
  fetchImpl?: typeof fetch;
}

/** Coerce a possibly-string number to a finite number; null when unusable. */
function asFiniteNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/** A validated object view; null when the value is not an object. */
function asRecord(value: unknown): Record<string, unknown> | null {
  return value != null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;
}

/**
 * Raw input amount for the $100 check: `floor((100 / P) × 10^d)`.
 * Throws {@link InsufficientQuoteAmountError} when the floored amount is
 * ≤ 0 — never rounded up, because rounding up changes the check size
 * (SPEC-BE §5.2).
 */
export function quoteInputAmount(
  priceUsd: number,
  decimals: number,
): number {
  const raw = (QUOTE_NOTIONAL_USD / priceUsd) * 10 ** decimals;
  const inputAmount = Math.floor(raw);
  if (!Number.isFinite(raw) || inputAmount <= 0) {
    throw new InsufficientQuoteAmountError(
      `$${QUOTE_NOTIONAL_USD} notional at price ${priceUsd} with ${decimals} decimals floors to ${inputAmount} raw units`,
    );
  }
  return inputAmount;
}

/**
 * τ = max(0.01, spreadFraction + 0.005 + |priceImpact| / 100), with
 * `spreadFraction` = qualified ticker's `bid_ask_spread_percentage / 100`
 * when available (SPEC-BE §5.5) and `priceImpact` in percentage points as
 * the V2 order response reports it.
 */
export function quoteTolerance(
  spreadFraction: number | null,
  priceImpact: number,
): number {
  return Math.max(0.01, (spreadFraction ?? 0) + 0.005 + Math.abs(priceImpact) / 100);
}

/** Route labels from the V2 `routePlan` — evidence only, never invented. */
function routePlanSummary(routePlan: unknown): string {
  if (!Array.isArray(routePlan)) return "";
  const labels: string[] = [];
  for (const step of routePlan) {
    const swapInfo = asRecord(asRecord(step)?.swapInfo);
    if (typeof swapInfo?.label === "string") {
      labels.push(swapInfo.label);
    }
  }
  return labels.join(" → ");
}

/**
 * Quote-only order: price the $100 check through Jupiter and cross-check
 * it against `priceUsd` (SPEC-BE §5). Non-ok HTTP or an unusable response
 * fails closed — absent/non-positive `outUsdValue` is CROSS_CHECK_FAILED,
 * never a derived price (§5.2). No transaction leaves this module.
 */
export async function fetchQuoteOrder(input: QuoteInput): Promise<QuoteResult> {
  let inputAmount: number;
  try {
    inputAmount = quoteInputAmount(input.priceUsd, input.decimals);
  } catch (error) {
    if (error instanceof InsufficientQuoteAmountError) {
      return { ok: false, status: "INSUFFICIENT_QUOTE_AMOUNT", detail: error.message };
    }
    throw error;
  }

  const params = new URLSearchParams({
    inputMint: input.inputMint,
    outputMint: USDC_MINT,
    amount: String(inputAmount),
    swapMode: "ExactIn",
    slippageBps: "50",
    // No `taker`: without it the response contains a quote and no
    // transaction — the quote-only contract (Jupiter V2 /order docs).
  });
  const headers: Record<string, string> = { accept: "application/json" };
  if (input.apiKey !== undefined && input.apiKey !== "") {
    headers["x-api-key"] = input.apiKey;
  }
  const doFetch = input.fetchImpl ?? globalThis.fetch;
  const response = await doFetch(`${JUPITER_ORDER_URL}?${params}`, {
    method: "GET",
    headers,
    cache: "no-store",
  });
  const text = await response.text();

  if (!response.ok) {
    return {
      ok: false,
      status: "NO_ROUTE",
      detail: `Jupiter order failed: HTTP ${response.status}: ${text.slice(0, 200)}`,
    };
  }

  let body: unknown;
  try {
    body = JSON.parse(text) as unknown;
  } catch {
    return {
      ok: false,
      status: "CROSS_CHECK_FAILED",
      detail: "Jupiter order response is not a parseable quote",
    };
  }
  const payload = asRecord(body) ?? {};

  const outUsdValue = asFiniteNumber(payload.outUsdValue);
  if (outUsdValue === null || outUsdValue <= 0) {
    return {
      ok: false,
      status: "CROSS_CHECK_FAILED",
      detail: "Jupiter quote has no positive outUsdValue — never derived from an incomplete quote",
    };
  }

  // Absent price impact contributes nothing to τ; the 0.01 floor keeps
  // the bound. Fee and route summary are recorded evidence only (§5.6).
  const priceImpact = asFiniteNumber(payload.priceImpact) ?? 0;
  const feeBps = asFiniteNumber(payload.feeBps) ?? 0;
  const summary = routePlanSummary(payload.routePlan);

  const quotedPrice = outUsdValue / (inputAmount / 10 ** input.decimals);
  const difference = quotedPrice / input.priceUsd - 1;
  const tolerance = quoteTolerance(input.spreadFraction, priceImpact);
  if (Math.abs(difference) > tolerance) {
    return {
      ok: false,
      status: "CROSS_CHECK_FAILED",
      detail: `Jupiter quote difference ${difference.toFixed(6)} exceeds tolerance ${tolerance.toFixed(6)}`,
    };
  }

  return {
    ok: true,
    outUsdValue,
    priceImpact,
    feeBps,
    routePlanSummary: summary,
    quoteFetchedAt: nowIso(),
    tolerance,
    difference,
  };
}
