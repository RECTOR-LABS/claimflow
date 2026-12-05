import { expect, it } from "vitest";
import { createRepos } from "@/lib/repositories/types";
import type { UsagePort } from "@/lib/cg/client";
import { BudgetExceededError, UsageRecorder } from "@/lib/budget/usage";
import { recordSourceCall } from "@/lib/cg/source-call";

// Usage service (plan Task 9, SPEC-BE §4.4): per-member and per-cycle
// budget circuit breakers over the usage ledger, the synchronous
// `{ count }` port the CoinGecko client injects, and the §4.5
// source-call manifest recorder with credential redaction.

it("throws BudgetExceededError with scope member at the 25-call ceiling", () => {
  const repos = createRepos("memory");
  const recorder = new UsageRecorder(repos.usage);
  recorder.startCycle("cycle-1");
  recorder.startMember("rwa-1");

  for (let i = 0; i < 25; i += 1) {
    recorder.count("coingecko", "/coins/markets", true);
  }

  let thrown: unknown;
  try {
    recorder.count("coingecko", "/coins/{id}/market_chart", true);
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toBeInstanceOf(BudgetExceededError);
  expect(thrown).toMatchObject({ scope: "member", rwaId: "rwa-1" });
});

it("throws BudgetExceededError with scope cycle at the cycle ceiling of 75", () => {
  const repos = createRepos("memory");
  const recorder = new UsageRecorder(repos.usage);
  recorder.startCycle("cycle-1");

  for (const rwaId of ["rwa-1", "rwa-2", "rwa-3"]) {
    recorder.startMember(rwaId);
    for (let i = 0; i < 25; i += 1) {
      recorder.count("coingecko", "/coins/markets", true);
    }
  }
  expect(recorder.cycleCount()).toBe(75);

  recorder.startMember("rwa-4");
  expect(() =>
    recorder.count("coingecko", "/coins/markets", true),
  ).toThrowError(BudgetExceededError);
  try {
    recorder.count("coingecko", "/coins/markets", true);
  } catch (error) {
    expect(error).toBeInstanceOf(BudgetExceededError);
    expect(error).toMatchObject({ scope: "cycle" });
  }
});

it("skipped member is never partially evaluated", async () => {
  const repos = createRepos("memory");
  const recorder = new UsageRecorder(repos.usage);
  recorder.startCycle("cycle-1");
  recorder.startMember("rwa-1");

  for (let i = 0; i < 25; i += 1) {
    recorder.count("coingecko", "/coins/markets", true);
  }
  // The caller catches the abort and records a whole-member skip (the
  // pipeline contract is Task 12's); the recorder's ledger shows exactly
  // the calls that were made — the crossing call added nothing.
  try {
    recorder.count("coingecko", "/coins/{id}/market_chart", true);
  } catch {
    // skip recorded by the caller
  }

  expect(recorder.memberCount("rwa-1")).toBe(25);
  expect(recorder.cycleCount()).toBe(25);
  expect(await repos.usage.since("cycle-1")).toHaveLength(25);
});

it("breaker opens at 60000 projection", () => {
  const repos = createRepos("memory");
  // 3 × 40 × 24 × 14 × 1.5 = 60,480 — at or above the gate G8 ceiling.
  const hot = new UsageRecorder(repos.usage, { perMember: 40 });
  expect(hot.projection().withContingency).toBeGreaterThanOrEqual(60_000);
  expect(hot.breakerOpen()).toBe(true);

  // Defaults project 37,800 — below the ceiling, breaker closed.
  const cool = new UsageRecorder(repos.usage);
  expect(cool.projection().withContingency).toBe(37_800);
  expect(cool.breakerOpen()).toBe(false);
});

it("errors increment usage", async () => {
  const repos = createRepos("memory");
  const recorder = new UsageRecorder(repos.usage);
  recorder.startCycle("cycle-1");
  recorder.startMember("rwa-1");

  for (let i = 0; i < 25; i += 1) {
    recorder.count("coingecko", "/rwas/list", false);
  }

  expect(recorder.memberCount("rwa-1")).toBe(25);
  expect(recorder.cycleCount()).toBe(25);
  const rows = await repos.usage.since("cycle-1");
  expect(rows).toHaveLength(25);
  expect(rows.every((row) => row.ok === false)).toBe(true);

  // Errors count toward the budget: the 26th failed call crosses too.
  expect(() => recorder.count("coingecko", "/rwas/list", false)).toThrowError(
    BudgetExceededError,
  );
});

it("projection matches known answer", () => {
  const repos = createRepos("memory");
  const recorder = new UsageRecorder(repos.usage);
  expect(recorder.projection()).toEqual({
    perCycle: 75,
    raw14d: 25_200,
    withContingency: 37_800,
  });
});

it("breaker opens when key remaining is below the projected need", () => {
  const repos = createRepos("memory");
  const tight = new UsageRecorder(repos.usage, { keyRemaining: 37_799 });
  expect(tight.breakerOpen()).toBe(true);

  // Strictly below: remaining that covers the contingency-bearing
  // projection keeps the breaker closed.
  const covered = new UsageRecorder(repos.usage, { keyRemaining: 37_800 });
  expect(covered.breakerOpen()).toBe(false);
});

it("satisfies the minimal UsagePort the client injects", () => {
  const repos = createRepos("memory");
  const port: UsagePort = new UsageRecorder(repos.usage);
  expect(typeof port.count).toBe("function");
});

it("counts shared in-cycle calls toward the cycle only", async () => {
  const repos = createRepos("memory");
  const recorder = new UsageRecorder(repos.usage);
  recorder.startCycle("cycle-1");

  // `/rwas/list` and `/key` are shared across members inside a cycle: no
  // member is active, so no member ledger moves and no member ceiling
  // applies, but the cycle ledger bills the call.
  recorder.count("coingecko", "/rwas/list", true);
  recorder.count("coingecko", "/key", true);

  expect(recorder.cycleCount()).toBe(2);
  const rows = await repos.usage.since("cycle-1");
  expect(rows.map((row) => row.rwaId)).toEqual([null, null]);
});

it("redacts auth headers and query credentials when recording a source call", async () => {
  const repos = createRepos("memory");
  await recordSourceCall(repos.sourceCalls, {
    provider: "coingecko",
    endpoint: "/rwas/list",
    sanitizedParams: {
      vs_currency: "usd",
      x_cg_pro_api_key: "SECRET",
      Authorization: "Bearer SECRET",
      nested: { api_key: "SECRET", page: 2 },
      url: "https://pro-api.coingecko.com/api/v3/rwas/list?x_cg_pro_api_key=SECRET&page=3",
    },
    requestId: "req-1",
    fetchedAt: "2026-12-04T00:00:00.000Z",
    httpStatus: 200,
    responseHash: "hash-1",
    cacheStatus: "LIVE",
    rateHeaders: { "x-ratelimit-remaining": "4999" },
    claimId: null,
  });

  const rows = await repos.sourceCalls.nonPublicationOlderThan(0);
  expect(rows).toHaveLength(1);
  const row = rows[0];
  expect(row.sanitizedParams).toEqual({
    vs_currency: "usd",
    x_cg_pro_api_key: "[REDACTED]",
    Authorization: "[REDACTED]",
    nested: { api_key: "[REDACTED]", page: 2 },
    url: "https://pro-api.coingecko.com/api/v3/rwas/list?x_cg_pro_api_key=[REDACTED]&page=3",
  });
  expect(row.rateHeaders).toEqual({ "x-ratelimit-remaining": "4999" });

  // No credential value survives anywhere in the stored row, and the row
  // carries exactly the §4.5 manifest fields (plus storage id and the
  // publication linkage) — nothing else rides along.
  expect(JSON.stringify(row)).not.toContain("SECRET");
  expect(Object.keys(row).sort()).toEqual([
    "cacheStatus",
    "claimId",
    "endpoint",
    "fetchedAt",
    "httpStatus",
    "id",
    "provider",
    "rateHeaders",
    "requestId",
    "responseHash",
    "sanitizedParams",
  ]);
});
