import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as schema from "@/lib/db/schema";
import { withLease as withDbLease } from "@/lib/repositories/drizzle";
import { withLease } from "@/lib/repositories/memory";
import {
  createRepos,
  LEASE_MAX_WAIT_MS,
  SingleFlightBusyError,
  type ClaimInsert,
  type NeonDB,
  type PersistenceSnapshot,
  type WatchlistEntry,
} from "@/lib/repositories/types";

// Contract tests for the repository layer (Plan Task 7). One suite runs
// against `createRepos("memory")`: the memory repositories implement the
// identical contract the drizzle repositories serve against Neon, so the
// whole layer is exercised offline. Lease timing runs on vitest's virtual
// clock — the implementations schedule their wait/renewal timers through
// setTimeout/setInterval, so `advanceTimersByTimeAsync` drives every path
// deterministically; no test ever waits on the 60 s default max wait.

/**
 * The lease critical sections' workload. Always awaited under vitest's fake
 * timers (the lease suites install them), so it costs no real time.
 */
function sleep(ms: number): Promise<void> {
  const { promise, resolve } = Promise.withResolvers<void>();
  setTimeout(resolve, ms);
  return promise;
}

const T0 = 1_000_000_000_000;

function claimFixture(): ClaimInsert {
  return {
    claimId: `cf-${randomUUID()}`,
    canonicalId: "bitcoin",
    issuerId: "issuer-a",
    formulaVersion: "1.0.0",
    cohortHash: randomUUID(),
    baseHour: 13,
    asOf: "2026-12-05T10:00:00.000Z",
    completedAt: "2026-12-05T11:00:00.000Z",
    sign: "positive",
    currentDivergence: 0.0125,
    medianDivergence: 0.0011,
    mad: 0.0022,
    robustScore: 3.4,
    persistenceCount: 3,
    evidenceGrade: "A",
    status: "VERIFIED",
    counterarguments: ["peer liquidity differs by venue mix"],
  };
}

describe("repositories (memory)", () => {
  it("watchlist row is fail-closed", async () => {
    const repos = createRepos("memory");

    // A row always names its exact state (SPEC-BE §7): the boundary rejects
    // any write that omits one, and the type system does the same.
    await expect(
      // @ts-expect-error — a watchlist row without a status must not exist
      repos.watchlist.upsert({ rwaId: "bitcoin", slot: 1 }),
    ).rejects.toThrow(/status/);

    // No state outside the four-value row enum, no blockedReason outside the
    // closed taxonomy + the cycle budget, and no reason without `blocked`.
    await expect(
      repos.watchlist.upsert({
        rwaId: "bitcoin",
        slot: 1,
        status: "paused" as never,
      }),
    ).rejects.toThrow(/status/);
    await expect(
      repos.watchlist.upsert({
        rwaId: "bitcoin",
        slot: 1,
        status: "monitoring",
        blockedReason: "NOT_A_STATUS" as never,
      }),
    ).rejects.toThrow(/blockedReason/);
    await expect(
      repos.watchlist.upsert({
        rwaId: "bitcoin",
        slot: 1,
        status: "monitoring",
        blockedReason: "STALE",
      }),
    ).rejects.toThrow(/blockedReason/);
    await expect(
      repos.watchlist.upsert({ rwaId: "bitcoin", slot: 1, status: "blocked" }),
    ).rejects.toThrow(/blockedReason/);

    const entry: WatchlistEntry = {
      rwaId: "bitcoin",
      slot: 1,
      status: "monitoring",
    };
    await repos.watchlist.upsert(entry);
    expect(await repos.watchlist.all()).toEqual([
      { rwaId: "bitcoin", slot: 1, status: "monitoring" },
    ]);

    // setStatus records the cycle time it is given and pairs the blocked
    // reason with the blocked state only.
    await repos.watchlist.setStatus(
      "bitcoin",
      "blocked",
      "CYCLE_BUDGET_REACHED",
      "2026-12-05T11:00:00.000Z",
    );
    expect((await repos.watchlist.all())[0]).toEqual({
      rwaId: "bitcoin",
      slot: 1,
      status: "blocked",
      blockedReason: "CYCLE_BUDGET_REACHED",
      lastCycleAt: "2026-12-05T11:00:00.000Z",
    });
    await expect(
      repos.watchlist.setStatus("bitcoin", "monitoring", "STALE"),
    ).rejects.toThrow(/blockedReason/);
    await repos.watchlist.setStatus("bitcoin", "monitoring");
    // The reason is gone; the last recorded cycle time is history, not state.
    expect((await repos.watchlist.all())[0]).toEqual({
      rwaId: "bitcoin",
      slot: 1,
      status: "monitoring",
      lastCycleAt: "2026-12-05T11:00:00.000Z",
    });

    // remove drops the row outright (the reconcile's prune path) and is a
    // no-op when the row is already absent — idempotent by contract.
    await repos.watchlist.remove("bitcoin");
    expect(await repos.watchlist.all()).toEqual([]);
    await expect(repos.watchlist.remove("bitcoin")).resolves.toBeUndefined();
  });

  it("claim insert and byId round-trip", async () => {
    const repos = createRepos("memory");
    const candidate = claimFixture();
    await repos.claims.insert(candidate);
    expect(await repos.claims.byId(candidate.claimId)).toEqual(candidate);
    expect(await repos.claims.byId("cf-missing")).toBeNull();
  });

  it("cache put get honors fetchedAt", async () => {
    const repos = createRepos("memory");
    const entry = {
      key: "coins-markets:bitcoin",
      payload: { data: [{ id: "bitcoin", current_price: 42 }] },
      fetchedAt: "2026-12-05T10:00:00.000Z",
      asOf: "2026-12-05T09:59:30.000Z",
      cacheStatus: "LIVE",
      responseHash: "sha256:abc",
    } as const;
    await repos.cache.put(entry);
    // The read returns the entry as stored — fetchedAt is the fetch time,
    // never the read time (SPEC-BE §7.2 timestamp semantics).
    expect(await repos.cache.get(entry.key)).toEqual(entry);
    // A second put for the same key replaces the entry whole.
    await repos.cache.put({ ...entry, cacheStatus: "CACHED" });
    expect((await repos.cache.get(entry.key))?.cacheStatus).toBe("CACHED");
    expect(await repos.cache.get("no-such-key")).toBeNull();
  });

  it("audit append is append-only", async () => {
    const repos = createRepos("memory");
    await repos.audits.append({
      actor: "editor",
      action: "claim.approve",
      entityType: "claim",
      entityId: "cf-1",
      at: "2026-12-05T10:00:00.000Z",
      beforeHash: "sha256:before",
      afterHash: "sha256:after",
    });
    await repos.audits.append({
      actor: "editor",
      action: "edition.approve",
      entityType: "edition",
      entityId: "2026-W50",
      at: "2026-12-05T10:05:00.000Z",
      beforeHash: null,
      afterHash: "sha256:after-2",
    });
    expect(
      typeof (repos.audits as Record<string, unknown>).update === "undefined",
    ).toBe(true);
    expect(
      typeof (repos.audits as Record<string, unknown>).delete === "undefined",
    ).toBe(true);
  });
});

