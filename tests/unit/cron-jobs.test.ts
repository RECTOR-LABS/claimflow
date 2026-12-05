import { describe, expect, it } from "vitest";
import type { CoinGeckoClient } from "@/lib/cg/client";
import { BudgetExceededError } from "@/lib/budget/usage";
import { FORMULA_VERSION } from "@/lib/cohort/freeze";
import { bucketOf } from "@/lib/formula/path";
import { reconcileRevisions, readRevisionRecord } from "@/lib/pipeline/revisions";
import { buildWeeklyDraft, LATEST_EDITION_CACHE_KEY } from "@/lib/pipeline/weekly";
import {
  weekStartOf,
  type EditionDraft,
} from "@/lib/pipeline/watchlist";
import type { ClaimCandidate, EvalDeps } from "@/lib/pipeline/evaluate";
import { runRevisions, runRetention, runSnapshotCycle } from "@/lib/cron/jobs";
import type { AuditEventInsert, Claim, ClaimInsert, Repos } from "@/lib/repositories/types";
import { createRepos } from "@/lib/repositories/types";
import { main as runCycleManually } from "../../scripts/run-cycle";
import { buildCycleFixture, type CycleFixture } from "../helpers/cycle-fixtures";
import { NOW, NOW_MS } from "../helpers/fixtures";

// The six cron jobs (plan Task 15): snapshot cycle + per-member persistence
// under a shared single-flight lease, weekly draft idempotent per ISO week,
// §9.4 revision reconciliation gated on response-hash change, and retention
// that deletes only expired non-publication source calls — over memory
// repositories and the scripted cycle fixture, never a live service.

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

function setWatchlistEnv(rwaIds: string[]): void {
  for (const [slot, rwaId] of rwaIds.slice(0, 3).entries()) {
    process.env[`WATCHLIST_${slot + 1}_ID`] = rwaId;
  }
}

function clearWatchlistEnv(): void {
  for (const slot of [1, 2, 3]) delete process.env[`WATCHLIST_${slot}_ID`];
}

// ——— snapshot cycle + persistence ———

