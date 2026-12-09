import { describe, expect, it } from "vitest";

import { formatAge } from "@/lib/format";
import type { WatchlistRow } from "@/lib/status";
import {
  EMBED_PLAIN_HEADLINE,
  MEMBER_COUNT,
  checkedLine,
  embedPlainStatus,
  plainRowLabel,
  summarizeWatchlist,
  workspaceLead,
} from "@/lib/reader";

const row = (status: WatchlistRow["status"], extra: Partial<WatchlistRow> = {}): WatchlistRow => ({
  rwaId: "gold",
  slot: 1,
  status,
  ...extra,
});

describe("reader derivation", () => {
  it("summarizes the empty watchlist", () => {
    expect(summarizeWatchlist([])).toBe(
      "No RWA candidates are watched yet — the watchlist stays empty until the editor ratifies the set.",
    );
  });

  it("summarizes an all-monitoring watchlist", () => {
    expect(summarizeWatchlist([row("monitoring"), row("monitoring", { slot: 2 }), row("monitoring", { slot: 3 })])).toBe(
      "The cycle is running — all 3 RWA candidates are being checked right now.",
    );
  });

  it("summarizes an all-claim-detected watchlist", () => {
    expect(summarizeWatchlist([row("claim-detected"), row("claim-detected", { slot: 2 }), row("claim-detected", { slot: 3 })])).toBe(
      "A candidate claim is detected on all 3 RWA candidates — the selection rule names the one edition that publishes.",
    );
  });

  it("summarizes an all-blocked watchlist", () => {
    expect(
      summarizeWatchlist([
        row("blocked", { blockedReason: "LOW_LIQUIDITY" }),
        row("blocked", { slot: 2, blockedReason: "STALE" }),
        row("blocked", { slot: 3, blockedReason: "WIDE_SPREAD" }),
      ]),
    ).toBe("Nothing is publishable yet — all 3 RWA candidates are blocked, each for a named reason.");
  });

  it("summarizes an all-no-claim watchlist", () => {
    expect(summarizeWatchlist([row("no-claim"), row("no-claim", { slot: 2 }), row("no-claim", { slot: 3 })])).toBe(
      "No candidate met the evidence bar this cycle — all 3 evaluated, none claimed.",
    );
  });

  it("mixed states say the mix in the fixed order", () => {
    expect(
      summarizeWatchlist([
        row("claim-detected"),
        row("blocked", { slot: 2, blockedReason: "LOW_LIQUIDITY" }),
        row("monitoring", { slot: 3 }),
      ]),
    ).toBe("1 of 3 shows a candidate claim; 1 blocked, each for a named reason; 1 being checked right now");
  });

  it("mixed without detections leads with nothing is publishable", () => {
    expect(
      summarizeWatchlist([row("blocked", { blockedReason: "LOW_LIQUIDITY" }), row("no-claim", { slot: 2 }), row("no-claim", { slot: 3 })]),
    ).toBe("Nothing is publishable yet — 1 blocked, each for a named reason; 2 evaluated with no claim");
  });

  it("singular verb for a single detection", () => {
    expect(
      summarizeWatchlist([row("claim-detected"), row("no-claim", { slot: 2 }), row("no-claim", { slot: 3 })]),
    ).toBe("1 of 3 shows a candidate claim; 2 evaluated with no claim");
  });

  it("plural verb for multiple detections in a mix", () => {
    expect(
      summarizeWatchlist([row("claim-detected"), row("claim-detected", { slot: 2 }), row("monitoring", { slot: 3 })]),
    ).toBe("2 of 3 show a candidate claim; 1 being checked right now");
  });

  it("plain label covers every row status", () => {
    expect(plainRowLabel("monitoring")).toBe("Checking now");
    expect(plainRowLabel("no-claim")).toBe("No claim");
    expect(plainRowLabel("claim-detected")).toBe("Claim detected");
    expect(plainRowLabel("blocked")).toBe("Blocked");
  });

  it("checked line absent and present", () => {
    expect(checkedLine(undefined, "2026-12-05T12:03:00.000Z")).toBe("Awaiting the first check.");
    expect(checkedLine("2026-12-05T12:00:00.000Z", "2026-12-05T12:03:00.000Z")).toBe(
      `Checked ${formatAge("2026-12-05T12:00:00.000Z", "2026-12-05T12:03:00.000Z")}.`,
    );
    expect(checkedLine("2026-12-05T12:00:00.000Z", "2026-12-05T12:03:00.000Z")).toBe("Checked 3 min ago.");
  });

  it("workspace lead null and typed", () => {
    expect(workspaceLead(null)).toBe(
      "The evaluation is not reachable right now — the next scheduled cycle re-reads the stored evaluation.",
    );
    expect(workspaceLead("VERIFIED")).toBe("Passed every gate — a candidate claim is detected and eligible for publication.");
  });

  it("embed plain status pins the verified sentence", () => {
    expect(embedPlainStatus({ status: "VERIFIED", completedAt: "2026-12-08T14:32:00.000Z" })).toBe(
      "Verified — this claim passed every evidence gate on 2026-12-08.",
    );
    expect(EMBED_PLAIN_HEADLINE).toBe("ClaimFlow — evidence-checked divergence research");
    expect(MEMBER_COUNT).toBe(3);
  });

  it("embed plain status throws on a non-verified status", () => {
    expect(() => embedPlainStatus({ status: "NO_CLAIM", completedAt: "2026-12-08T14:32:00.000Z" })).toThrow();
    expect(() => embedPlainStatus({ status: "STALE", completedAt: "2026-12-08T14:32:00.000Z" })).toThrow();
  });
});
