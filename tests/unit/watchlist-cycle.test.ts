import { afterEach, describe, expect, it } from "vitest";
import { UsageRecorder } from "@/lib/budget/usage";
import { z1dpOf } from "@/lib/pipeline/edition-select";
import { runCycle } from "@/lib/pipeline/watchlist";
import { buildCycleFixture, type CycleFixture } from "../helpers/cycle-fixtures";
import { NOW_MS, windowBaseHour } from "../helpers/fixtures";

// Watchlist cycle orchestration (plan Task 14): slot-order member
// iteration, the per-member cycle-budget reserve, watchlist-wide hard
// stops, and the §9.5 honest no-claim edition draft — over memory
// repositories and a scripted fetch, never a live service.

const BUCKETS = 150;

function setWatchlistEnv(rwaIds: string[]): void {
  for (const [slot, rwaId] of rwaIds.slice(0, 3).entries()) {
    process.env[`WATCHLIST_${slot + 1}_ID`] = rwaId;
  }
}

function clearWatchlistEnv(): void {
  for (const slot of [1, 2, 3]) delete process.env[`WATCHLIST_${slot}_ID`];
}

function firstCallIndex(fixture: CycleFixture, fragment: string): number {
  return fixture.fetchMock.calls.findIndex((call) => call.includes(fragment));
}

function audits(fixture: CycleFixture, action: string) {
  return fixture.audits().filter((event) => event.action === action);
}

async function runOver(fixture: CycleFixture, cycleId: string) {
  setWatchlistEnv(fixture.members.map((member) => member.rwaId));
  try {
    return await runCycle({ cycleId, deps: fixture.deps });
  } finally {
    clearWatchlistEnv();
  }
}