describe("snapshot job", () => {
  it("runs the cycle then persistence per member with a frozen cohort", async () => {
    const fixture = buildCycleFixture();
    setWatchlistEnv(fixture.members.map((member) => member.rwaId));
    try {
      const outcome = await runSnapshotCycle({
        ...fixture.deps,
        cycleId: "cycle_cron_test",
        lease: { pollMs: 5 },
      });

      expect(outcome.cycleId).toBe("cycle_cron_test");
      expect(outcome.rows.map((row) => row.rwaId)).toEqual([
        "cycle-rwa-1",
        "cycle-rwa-2",
        "cycle-rwa-3",
      ]);
      // One §10 persistence read per member, in slot order — each bound to
      // the frozen cohortHash and counting the snapshot the cycle just
      // appended (3 seeded + 1 fresh ⇒ the last three form the chain).
      expect(outcome.persistence.map((entry) => entry.rwaId)).toEqual([
        "cycle-rwa-1",
        "cycle-rwa-2",
        "cycle-rwa-3",
      ]);
      for (const [index, entry] of outcome.persistence.entries()) {
        expect(entry.cohortHash).toBe(fixture.members[index]?.cohortHash);
        expect(entry.count).toBe(3);
        expect(entry.ok).toBe(true);
      }
      // The cycle really ran first: its fresh snapshot stamp is in the
      // paths repo and its calls landed in the usage ledger.
      const snapshots = await fixture.repos.paths.last(
        4,
        fixture.members[0]!.cohortHash!,
      );
      expect(snapshots.at(-1)?.at).toBe(NOW.toISOString());
      const billed = await fixture.repos.usage.since("cycle_cron_test");
      expect(billed.length).toBeGreaterThan(0);
      // The §9.5 edition this cycle selected is recorded as the weekly
      // job's latest-cycle handoff before the lease releases.
      expect(outcome.editionRecorded).toBe(true);
      expect(
        (await fixture.repos.cache.get(LATEST_EDITION_CACHE_KEY))?.payload,
      ).toMatchObject({ cycleId: "cycle_cron_test" });
    } finally {
      clearWatchlistEnv();
    }
  });

  it("is single-flight: two concurrent runs serialize on the lease", async () => {
    const order: string[] = [];
    function tagged(fixture: CycleFixture, tag: string): void {
      const upsert = fixture.repos.watchlist.upsert.bind(fixture.repos.watchlist);
      fixture.repos.watchlist.upsert = async (entry) => {
        order.push(tag);
        await upsert(entry);
      };
    }
    const first = buildCycleFixture();
    const second = buildCycleFixture();
    tagged(first, "first");
    tagged(second, "second");
    setWatchlistEnv(first.members.map((member) => member.rwaId));
    try {
      const [a, b] = await Promise.all([
        runSnapshotCycle({ ...first.deps, lease: { pollMs: 10 } }),
        runSnapshotCycle({ ...second.deps, lease: { pollMs: 10 } }),
      ]);
      expect(a.rows).toHaveLength(3);
      expect(b.rows).toHaveLength(3);
      // Both ran (the waiter waited instead of failing busy), and the
      // runs never interleaved: one whole cycle precedes the other.
      expect(new Set(order)).toEqual(new Set(["first", "second"]));
      const switchAt = order.findIndex((tag) => tag !== order[0]);
      expect(order.slice(switchAt)).not.toContain(order[0]);
    } finally {
      clearWatchlistEnv();
    }
  });

  it("serializes a concurrent manual run (run-cycle.ts) against a scheduled fire", async () => {
    const order: string[] = [];
    function tagged(fixture: CycleFixture, tag: string): void {
      const upsert = fixture.repos.watchlist.upsert.bind(fixture.repos.watchlist);
      fixture.repos.watchlist.upsert = async (entry) => {
        order.push(tag);
        await upsert(entry);
      };
    }
    const scheduled = buildCycleFixture();
    const manual = buildCycleFixture();
    tagged(scheduled, "scheduled");
    tagged(manual, "manual");
    setWatchlistEnv(scheduled.members.map((member) => member.rwaId));
    try {
      // The route and the script are thin adapters over the same
      // `runSnapshotCycle` — this races exactly what they race in
      // production: one cycle-level lease, two triggers.
      const [a, b] = await Promise.all([
        runSnapshotCycle({ ...scheduled.deps, lease: { pollMs: 10 } }),
        runCycleManually({ ...manual.deps, lease: { pollMs: 10 } }),
      ]);
      expect(a.rows).toHaveLength(3);
      expect(b.rows).toHaveLength(3);
      expect(new Set(order)).toEqual(new Set(["scheduled", "manual"]));
      const switchAt = order.findIndex((tag) => tag !== order[0]);
      expect(order.slice(switchAt)).not.toContain(order[0]);
    } finally {
      clearWatchlistEnv();
    }
  });
});

// ——— weekly draft ———

function claimFixture(claimId: string): ClaimCandidate {
  return {
    claimId,
    canonicalId: "cycle-rwa-1",
    issuerId: "m1-issuer-a",
    issuerName: "Member 1 A Wrappers",
    rwaName: "Cycle RWA 1",
    peerCount: 4,
    formulaVersion: FORMULA_VERSION,
    cohortHash: "cohorthash".repeat(4),
    baseHour: 9,
    asOf: new Date(NOW_MS - 30 * 60_000).toISOString(),
    completedAt: NOW.toISOString(),
    sign: "positive",
    currentDivergence: 0.042,
    medianDivergence: 0.002,
    mad: 0.001,
    robustScore: 3.31,
    persistenceCount: 3,
    evidenceGrade: "A",
    status: "VERIFIED",
    counterarguments: ["The dislocation sits inside the venue-floor band."],
    claimSentence:
      "At 12:00 UTC, Member 1 A Wrappers's cumulative path since the shared base hour was 4.20% above the median path of 4 other wrappers for the same Cycle RWA 1 — a 3.3-robust-sigma departure from its own seven-day divergence pattern. 3 fresh snapshots agreed, and an independent recomputation of the published evidence bundle matches these values.",
  };
}

