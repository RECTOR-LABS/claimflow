import { expect, it } from "vitest";
import {
  STATUS_VALUES,
  publicationBehavior,
  statusMessage,
  watchlistRowStatus,
  type Status,
} from "@/lib/status";

// The closed status taxonomy (SPEC-BE §9.2) — the BE↔FE contract. The value
// list is exact and ordered; adding or removing a value is a contract change.

const CLOSED_TAXONOMY = [
  "VERIFIED",
  "SOLANA_TARGET_REQUIRED",
  "INSUFFICIENT_DATA",
  "INSUFFICIENT_QUOTE_AMOUNT",
  "STALE",
  "STALE_CACHE",
  "LOW_LIQUIDITY",
  "WIDE_SPREAD",
  "STRUCTURAL_BREAK",
  "CORPORATE_ACTION_PENDING",
  "UNIT_UNVERIFIED",
  "NO_ROUTE",
  "CROSS_CHECK_FAILED",
  "RATE_LIMITED",
  "UPSTREAM_UNAVAILABLE",
  "SCHEMA_DRIFT",
  "COINGECKO_REQUIRED",
  "NO_CLAIM",
] as const satisfies readonly Status[];

it("status values are exactly the closed taxonomy", () => {
  expect(STATUS_VALUES).toEqual(CLOSED_TAXONOMY);
  expect(STATUS_VALUES).toHaveLength(18);
});

it("watchlist row mapping", () => {
  expect(watchlistRowStatus("VERIFIED")).toBe("claim-detected");
  expect(watchlistRowStatus("NO_CLAIM")).toBe("no-claim");
  expect(watchlistRowStatus("SOLANA_TARGET_REQUIRED")).toBe("blocked");
  expect(watchlistRowStatus("COINGECKO_REQUIRED")).toBe("blocked");
  // VERIFIED is the only claim-detected value and NO_CLAIM the only
  // no-claim value; every other status blocks its row (SPEC-BE §3.5).
  for (const status of STATUS_VALUES) {
    const row = watchlistRowStatus(status);
    expect(["monitoring", "no-claim", "claim-detected", "blocked"]).toContain(
      row,
    );
    if (status !== "VERIFIED") expect(row).not.toBe("claim-detected");
    if (status !== "NO_CLAIM") expect(row).not.toBe("no-claim");
  }
});

it("every status has a non-empty message", () => {
  for (const status of STATUS_VALUES) {
    const message = statusMessage(status);
    expect(message).toBeDefined();
    expect(message.length).toBeGreaterThan(0);
    expect(message.trim()).toBe(message);
  }
  // STALE states that persistence pauses and re-entry requires a new
  // cohortHash (SPEC-BE §9.2).
  expect(statusMessage("STALE")).toMatch(/persist.*paus/i);
  expect(statusMessage("STALE")).toContain("cohortHash");
});

it("publication behavior follows the §9.2 split", () => {
  expect(publicationBehavior("VERIFIED")).toBe("publish");
  for (const stop of [
    "COINGECKO_REQUIRED",
    "SCHEMA_DRIFT",
    "RATE_LIMITED",
    "UPSTREAM_UNAVAILABLE",
  ] as const) {
    expect(publicationBehavior(stop)).toBe("stop-all");
  }
  for (const status of STATUS_VALUES) {
    if (status === "VERIFIED") continue;
    if (
      ["COINGECKO_REQUIRED", "SCHEMA_DRIFT", "RATE_LIMITED", "UPSTREAM_UNAVAILABLE"].includes(
        status,
      )
    ) {
      continue;
    }
    expect(publicationBehavior(status)).toBe("suppress");
  }
});