describe("lease single-flight", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      // Date is faked too: the lease clock reads Date.now, so the TTL/2
      // renewal interval must move the same virtual clock the expiry
      // checks compare against.
      toFake: [
        "setTimeout",
        "clearTimeout",
        "setInterval",
        "clearInterval",
        "Date",
      ],
    });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("lease serializes concurrent critical sections", async () => {
    let counter = 0;
    const critical = () =>
      withLease(
        "lease:serial",
        1_000,
        async () => {
          const before = counter;
          await sleep(20);
          counter = before + 1;
        },
        { maxWaitMs: 5_000, pollMs: 5 },
      );
    const both = Promise.all([critical(), critical()]);
    await vi.advanceTimersByTimeAsync(200);
    await both;
    // Without mutual exclusion the read-modify-write interleaves and the
    // counter loses an update (1).
    expect(counter).toBe(2);
  });

  it("expired lease is taken over", async () => {
    // Holder A never releases; the injected clock jumps past its TTL, and its
    // renewal (which would write clock + ttl) cannot revive a frozen clock.
    let clock = T0;
    const now = () => clock;
    const aHeld = Promise.withResolvers<void>();
    const a = withLease("lease:takeover", 50, () => aHeld.promise, {
      now,
      maxWaitMs: 10,
    });
    clock = T0 + 60;
    const winner = withLease("lease:takeover", 50, async () => "b", {
      now,
      maxWaitMs: 100,
      pollMs: 5,
    });
    // The first wait-loop check claims synchronously: the stale lease yields.
    expect(await winner).toBe("b");
    aHeld.resolve();
    await a;
  });

  it("long-running holder renews its lease", async () => {
    const aHeld = Promise.withResolvers<void>();
    // Renewal runs on the TTL/2 interval (200 ms virtual); expiry tracks the
    // (virtual) clock through Date.now, so an un-renewed lease keeps its
    // original expiry while a renewed one stays exactly one TTL ahead.
    const holder = withLease("lease:renew", 400, () => aHeld.promise);
    await vi.advanceTimersByTimeAsync(300);

    const competitor = withLease("lease:renew", 400, async () => "b", {
      maxWaitMs: 200,
      pollMs: 5,
    }).catch((error) => error);
    // A competitor given longer than the original TTL must still find the
    // lease live — without renewal it would take over past expiry.
    await vi.advanceTimersByTimeAsync(200);
    expect(await competitor).toBeInstanceOf(SingleFlightBusyError);

    aHeld.resolve();
    await holder;
    // Released on completion: the next claim succeeds.
    const next = await withLease("lease:renew", 400, async () => "c", {
      maxWaitMs: 500,
      pollMs: 5,
    });
    expect(next).toBe("c");
  });

  it("wait gives up after maxWaitMs", async () => {
    const aHeld = Promise.withResolvers<void>();
    const holder = withLease("lease:busy", 10_000, () => aHeld.promise, {
      maxWaitMs: 60_000,
    });
    const busy = withLease("lease:busy", 10_000, async () => "b", {
      maxWaitMs: 80,
      pollMs: 10,
    }).catch((error) => error);
    await vi.advanceTimersByTimeAsync(85);
    expect(await busy).toBeInstanceOf(SingleFlightBusyError);
    expect(LEASE_MAX_WAIT_MS).toBe(60_000);
    aHeld.resolve();
    await holder;
  });

  it("holder mismatch never deletes another holder's lease", async () => {
    let clock = T0;
    const now = () => clock;
    const aHeld = Promise.withResolvers<void>();
    const bHeld = Promise.withResolvers<void>();
    const a = withLease("lease:mismatch", 50, () => aHeld.promise, {
      now,
      maxWaitMs: 10,
    });
    clock = T0 + 60; // A's lease expires
    const b = withLease("lease:mismatch", 50, () => bHeld.promise, {
      now,
      maxWaitMs: 200,
      pollMs: 5,
    }); // B takes over synchronously and holds
    aHeld.resolve();
    await a; // A releases on completion — holder A, lease now held by B
    // C's max wait is spent (budget 0) against the injected clock, which is
    // already past B's claim instant: the first live-lease check gives up.
    const c = withLease("lease:mismatch", 50, async () => "c", {
      now,
      maxWaitMs: 0,
      pollMs: 5,
    }).catch((error) => error);
    expect(await c).toBeInstanceOf(SingleFlightBusyError);
    bHeld.resolve();
    await b;
    // B's release on completion: the lease is free again.
    const after = await withLease("lease:mismatch", 50, async () => "d", {
      now,
      maxWaitMs: 100,
      pollMs: 5,
    });
    expect(after).toBe("d");
  });
});