function draftFixture(draft: Omit<EditionDraft, "weekStart">): EditionDraft {
  return { ...draft, weekStart: weekStartOf(NOW) };
}

describe("weekly draft", () => {
  it("is idempotent per ISO week: the second run returns the existing draft", async () => {
    const repos = createRepos("memory");
    const firstDraft = draftFixture({
      cycleId: "cycle_1",
      kind: "claim",
      claim: claimFixture("claim_one"),
      rejections: [{ rwaId: "cycle-rwa-2", reason: "NO_CLAIM" }],
      selectedFrom: [
        { claimId: "claim_one", z1dp: 3.3, cohortQualifiedVolumeUsd: 60_000 },
      ],
    });
    let latest: EditionDraft | null = firstDraft;
    const deps = { repos, latestEditionDraft: async () => latest };

    const first = await buildWeeklyDraft(weekStartOf(NOW), deps);
    expect(first).not.toBeNull();
    const expectedWeekEnd = new Date(
      Date.parse(`${weekStartOf(NOW)}T00:00:00.000Z`) + 6 * DAY_MS,
    )
      .toISOString()
      .slice(0, 10);
    expect(first?.weekStart).toBe(weekStartOf(NOW));
    expect(first?.weekEnd).toBe(expectedWeekEnd);
    expect(first?.weekEnd).not.toBe(first?.weekStart);
    expect(first?.claim).toEqual(firstDraft.claim);
    expect(first?.rejection).toEqual({
      cycleId: "cycle_1",
      kind: "claim",
      rejections: firstDraft.rejections,
    });
    expect(first?.selectedFrom).toEqual(firstDraft.selectedFrom);
    expect(first?.bodyMarkdown).toBe("");
    expect(first?.reviewedBy).toBeNull();
    expect(first?.publishedAt).toBeNull();

    // A different latest cycle must not rewrite the stored draft — the
    // week's row already exists, so the second run returns it unchanged.
    latest = draftFixture({
      cycleId: "cycle_2",
      kind: "claim",
      claim: claimFixture("claim_two"),
      rejections: [],
    });
    const second = await buildWeeklyDraft(weekStartOf(NOW), deps);
    expect(second).toEqual(first);
    const storedClaim = second?.claim as ClaimCandidate | null;
    expect(storedClaim?.claimId).toBe("claim_one");

    // The recorded handoff is written by the snapshot job, not the weekly
    // job — asserted in the snapshot test below.
  });

  it("stores nothing when no cycle has produced an edition", async () => {
    const repos = createRepos("memory");
    const edition = await buildWeeklyDraft(weekStartOf(NOW), {
      repos,
      latestEditionDraft: async () => null,
    });
    expect(edition).toBeNull();
    expect(await repos.editions.byWeek(weekStartOf(NOW))).toBeNull();
  });
});

// ——— revision reconciliation (§9.4) ———

const COHORT_HASH = "c".repeat(64);

/** 40 hourly closes ending now — every bucket inside the 48 h window. */
function revisedPrices(): [number, number][] {
  return Array.from({ length: 40 }, (_, i) => [
    NOW_MS - (39 - i) * HOUR_MS,
    100 + i,
  ]);
}

function revisionBucketList(): number[] {
  return [...new Set(revisedPrices().map(([ts]) => bucketOf(ts)))].sort(
    (a, b) => a - b,
  );
}

async function revisionRepos(): Promise<{ repos: Repos; audits: AuditEventInsert[] }> {
  const repos = createRepos("memory");
  const audits: AuditEventInsert[] = [];
  const append = repos.audits.append.bind(repos.audits);
  repos.audits.append = async (event) => {
    audits.push(event);
    await append(event);
  };
  await repos.cohorts.put({
    cohortHash: COHORT_HASH,
    canonicalId: "rwa-1",
    issuerTokenIds: ["coin-a", "coin-b"],
    baseHour: 9,
    formulaVersion: FORMULA_VERSION,
    createdAt: new Date(NOW_MS - 2 * DAY_MS).toISOString(),
    completeBucketCount: 150,
  });
  return { repos, audits };
}

