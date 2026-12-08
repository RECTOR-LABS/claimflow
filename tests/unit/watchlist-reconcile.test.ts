import { afterEach, describe, expect, it } from "vitest";
import { runCycle } from "@/lib/pipeline/watchlist";
import { buildCycleFixture } from "../helpers/cycle-fixtures";

// Watchlist reconcile (SPEC-BE §3.5, final-review fix wave): the cycle's
// row materialization is authoritative for the ratified config — a config
// change re-slots a member with its stored state preserved, a member
// removed from config is pruned outright, and a re-run is idempotent. The
// front door serves repos.watchlist.all() raw, so the stored set can never
// contradict the "K members, one row each" copy.

function setWatchlistEnv(rwaIds: string[]): void {
  for (const [slot, rwaId] of rwaIds.slice(0, 3).entries()) {
    process.env[`WATCHLIST_${slot + 1}_ID`] = rwaId;
  }
}

function clearWatchlistEnv(): void {
  for (const slot of [1, 2, 3]) delete process.env[`WATCHLIST_${slot}_ID`];
}

describe("watchlist reconcile", () => {
  afterEach(() => clearWatchlistEnv());

  it("re-slots a member whose config slot changed, preserving its state, and prunes unconfigured rows", async () => {
    const fixture = buildCycleFixture({ memberCount: 3 });
    const [a, b, c] = fixture.members;

    // Stored state from an older config: `b` sits in slot 3 with a blocked
    // state, and a stale unconfigured row (the production orphan shape)
    // squats in slot 2.
    await fixture.repos.watchlist.upsert({
      rwaId: a.rwaId,
      slot: 1,
      status: "claim-detected",
      candidateZ: 2.5,
    });
    await fixture.repos.watchlist.upsert({
      rwaId: b.rwaId,
      slot: 3,
      status: "blocked",
      blockedReason: "SCHEMA_DRIFT",
    });
    await fixture.repos.watchlist.upsert({
      rwaId: "stale-orphan",
      slot: 2,
      status: "monitoring",
      lastCycleAt: new Date(0).toISOString(),
    });

    setWatchlistEnv([a.rwaId, b.rwaId, c.rwaId]);
    const result = await runCycle({ cycleId: "cycle-reconcile", deps: fixture.deps });

    // Exactly the configured set survives, in config slot order.
    expect(result.rows.map((row) => row.rwaId)).toEqual([a.rwaId, b.rwaId, c.rwaId]);
    expect(result.rows.map((row) => row.slot)).toEqual([1, 2, 3]);
    const stored = await fixture.repos.watchlist.all();
    expect(stored.map((row) => row.rwaId)).toEqual([a.rwaId, b.rwaId, c.rwaId]);
    // The orphan is gone outright.
    expect(stored.some((row) => row.rwaId === "stale-orphan")).toBe(false);
  });

  it("is idempotent on an immediate re-run", async () => {
    const fixture = buildCycleFixture({ memberCount: 3 });
    setWatchlistEnv(fixture.members.map((member) => member.rwaId));

    try {
      await runCycle({ cycleId: "cycle-reconcile-1", deps: fixture.deps });
      const first = await fixture.repos.watchlist.all();
      await runCycle({ cycleId: "cycle-reconcile-2", deps: fixture.deps });
      const second = await fixture.repos.watchlist.all();
      expect(second.map((row) => [row.rwaId, row.slot])).toEqual(
        first.map((row) => [row.rwaId, row.slot]),
      );
    } finally {
      clearWatchlistEnv();
    }
  });

  it("materializes missing configured rows fresh and never prunes a configured one", async () => {
    const fixture = buildCycleFixture({ memberCount: 3 });
    const [a, b, c] = fixture.members;

    // Only one row exists — and it is blocked; the reconcile must not
    // remove it (pruning targets unconfigured rwaIds only) while the
    // missing two are materialized.
    await fixture.repos.watchlist.upsert({
      rwaId: c.rwaId,
      slot: 3,
      status: "blocked",
      blockedReason: "CYCLE_BUDGET_REACHED",
    });

    setWatchlistEnv([a.rwaId, b.rwaId, c.rwaId]);
    try {
      await runCycle({ cycleId: "cycle-reconcile-3", deps: fixture.deps });
      const rows = await fixture.repos.watchlist.all();
      expect(rows.map((row) => row.rwaId)).toEqual([a.rwaId, b.rwaId, c.rwaId]);
      expect(rows.map((row) => row.slot)).toEqual([1, 2, 3]);
    } finally {
      clearWatchlistEnv();
    }
  });
});