describe("withLease (drizzle, stub db)", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: [
        "setTimeout",
        "clearTimeout",
        "setInterval",
        "clearInterval",
        "Date",
      ],
    });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("renewal survives a transient update failure", async () => {
    // withLease only ever calls db.execute, in a deterministic order: claim,
    // then one renewal per TTL/2 tick while fn runs, then the release. A
    // scripted stub locks in the contract the memory twin cannot reach:
    // one failed renewal UPDATE must not stop the schedule.
    const steps: (() => unknown)[] = [
      () => [{ holder: "h" }], // claim succeeds
      () => Promise.reject(new Error("cold start")), // renewal tick 1 fails
      () => ({ count: 1 }), // tick 2 renews
      () => ({ count: 1 }), // tick 3 renews — schedule still alive
      () => [], // release
    ];
    let step = 0;
    const stubDb = {
      async execute() {
        const outcome = steps[step] ?? (() => []);
        step += 1;
        return outcome();
      },
    } as unknown as NeonDB; // test seam: withLease only calls db.execute

    const held = Promise.withResolvers<void>();
    const holder = withDbLease(stubDb, "lease:renew", 200, () => held.promise);
    // TTL 200 → renewal every 100 virtual ms: tick 1 fails, ticks 2 and 3
    // must still run.
    await vi.advanceTimersByTimeAsync(320);
    expect(step).toBe(4);

    held.resolve();
    await holder;
    expect(step).toBe(5); // release ran; fn's outcome was never lost
  });
});

describe("persistence snapshots (memory)", () => {
  it("paths append and last round-trip in chronological order", async () => {
    const repos = createRepos("memory");
    const point = {
      issuerId: "issuer-a",
      bucketMs: T0,
      cumulativeReturn: 0.01,
      peerMedianReturn: 0.02,
      divergence: -0.01,
    };
    const snapshots: PersistenceSnapshot[] = [1, 2, 3].map((i) => ({
      cohortHash: "hash-1",
      at: new Date(T0 + i * 6 * 60_000).toISOString(),
      points: [point],
    }));
    for (const snapshot of snapshots) await repos.paths.append(snapshot);
    expect(await repos.paths.last(2, "hash-1")).toEqual(snapshots.slice(1));
    expect(await repos.paths.last(5, "hash-2")).toEqual([]);
  });
});

describe("base_hour column boundary (int8 → JS number)", () => {
  it("base_hour columns map postgres int8 strings to the JS number the anchor requires", () => {
    // postgres.js delivers int8 as a string by default; a string baseHour
    // would silently break the §7.2 anchor — `bucketMs === baseHour`
    // (path.ts/median.ts) and the cohortHash recompute (drift check,
    // revisions scan) compare strictly and would never match. The columns
    // are therefore bigint `mode: "number"` (PgBigInt53), whose
    // mapFromDriverValue converts at the single read boundary.
    for (const column of [schema.claims.baseHour, schema.cohorts.baseHour]) {
      expect(column.columnType).toBe("PgBigInt53");
      const mapped = column.mapFromDriverValue("1796632800000");
      expect(mapped).toBe(1_796_632_800_000);
      expect(Number.isSafeInteger(mapped)).toBe(true);
    }
  });
});