async function insertClaim(repos: Repos, insert: ClaimInsert): Promise<Claim> {
  await repos.claims.insert(insert);
  const claim = await repos.claims.byId(insert.claimId);
  if (claim === null) throw new Error("fixture: claim insert failed");
  return claim;
}

function chartClient(
  hashFor: (coinId: string) => string,
): Pick<CoinGeckoClient, "marketChart"> {
  const prices = revisedPrices();
  return {
    marketChart: async (coinId: string) => ({
      data: {
        prices,
        market_caps: prices.map(([ts, p]) => [ts, p * 1_000_000]),
        total_volumes: prices.map(([ts, p]) => [ts, p * 10_000]),
      },
      meta: {
        fetchedAt: NOW.toISOString(),
        asOf: NOW.toISOString(),
        cacheStatus: "LIVE",
        responseHash: hashFor(coinId),
      },
    }),
  };
}

async function appendManifest(
  repos: Repos,
  claimId: string,
  coinId: string,
  responseHash: string,
): Promise<void> {
  await repos.sourceCalls.append({
    provider: "coingecko",
    endpoint: "/coins/{id}/market_chart",
    sanitizedParams: { coinId, days: 7 },
    requestId: "",
    fetchedAt: new Date(NOW_MS - HOUR_MS).toISOString(),
    httpStatus: 200,
    responseHash,
    cacheStatus: "LIVE",
    claimId,
  });
}

