import { describe, expect, it } from "vitest";
import { reconcileWatchlist } from "@/lib/pipeline/watchlist";
import { createRepos } from "@/lib/repositories/types";
import type { WatchlistMember } from "@/config/watchlist";

// Watchlist reconcile (SPEC-BE §3.5, final-review fix wave): the stored
// watchlist table mirrors the ratified config exactly — a config change
// re-slots a member with its stored state preserved, a member removed from
// config is pruned outright, an unconfigured row never survives, and a
// re-run is idempotent. Tested against the extracted helper directly over
// memory repos, so re-slot state preservation is observable without the
// cycle's status transitions overwriting it.

const ROSTER: WatchlistMember[] = [
  { slot: 1, rwaId: "gold" },
  { slot: 2, rwaId: "nvidia" },
  { slot: 3, rwaId: "direxion-daily-semi-bull-3x-etf" },
];

function repos() {
  return createRepos("memory");
}

describe("reconcileWatchlist", () => {
  it("re-slots a member whose config slot changed, preserving its exact state", async () => {
    const r = repos();
    await r.watchlist.upsert({
      rwaId: "nvidia",
      slot: 3,
      status: "claim-detected",
      candidateZ: 3.4,
      lastCycleAt: "2026-12-08T21:05:44.357Z",
    });

    await reconcileWatchlist(r, ROSTER);

    const rows = await r.watchlist.all();
    expect(rows.map((row) => [row.rwaId, row.slot])).toEqual([
      ["gold", 1],
      ["nvidia", 2],
      ["direxion-daily-semi-bull-3x-etf", 3],
    ]);
    const nvidia = rows.find((row) => row.rwaId === "nvidia")!;
    // The re-slot carries the row whole: status, reason pairing, and the
    // cycle bookkeeping are exactly what the previous cycle left behind.
    expect(nvidia.status).toBe("claim-detected");
    expect(nvidia.candidateZ).toBe(3.4);
    expect(nvidia.lastCycleAt).toBe("2026-12-08T21:05:44.357Z");
  });

  it("materializes missing configured rows fresh and prunes unconfigured ones", async () => {
    const r = repos();
    // The production orphan shape: a stale id (removed from config) and a
    // duplicate-slot squatter, with only part of the roster present.
    await r.watchlist.upsert({ rwaId: "microsoft", slot: 2, status: "blocked", blockedReason: "STALE" });
    await r.watchlist.upsert({ rwaId: "direxion-daily-semi-bull-3x-etf", slot: 3, status: "monitoring" });

    await reconcileWatchlist(r, ROSTER);

    const rows = await r.watchlist.all();
    expect(rows.map((row) => row.rwaId)).toEqual([
      "gold",
      "nvidia",
      "direxion-daily-semi-bull-3x-etf",
    ]);
    expect(rows.map((row) => row.slot)).toEqual([1, 2, 3]);
    // New rows materialize in the scheduler's in-flight state.
    expect(rows.find((row) => row.rwaId === "gold")!.status).toBe("monitoring");
  });

  it("leaves configured rows untouched when config matches storage", async () => {
    const r = repos();
    await r.watchlist.upsert({ rwaId: "gold", slot: 1, status: "blocked", blockedReason: "NO_ROUTE" });
    await r.watchlist.upsert({ rwaId: "nvidia", slot: 2, status: "no-claim" });
    await r.watchlist.upsert({ rwaId: "direxion-daily-semi-bull-3x-etf", slot: 3, status: "monitoring" });
    const snapshot = await r.watchlist.all();

    await reconcileWatchlist(r, ROSTER);

    expect(await r.watchlist.all()).toEqual(snapshot);
  });

  it("never prunes a configured row, even a blocked one", async () => {
    const r = repos();
    await r.watchlist.upsert({
      rwaId: "nvidia",
      slot: 2,
      status: "blocked",
      blockedReason: "CYCLE_BUDGET_REACHED",
    });

    await reconcileWatchlist(r, ROSTER);

    const rows = await r.watchlist.all();
    expect(rows.map((row) => row.rwaId)).toEqual(ROSTER.map((member) => member.rwaId));
    expect(rows.find((row) => row.rwaId === "nvidia")!.status).toBe("blocked");
  });

  it("is idempotent on a re-run", async () => {
    const r = repos();
    await r.watchlist.upsert({ rwaId: "nvidia", slot: 3, status: "claim-detected", candidateZ: 2.2 });

    await reconcileWatchlist(r, ROSTER);
    const first = await r.watchlist.all();
    await reconcileWatchlist(r, ROSTER);
    expect(await r.watchlist.all()).toEqual(first);
  });
});