describe("watchlist cycle", () => {
  afterEach(() => clearWatchlistEnv());

  it("all members evaluated in slot order", async () => {
    const fixture = buildCycleFixture({ memberCount: 3 });
    const result = await runOver(fixture, "cycle-order");

    expect(result.rows.map((row) => row.rwaId)).toEqual(
      fixture.members.map((member) => member.rwaId),
    );
    expect(result.rows.map((row) => row.status)).toEqual([
      "claim-detected",
      "claim-detected",
      "claim-detected",
    ]);
    for (const row of result.rows) expect(row.lastCycleAt).toBeDefined();
    expect(result.candidates).toHaveLength(3);
    expect(result.skipped).toEqual([]);

    // Slot order: each member's first fetch strictly precedes the next's.
    const firstCalls = fixture.members.map((member) =>
      firstCallIndex(fixture, `/rwas/${member.rwaId}`),
    );
    expect(firstCalls[0]).toBeGreaterThanOrEqual(0);
    expect(firstCalls[1]).toBeGreaterThan(firstCalls[0]!);
    expect(firstCalls[2]).toBeGreaterThan(firstCalls[1]!);

    // The claim edition draft carries the §9.5-selected candidate.
    expect(result.editionDraft?.kind).toBe("claim");
    expect(result.candidates.map((claim) => claim.claimId)).toContain(
      result.editionDraft?.claim?.claimId,
    );
  });

  it("budget skip marks the row blocked with the cycle-budget reason", async () => {
    const fixture = buildCycleFixture({ memberCount: 3 });
    // Two members bill ~11 CoinGecko calls each (22 total); the reserve
    // for a third (22 + member ceiling 25) crosses the 40-call ceiling.
    const recorder = new UsageRecorder(fixture.repos.usage, { perCycle: 40 });
    fixture.deps.usage = recorder;
    setWatchlistEnv(fixture.members.map((member) => member.rwaId));
    let result;
    try {
      result = await runCycle({ cycleId: "cycle-budget", deps: fixture.deps });
    } finally {
      clearWatchlistEnv();
    }

    const [first, second, third] = fixture.members;
    const skippedRow = result.rows.find((row) => row.rwaId === third!.rwaId);
    expect(skippedRow?.status).toBe("blocked");
    expect(skippedRow?.blockedReason).toBe("CYCLE_BUDGET_REACHED");
    // Skipped whole — the row was never run, so lastCycleAt stays unchanged.
    expect(skippedRow?.lastCycleAt).toBeUndefined();
    expect(fixture.fetchMock.calls.some((call) => call.includes(third!.rwaId))).toBe(false);

    expect(result.skipped).toEqual([{ rwaId: third!.rwaId, reason: "CYCLE_BUDGET_REACHED" }]);
    expect(result.candidates.map((claim) => claim.canonicalId)).toEqual([
      first!.rwaId,
      second!.rwaId,
    ]);
    expect(result.editionDraft?.kind).toBe("claim");

    expect(audits(fixture, "cycle.member_skipped").map((event) => event.entityId)).toContain(
      third!.rwaId,
    );
    // The ceiling was never crossed: the skip is the reserve, not an abort.
    expect(recorder.cycleCount()).toBeLessThanOrEqual(40);
  });

  it("a member's own budget crossing stays a per-member skip", async () => {
    const fixture = buildCycleFixture({ memberCount: 2 });
    // A 5-call member ceiling crosses mid-evaluation (6th call) for every
    // member: each outcome is RATE_LIMITED with skippedWhole — the cycle
    // keeps dispatching the next member instead of stopping watchlist-wide
    // (the reserve check governs the cycle, not the member crossing).
    fixture.deps.usage = new UsageRecorder(fixture.repos.usage, { perMember: 5 });
    const result = await runOver(fixture, "cycle-own-budget");

    const [first, second] = fixture.members;
    // The cycle continued: the next member was still dispatched against
    // its own evaluation, and nothing swept the rows watchlist-wide.
    expect(fixture.fetchMock.calls.some((call) => call.includes(second!.rwaId))).toBe(true);
    expect(result.skipped).toEqual([
      { rwaId: first!.rwaId, reason: "RATE_LIMITED" },
      { rwaId: second!.rwaId, reason: "RATE_LIMITED" },
    ]);
    expect(result.rows.map((row) => row.status)).toEqual(["blocked", "blocked"]);
    for (const row of result.rows) {
      expect(row.blockedReason).toBe("RATE_LIMITED");
      // Each member ran, so its row carries the cycle's timestamp.
      expect(row.lastCycleAt).toBeDefined();
    }
    expect(result.candidates).toHaveLength(0);
    expect(result.editionDraft?.kind).toBe("no-claim");
    expect(result.editionDraft?.rejections).toEqual([
      { rwaId: first!.rwaId, reason: "RATE_LIMITED" },
      { rwaId: second!.rwaId, reason: "RATE_LIMITED" },
    ]);
    // No watchlist-wide stop: no cycle.stopped audit.
    expect(audits(fixture, "cycle.stopped")).toEqual([]);
  });

  it("cycle freezes the cohort lazily when none exists", async () => {
    const fixture = buildCycleFixture({ memberCount: 1, freeze: [false] });
    const member = fixture.members[0]!;
    expect(await fixture.repos.cohorts.latestByCanonicalId(member.rwaId)).toBeNull();

    const result = await runOver(fixture, "cycle-freeze");

    const cohort = await fixture.repos.cohorts.latestByCanonicalId(member.rwaId);
    expect(cohort).not.toBeNull();
    expect(cohort?.baseHour).toBe(windowBaseHour(BUCKETS));
    const row = result.rows.find((entry) => entry.rwaId === member.rwaId);
    expect(row?.status).toBe("claim-detected");
    expect(result.editionDraft?.kind).toBe("claim");
  });

  it("schema drift blocks every row", async () => {
    const fixture = buildCycleFixture({ memberCount: 3, driftMembers: [1] });
    const result = await runOver(fixture, "cycle-drift");

    expect(result.rows.map((row) => row.status)).toEqual(["blocked", "blocked", "blocked"]);
    for (const row of result.rows) {
      expect(row.blockedReason).toBe("SCHEMA_DRIFT");
    }
    // The remaining member was never evaluated; the abort is watchlist-wide.
    expect(result.skipped).toEqual([
      { rwaId: fixture.members[2]!.rwaId, reason: "SCHEMA_DRIFT" },
    ]);
    expect(fixture.fetchMock.calls.some((call) => call.includes(fixture.members[2]!.rwaId))).toBe(
      false,
    );
    // A hard stop yields no edition draft — nothing publishable this cycle.
    expect(result.editionDraft).toBeNull();
    expect(result.candidates).toHaveLength(1);
    expect(audits(fixture, "cycle.stopped").length).toBeGreaterThan(0);
  });

  it("upstream exhaustion mid-cycle stops the remaining members", async () => {
    const fixture = buildCycleFixture({ memberCount: 3 });
    fixture.fetchMock.setFailureMode("unavailable");
    const result = await runOver(fixture, "cycle-upstream-stop");

    // The first member's exhaustion stops the whole cycle: the remaining
    // members are never dispatched against the failing upstream.
    const [, second, third] = fixture.members;
    expect(fixture.fetchMock.calls.some((call) => call.includes(second!.rwaId))).toBe(false);
    expect(fixture.fetchMock.calls.some((call) => call.includes(third!.rwaId))).toBe(false);
    expect(result.skipped).toEqual([
      { rwaId: second!.rwaId, reason: "UPSTREAM_UNAVAILABLE" },
      { rwaId: third!.rwaId, reason: "UPSTREAM_UNAVAILABLE" },
    ]);
    expect(result.rows.map((row) => row.status)).toEqual(["blocked", "blocked", "blocked"]);
    for (const row of result.rows) {
      expect(row.blockedReason).toBe("UPSTREAM_UNAVAILABLE");
    }
    expect(result.candidates).toHaveLength(0);
    expect(result.editionDraft).toBeNull();
    expect(audits(fixture, "cycle.stopped").map((event) => event.entityId)).toEqual([
      "cycle-upstream-stop",
    ]);
  });

  it("missing coingecko key hard-stops every row", async () => {
    const fixture = buildCycleFixture({ memberCount: 3, cgKey: "" });
    fixture.fetchMock.setFailureMode("config");
    const result = await runOver(fixture, "cycle-no-key");

    expect(result.rows.map((row) => row.status)).toEqual(["blocked", "blocked", "blocked"]);
    for (const row of result.rows) {
      expect(row.blockedReason).toBe("COINGECKO_REQUIRED");
    }
    expect(result.skipped.map((entry) => entry.reason)).toEqual([
      "COINGECKO_REQUIRED",
      "COINGECKO_REQUIRED",
    ]);
    expect(result.editionDraft).toBeNull();
    expect(result.candidates).toHaveLength(0);
  });

  it("all no claim cycle yields the honest no-claim edition draft with every member's rejection reason", async () => {
    const fixture = buildCycleFixture({ memberCount: 3, staleMembers: [0, 1, 2] });
    const result = await runOver(fixture, "cycle-no-claim");

    expect(result.candidates).toHaveLength(0);
    expect(result.editionDraft?.kind).toBe("no-claim");
    expect(result.editionDraft?.claim).toBeUndefined();
    expect(result.editionDraft?.rejections.map((entry) => entry.rwaId)).toEqual(
      fixture.members.map((member) => member.rwaId),
    );
    for (const rejection of result.editionDraft?.rejections ?? []) {
      expect(rejection.reason).toBe("STALE");
    }
    expect(result.rows.map((row) => row.blockedReason)).toEqual(["STALE", "STALE", "STALE"]);
  });

  it("an open budget breaker blocks every evaluation", async () => {
    const fixture = buildCycleFixture({ memberCount: 2 });
    fixture.deps.usage = new UsageRecorder(fixture.repos.usage, { keyRemaining: 0 });
    const result = await runOver(fixture, "cycle-breaker");

    expect(fixture.fetchMock.calls.some((call) => call.includes("/rwas/cycle-rwa"))).toBe(false);
    for (const row of result.rows) {
      expect(row.status).toBe("blocked");
      expect(row.blockedReason).toBe("RATE_LIMITED");
      expect(row.lastCycleAt).toBeUndefined();
    }
    expect(result.skipped.map((entry) => entry.reason)).toEqual(["RATE_LIMITED", "RATE_LIMITED"]);
    expect(result.editionDraft).toBeNull();
  });

  it("one verified candidate yields its edition draft", async () => {
    const fixture = buildCycleFixture({ memberCount: 1 });
    const result = await runOver(fixture, "cycle-one-claim");

    expect(result.candidates).toHaveLength(1);
    expect(result.editionDraft).toEqual({
      cycleId: "cycle-one-claim",
      weekStart: "2026-11-30",
      kind: "claim",
      claim: result.candidates[0],
      rejections: [],
      // §9.5: the selection records every candidate (winner first).
      selectedFrom: [
        {
          claimId: result.candidates[0]!.claimId,
          z1dp: z1dpOf(result.candidates[0]!.robustScore),
          cohortQualifiedVolumeUsd: 60_000,
        },
      ],
    });
  });

  it("the after-run /key poll is fresh", async () => {
    const fixture = buildCycleFixture({ memberCount: 1 });
    const member = fixture.members[0]!;
    const result = await runOver(fixture, "cycle-key-fresh");

    expect(result.rows[0]?.status).toBe("claim-detected");
    // The after-run read ran after the member's evaluation and is fresh:
    // the cached entry was dropped first, so /key left the process and a
    // new entry was written.
    const keyIndex = firstCallIndex(fixture, "/api/v3/key");
    const memberLastIndex = fixture.fetchMock.calls.reduce((last, call, index) => {
      return call.includes(member.rwaId) ? index : last;
    }, -1);
    expect(keyIndex).toBeGreaterThan(memberLastIndex);
    expect(await fixture.repos.cache.get("cg:key")).not.toBeNull();
  });

  it("a shared in-cycle /key crossing can never abort a completed cycle", async () => {
    const fixture = buildCycleFixture({ memberCount: 1 });
    // One member bills exactly 11 CoinGecko calls; member and cycle
    // ceilings of 11 leave no room for the shared in-cycle /key read,
    // which must be caught, logged, and never fail the completed cycle.
    const recorder = new UsageRecorder(fixture.repos.usage, { perMember: 11, perCycle: 11 });
    fixture.deps.usage = recorder;
    // A prior /key snapshot is stored: the failed after-run poll must not
    // wipe the breaker's and dashboard's last known /key values.
    const prior = {
      key: "cg:key",
      payload: { current_remaining_monthly_calls: 412_000 },
      fetchedAt: new Date(NOW_MS - 16 * 60_000).toISOString(),
      asOf: new Date(NOW_MS - 16 * 60_000).toISOString(),
      cacheStatus: "LIVE" as const,
      responseHash: "b".repeat(64),
    };
    await fixture.repos.cache.put(prior);
    const result = await runOver(fixture, "cycle-key-crossing");

    expect(result.rows[0]?.status).toBe("claim-detected");
    expect(result.editionDraft?.kind).toBe("claim");
    expect(firstCallIndex(fixture, "/api/v3/key")).toBeGreaterThan(-1);
    // The over-ceiling poll was caught and logged, not propagated.
    expect(audits(fixture, "cycle.key_poll_failed").length).toBeGreaterThan(0);
    // The crossing call was never billed and never overwrote the store:
    // the cycle closed at its ceiling with the prior snapshot intact.
    expect(recorder.cycleCount()).toBe(11);
    expect(await fixture.repos.cache.get("cg:key")).toEqual(prior);
  });
});