describe("revision reconciliation", () => {
  it("is a no-op when every recorded response hash still matches", async () => {
    const { repos, audits } = await revisionRepos();
    await insertClaim(repos, {
      claimId: "claim_stable",
      canonicalId: "rwa-1",
      issuerId: "i-a",
      formulaVersion: FORMULA_VERSION,
      cohortHash: COHORT_HASH,
      baseHour: 9,
      asOf: NOW.toISOString(),
      completedAt: new Date(NOW_MS - HOUR_MS).toISOString(),
      sign: "positive",
      currentDivergence: 0.03,
      medianDivergence: 0.001,
      mad: 0.001,
      robustScore: 3.2,
      persistenceCount: 3,
      evidenceGrade: "A",
      status: "VERIFIED",
      counterarguments: [],
    });
    await appendManifest(repos, "claim_stable", "coin-a", "hash-a");
    await appendManifest(repos, "claim_stable", "coin-b", "hash-b");

    const evaluated: string[] = [];
    const outcomes = await reconcileRevisions({
      repos,
      client: chartClient((coinId) => (coinId === "coin-a" ? "hash-a" : "hash-b")),
      now: () => NOW,
      evaluate: async (claim) => {
        evaluated.push(claim.claimId);
        return { claimId: `${claim.claimId}_v2` };
      },
    });

    expect(outcomes).toEqual([
      { claimId: "claim_stable", status: "UNCHANGED" },
    ]);
    expect(evaluated).toEqual([]);
    expect(audits).toEqual([]);
    expect(await readRevisionRecord("claim_stable", repos)).toBeNull();
  });

  it("creates a new version with REVISION_PENDING and the changed buckets only on hash change", async () => {
    const { repos, audits } = await revisionRepos();
    // Two claims on the member: the newest is the one a new evaluation
    // version is built from; the older one is recorded but not re-run.
    await insertClaim(repos, {
      claimId: "claim_old",
      canonicalId: "rwa-1",
      issuerId: "i-a",
      formulaVersion: FORMULA_VERSION,
      cohortHash: COHORT_HASH,
      baseHour: 9,
      asOf: NOW.toISOString(),
      completedAt: new Date(NOW_MS - 20 * HOUR_MS).toISOString(),
      sign: "positive",
      currentDivergence: 0.03,
      medianDivergence: 0.001,
      mad: 0.001,
      robustScore: 3.1,
      persistenceCount: 3,
      evidenceGrade: "A",
      status: "VERIFIED",
      counterarguments: [],
    });
    await insertClaim(repos, {
      claimId: "claim_new",
      canonicalId: "rwa-1",
      issuerId: "i-a",
      formulaVersion: FORMULA_VERSION,
      cohortHash: COHORT_HASH,
      baseHour: 9,
      asOf: NOW.toISOString(),
      completedAt: new Date(NOW_MS - HOUR_MS).toISOString(),
      sign: "positive",
      currentDivergence: 0.03,
      medianDivergence: 0.001,
      mad: 0.001,
      robustScore: 3.2,
      persistenceCount: 3,
      evidenceGrade: "A",
      status: "VERIFIED",
      counterarguments: [],
    });
    for (const claimId of ["claim_old", "claim_new"]) {
      await appendManifest(repos, claimId, "coin-a", "hash-a");
      await appendManifest(repos, claimId, "coin-b", "hash-b");
    }

    const evaluated: string[] = [];
    const outcomes = await reconcileRevisions({
      repos,
      client: chartClient((coinId) =>
        coinId === "coin-a" ? "hash-a-revised" : "hash-b",
      ),
      now: () => NOW,
      evaluate: async (claim) => {
        evaluated.push(claim.claimId);
        return { claimId: `${claim.claimId}_v2` };
      },
    });

    expect(outcomes).toHaveLength(2);
    for (const outcome of outcomes) {
      expect(outcome.status).toBe("REVISION_PENDING");
      if (outcome.status === "REVISION_PENDING") {
        expect(outcome.findings).toHaveLength(1);
        expect(outcome.findings[0]).toEqual({
          coinId: "coin-a",
          priorResponseHash: "hash-a",
          revisedResponseHash: "hash-a-revised",
          revisionPossibleBucketMs: revisionBucketList(),
        });
      }
    }
    expect(outcomes.find((outcome) => outcome.claimId === "claim_new"))
      .toMatchObject({ newClaimId: "claim_new_v2" });
    expect(outcomes.find((outcome) => outcome.claimId === "claim_old"))
      .toMatchObject({ newClaimId: null });
    // The new evaluation version runs once — from the member's newest claim.
    expect(evaluated).toEqual(["claim_new"]);

    // The §9.4 label is durable: REVISION_PENDING with old/new hashes and
    // the changed buckets, plus the old→new version link in the audit trail.
    const record = await readRevisionRecord("claim_new", repos);
    expect(record?.status).toBe("REVISION_PENDING");
    expect(record?.newClaimId).toBe("claim_new_v2");
    expect(record?.findings[0]?.revisionPossibleBucketMs).toEqual(
      revisionBucketList(),
    );
    const pending = audits.filter((event) => event.action === "claim.revision_pending");
    expect(pending).toHaveLength(2);
    expect(pending.find((event) => event.entityId === "claim_new")).toMatchObject({
      beforeHash: "claim_new",
      afterHash: "claim_new_v2",
    });
  });

  it("preserves an existing REVISION_PENDING record across repeat runs — no duplicate audit, no re-evaluation", async () => {
    const { repos, audits } = await revisionRepos();
    for (const [claimId, hoursAgo] of [
      ["claim_old", 20],
      ["claim_new", 1],
    ] as const) {
      await insertClaim(repos, {
        claimId,
        canonicalId: "rwa-1",
        issuerId: "i-a",
        formulaVersion: FORMULA_VERSION,
        cohortHash: COHORT_HASH,
        baseHour: 9,
        asOf: NOW.toISOString(),
        completedAt: new Date(NOW_MS - hoursAgo * HOUR_MS).toISOString(),
        sign: "positive",
        currentDivergence: 0.03,
        medianDivergence: 0.001,
        mad: 0.001,
        robustScore: 3.2,
        persistenceCount: 3,
        evidenceGrade: "A",
        status: "VERIFIED",
        counterarguments: [],
      });
      await appendManifest(repos, claimId, "coin-a", "hash-a");
      await appendManifest(repos, claimId, "coin-b", "hash-b");
    }

    // Run 1: the load-bearing change is found and recorded. The evaluate
    // stub never inserts its claim, so run 2 sees claim_new still the
    // member's newest — exactly the state that re-ran the evaluation and
    // rewrote the record before the dedup existed.
    const client = chartClient((coinId) =>
      coinId === "coin-a" ? "hash-a-revised" : "hash-b",
    );
    const evaluated: string[] = [];
    await reconcileRevisions({
      repos,
      client,
      now: () => NOW,
      evaluate: async (claim) => {
        evaluated.push(claim.claimId);
        return { claimId: `${claim.claimId}_v2` };
      },
    });
    expect(evaluated).toEqual(["claim_new"]);
    expect(await readRevisionRecord("claim_new", repos)).toMatchObject({
      status: "REVISION_PENDING",
      newClaimId: "claim_new_v2",
    });

    // Run 2 (the normal 6 h re-fire over the same stable revised hashes):
    // the record — and its old→new link — must survive untouched; no
    // duplicate audit, no re-run of the member evaluation.
    const reEvaluated: string[] = [];
    const outcomes = await reconcileRevisions({
      repos,
      client,
      now: () => NOW,
      evaluate: async (claim) => {
        reEvaluated.push(claim.claimId);
        return { claimId: `${claim.claimId}_v3` };
      },
    });

    const finding = {
      coinId: "coin-a",
      priorResponseHash: "hash-a",
      revisedResponseHash: "hash-a-revised",
      revisionPossibleBucketMs: revisionBucketList(),
    };
    expect(outcomes).toEqual([
      {
        claimId: "claim_old",
        status: "REVISION_PENDING",
        newClaimId: null,
        findings: [finding],
      },
      {
        claimId: "claim_new",
        status: "REVISION_PENDING",
        newClaimId: "claim_new_v2",
        findings: [finding],
      },
    ]);
    expect(reEvaluated).toEqual([]);
    const pending = audits.filter((event) => event.action === "claim.revision_pending");
    expect(pending).toHaveLength(2);
    expect(pending.find((event) => event.entityId === "claim_new")).toMatchObject({
      beforeHash: "claim_new",
      afterHash: "claim_new_v2",
    });
    expect(await readRevisionRecord("claim_new", repos)).toMatchObject({
      status: "REVISION_PENDING",
      newClaimId: "claim_new_v2",
    });
  });

  it("surfaces a cycle-budget crossing during the chart fetch as a RATE_LIMITED stop, keeping processed claims' records", async () => {
    const { repos, audits } = await revisionRepos();
    const SECOND_COHORT_HASH = "d".repeat(64);
    await repos.cohorts.put({
      cohortHash: SECOND_COHORT_HASH,
      canonicalId: "rwa-2",
      issuerTokenIds: ["coin-c"],
      baseHour: 9,
      formulaVersion: FORMULA_VERSION,
      createdAt: new Date(NOW_MS - 2 * DAY_MS).toISOString(),
      completeBucketCount: 150,
    });
    // claim_1 reconciles fully (oldest first); claim_1b — its member's
    // newest, with no recorded chart manifest — stays UNCHANGED, so the
    // §9.4 re-evaluation path is never entered; claim_2's chart fetch is
    // where the cycle budget crosses.
    for (const insert of [
      {
        claimId: "claim_1",
        canonicalId: "rwa-1",
        cohortHash: COHORT_HASH,
        completedAt: new Date(NOW_MS - 2 * HOUR_MS).toISOString(),
      },
      {
        claimId: "claim_1b",
        canonicalId: "rwa-1",
        cohortHash: COHORT_HASH,
        completedAt: new Date(NOW_MS - 1.5 * HOUR_MS).toISOString(),
      },
      {
        claimId: "claim_2",
        canonicalId: "rwa-2",
        cohortHash: SECOND_COHORT_HASH,
        completedAt: new Date(NOW_MS - HOUR_MS).toISOString(),
      },
    ]) {
      await insertClaim(repos, {
        issuerId: "i-a",
        formulaVersion: FORMULA_VERSION,
        baseHour: 9,
        asOf: NOW.toISOString(),
        sign: "positive",
        currentDivergence: 0.03,
        medianDivergence: 0.001,
        mad: 0.001,
        robustScore: 3.2,
        persistenceCount: 3,
        evidenceGrade: "A",
        status: "VERIFIED",
        counterarguments: [],
        ...insert,
      });
    }
    await appendManifest(repos, "claim_1", "coin-a", "hash-a");
    await appendManifest(repos, "claim_1", "coin-b", "hash-b");
    await appendManifest(repos, "claim_2", "coin-c", "hash-c");

    const unchanged = chartClient((coinId) =>
      coinId === "coin-a" ? "coin-a-revised" : "hash-b",
    );
    const client = {
      setUsage: () => {},
      marketChart: async (coinId: string) => {
        if (coinId === "coin-c") {
          throw new BudgetExceededError("cycle", "cycle ceiling 76 > 75");
        }
        return unchanged.marketChart(coinId);
      },
    } as unknown as CoinGeckoClient;

    // The job boundary must not throw — the route stays a 200 with the
    // named taxonomy stop (§4.4), and run 1's durable record survives.
    const outcomes = await runRevisions({ repos, client, now: () => NOW } as unknown as EvalDeps);

    expect(outcomes).toEqual([{ claimId: null, status: "RATE_LIMITED" }]);
    const record = await readRevisionRecord("claim_1", repos);
    expect(record?.status).toBe("REVISION_PENDING");
    expect(record?.findings).toHaveLength(1);
    expect(await readRevisionRecord("claim_2", repos)).toBeNull();
    const pending = audits.filter((event) => event.action === "claim.revision_pending");
    expect(pending).toHaveLength(1);
    expect(pending[0]?.entityId).toBe("claim_1");
  });
});

// ——— retention ———

describe("retention", () => {
  it("deletes expired non-publication source calls and preserves publication links and audits", async () => {
    const repos = createRepos("memory");
    const audits: AuditEventInsert[] = [];
    const append = repos.audits.append.bind(repos.audits);
    repos.audits.append = async (event) => {
      audits.push(event);
      await append(event);
    };

    const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS).toISOString();
    const appendCall = async (claimId: string | null, fetchedAt: string) => {
      await repos.sourceCalls.append({
        provider: "coingecko",
        endpoint: "/coins/markets",
        sanitizedParams: { ids: ["coin-a"] },
        requestId: "",
        fetchedAt,
        httpStatus: 200,
        responseHash: `hash-${fetchedAt}`,
        cacheStatus: "LIVE",
        claimId,
      });
    };
    await appendCall(null, daysAgo(91)); // expired, not publication-linked → delete
    await appendCall("claim_keep", daysAgo(91)); // publication-linked → keep
    await appendCall(null, daysAgo(10)); // not expired → keep
    await repos.audits.append({
      actor: "claimflow-pipeline",
      action: "claim.candidate",
      entityType: "claim",
      entityId: "claim_keep",
      at: daysAgo(91),
      beforeHash: null,
      afterHash: null,
    });
    await repos.audits.append({
      actor: "claimflow-pipeline",
      action: "claim.candidate",
      entityType: "claim",
      entityId: "claim_keep",
      at: NOW.toISOString(),
      beforeHash: null,
      afterHash: null,
    });

    const outcome = await runRetention({ repos, now: () => NOW });

    expect(outcome.deletedSourceCalls).toBe(1);
    expect(await repos.sourceCalls.byClaimId("claim_keep")).toHaveLength(1);
    expect(audits).toHaveLength(2);
  });
});
