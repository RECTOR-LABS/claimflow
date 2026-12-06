import { describe, expect, it, vi } from "vitest";
import { evaluateMember } from "@/lib/pipeline/evaluate";
import { applyGates } from "@/lib/pipeline/gates";
import { PROHIBITED_TERMS } from "@/lib/prose/templates";
import { formatPct, formatRobustScore } from "@/lib/format";
import { FORMULA_VERSION, freezeCohort } from "@/lib/cohort/freeze";
import type { Ticker } from "@/lib/cg/schemas";
import {
  buildFixture,
  expectedCurrentDivergence,
  ISSUERS,
  NOW_MS,
  RWA_ID,
  TARGET_COIN,
  TARGET_ISSUER,
  WINDOW_BUCKET,
  windowBaseHour,
} from "../helpers/fixtures";

// Evaluation pipeline scenario tests (plan Task 12): one named test per
// §9.2 path, each driving the full evaluateMember flow over memory
// repositories, a scripted CoinGecko fetch, the real fetchQuoteOrder, and
// a scripted verifyMint — no live service is ever called.

const HOUR_MS = 3_600_000;

function tickerWith(overrides: Partial<Ticker> & { coinId: string }): Ticker {
  return {
    base: "XAU",
    target: "USD",
    market: { name: `Venue for ${overrides.coinId}`, identifier: `venue-${overrides.coinId}` },
    last: 100,
    volume: 10_000,
    converted_last: { usd: 100 },
    converted_volume: { usd: 10_000 },
    bid_ask_spread_percentage: 0.1,
    timestamp: new Date(NOW_MS - 60_000).toISOString(),
    last_traded_at: new Date(NOW_MS - 2 * 60_000).toISOString(),
    last_fetch_at: new Date(NOW_MS - 60_000).toISOString(),
    is_anomaly: false,
    is_stale: false,
    trade_url: null,
    token_info_url: null,
    coin_id: overrides.coinId,
    target_coin_id: null,
    coin_mcap_usd: 1_000_000_000,
    ...overrides,
  };
}

describe("pipeline: status fall-out", () => {
  it("under 100 buckets is INSUFFICIENT_DATA", async () => {
    const fixture = buildFixture({ buckets: 50 });
    const outcome = await evaluateMember(RWA_ID, 1, fixture.deps);
    expect(outcome.status).toBe("INSUFFICIENT_DATA");
    expect(outcome.claim).toBeUndefined();
    // Persistence pause: no snapshot was appended for a baseline-less run.
    const snapshots = await fixture.repos.paths.last(5, fixture.cohortHash ?? "");
    expect(snapshots).toHaveLength(3);
    // The charts were fetched and nothing downstream ran.
    expect(fixture.fetchMock.calls.filter((c) => c.includes("market_chart"))).toHaveLength(5);
    expect(fixture.fetchMock.calls.some((c) => c.includes("onchain"))).toBe(false);
  });

  it("stale last updated pauses with STALE", async () => {
    const fixture = buildFixture({
      marketsLastUpdatedIso: new Date(NOW_MS - 20 * 60_000).toISOString(),
    });
    const outcome = await evaluateMember(RWA_ID, 1, fixture.deps);
    expect(outcome.status).toBe("STALE");
    expect(outcome.claim).toBeUndefined();
    // Persistence pause: no snapshot appended (the chain keeps its seeds).
    const snapshots = await fixture.repos.paths.last(5, fixture.cohortHash ?? "");
    expect(snapshots).toHaveLength(3);
    // Freshness is checked before any chart spend.
    expect(fixture.fetchMock.calls.some((c) => c.includes("market_chart"))).toBe(false);
  });

  it("venue below floor is LOW_LIQUIDITY", async () => {
    const fixture = buildFixture({
      targetTickers: [tickerWith({ coinId: TARGET_COIN, converted_volume: { usd: 5_000 }, volume: 5_000 })],
    });
    const outcome = await evaluateMember(RWA_ID, 1, fixture.deps);
    expect(outcome.status).toBe("LOW_LIQUIDITY");
    expect(outcome.claim).toBeUndefined();
  });

  it("wide spread is WIDE_SPREAD", async () => {
    const fixture = buildFixture({
      targetTickers: [tickerWith({ coinId: TARGET_COIN, converted_volume: { usd: 50_000 }, bid_ask_spread_percentage: 3 })],
    });
    const outcome = await evaluateMember(RWA_ID, 1, fixture.deps);
    expect(outcome.status).toBe("WIDE_SPREAD");
    expect(outcome.claim).toBeUndefined();
  });

  it("pending activation within 24h suppresses CORPORATE_ACTION_PENDING", async () => {
    const fixture = buildFixture({
      corporateAction: {
        pendingMultiplier: 2,
        activationIso: new Date(NOW_MS + 2 * HOUR_MS).toISOString(),
      },
    });
    const outcome = await evaluateMember(RWA_ID, 1, fixture.deps);
    expect(outcome.status).toBe("CORPORATE_ACTION_PENDING");
    expect(outcome.claim).toBeUndefined();
  });

  it("multiplier activation within 15 minutes pauses with CORPORATE_ACTION_PENDING", async () => {
    const fixture = buildFixture({
      corporateAction: {
        pendingMultiplier: 2,
        activationIso: new Date(NOW_MS + 10 * 60_000).toISOString(),
      },
    });
    const outcome = await evaluateMember(RWA_ID, 1, fixture.deps);
    expect(outcome.status).toBe("CORPORATE_ACTION_PENDING");
    expect(outcome.detail).toContain("15");
  });

  it("multiplier change inside the window yields STRUCTURAL_BREAK", async () => {
    const fixture = buildFixture({
      corporateAction: {
        pendingMultiplier: 2,
        activationIso: new Date(NOW_MS - 2 * HOUR_MS).toISOString(),
      },
    });
    const outcome = await evaluateMember(RWA_ID, 1, fixture.deps);
    expect(outcome.status).toBe("STRUCTURAL_BREAK");
    expect(outcome.claim).toBeUndefined();
    // A unit-invalidating break never extends the persistence chain.
    const snapshots = await fixture.repos.paths.last(5, fixture.cohortHash ?? "");
    expect(snapshots).toHaveLength(3);
  });

  it("unit mismatch between providers blocks with UNIT_UNVERIFIED", async () => {
    // CoinGecko token info says 6 decimals; getTokenSupply reports 8.
    const fixture = buildFixture({ mint: { status: "OK", decimals: 8 } });
    const outcome = await evaluateMember(RWA_ID, 1, fixture.deps);
    expect(outcome.status).toBe("UNIT_UNVERIFIED");
    expect(outcome.detail).toContain("6");
    expect(outcome.detail).toContain("8");
    expect(outcome.claim).toBeUndefined();
  });

  it("onchain info decimals mismatch blocks with UNIT_UNVERIFIED", async () => {
    // The mint check itself reports a provider-internal decimals split.
    const fixture = buildFixture({
      mint: {
        status: "UNIT_UNVERIFIED",
        decimals: null,
        reason: "decimals disagreement: mint account 6 vs getTokenSupply 8",
      },
    });
    const outcome = await evaluateMember(RWA_ID, 1, fixture.deps);
    expect(outcome.status).toBe("UNIT_UNVERIFIED");
    expect(outcome.detail).toContain("disagreement");
    // A blocked member never spends the quote call.
    expect(fixture.jupiterCalls()).toBe(0);
  });

  it("no jupiter route is NO_ROUTE", async () => {
    const fixture = buildFixture({ quoteMode: "no-route" });
    const outcome = await evaluateMember(RWA_ID, 1, fixture.deps);
    expect(outcome.status).toBe("NO_ROUTE");
    expect(outcome.claim).toBeUndefined();
    expect(fixture.jupiterCalls()).toBe(1);
  });

  it("quote beyond tolerance is CROSS_CHECK_FAILED", async () => {
    const fixture = buildFixture({ quoteMode: "cross-check" });
    const outcome = await evaluateMember(RWA_ID, 1, fixture.deps);
    expect(outcome.status).toBe("CROSS_CHECK_FAILED");
    expect(outcome.detail).toContain("tolerance");
  });

  it("100 dollar check underflow is INSUFFICIENT_QUOTE_AMOUNT", async () => {
    // $100 at $1e15 with 6 decimals floors to 0 raw units — never rounded up.
    const fixture = buildFixture({ targetCurrentPrice: 1e15 });
    const outcome = await evaluateMember(RWA_ID, 1, fixture.deps);
    expect(outcome.status).toBe("INSUFFICIENT_QUOTE_AMOUNT");
    // The check fails before any quote request leaves the process.
    expect(fixture.jupiterCalls()).toBe(0);
  });
});

describe("pipeline: upstream failures", () => {
  it("rate limit exhaustion stops with RATE_LIMITED", async () => {
    const fixture = buildFixture();
    fixture.fetchMock.setFailureMode("rate-limited");
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const pending = evaluateMember(RWA_ID, 1, fixture.deps);
      await vi.advanceTimersByTimeAsync(30_000);
      const outcome = await pending;
      expect(outcome.status).toBe("RATE_LIMITED");
      expect(outcome.claim).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });

  it("upstream unavailable after retries", async () => {
    const fixture = buildFixture();
    fixture.fetchMock.setFailureMode("unavailable");
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const pending = evaluateMember(RWA_ID, 1, fixture.deps);
      await vi.advanceTimersByTimeAsync(30_000);
      const outcome = await pending;
      expect(outcome.status).toBe("UPSTREAM_UNAVAILABLE");
    } finally {
      vi.useRealTimers();
    }
  });

  it("missing coingecko key fails closed with COINGECKO_REQUIRED", async () => {
    const fixture = buildFixture({ cgKey: "" });
    fixture.fetchMock.setFailureMode("config");
    const outcome = await evaluateMember(RWA_ID, 1, fixture.deps);
    expect(outcome.status).toBe("COINGECKO_REQUIRED");
    expect(outcome.claim).toBeUndefined();
    // Configuration errors never retry.
    expect(fixture.fetchMock.calls.filter((c) => c.includes("/rwas/")).length).toBeLessThanOrEqual(1);
  });
});

describe("pipeline: verified path", () => {
  it("gates pass produces VERIFIED candidate with full precision fields and the rendered claim sentence", async () => {
    const fixture = buildFixture();
    const outcome = await evaluateMember(RWA_ID, 1, fixture.deps);
    expect(outcome.status).toBe("VERIFIED");
    const claim = outcome.claim;
    expect(claim).toBeDefined();
    expect(claim?.issuerId).toBe(TARGET_ISSUER);
    expect(claim?.canonicalId).toBe(RWA_ID);
    expect(claim?.cohortHash).toBe(fixture.cohortHash);
    expect(claim?.baseHour).toBe(fixture.baseHour);
    expect(claim?.formulaVersion).toBe(FORMULA_VERSION);
    expect(claim?.persistenceCount).toBe(3);
    // 150 buckets ≥ 144, 5 issuers, $60k qualified volume, quote within 0.75%.
    expect(claim?.evidenceGrade).toBe("A");
    expect(claim?.sign).toBe("positive");
    // Full precision: the computed divergence is not a pre-rounded value.
    expect(claim?.currentDivergence).not.toBe(Number(claim!.currentDivergence.toFixed(4)));
    expect(Math.abs(claim!.robustScore)).toBeGreaterThanOrEqual(3);
    expect(Math.abs(claim!.medianDivergence)).toBeLessThan(0.001);
    expect(claim!.mad).toBeGreaterThan(0);
    expect(claim!.asOf <= claim!.completedAt).toBe(true);
    // The persistence snapshot stores the signed departure D − m (§8),
    // which is the quantity runPersistence's sign chain reads back.
    const stamped = await fixture.repos.paths.last(1, fixture.cohortHash ?? "");
    expect(stamped[0]?.points[0]?.divergence).toBe(
      claim!.currentDivergence - claim!.medianDivergence,
    );
    // The §7 claim row is persisted; the outcome carries it pre-publication.
    const stored = await fixture.repos.claims.byId(claim!.claimId);
    expect(stored).not.toBeNull();
    expect(stored?.robustScore).toBe(claim!.robustScore);
    expect(stored?.counterarguments).toEqual(claim!.counterarguments);
    // Every load-bearing call is manifested and linked to the claim. (The
    // audit write itself is append-only with no contract reader; its shape
    // is pinned by the pipeline implementation, not asserted here.)
    const calls = await fixture.repos.sourceCalls.byClaimId(claim!.claimId);
    // detail + markets + tickers + 5 charts + info + pools + trades
    // + jupiter + the solana mint read ≥ 12 rows.
    expect(calls.length).toBeGreaterThanOrEqual(12);
    for (const call of calls) expect(call.claimId).toBe(claim!.claimId);
  });

  it("second concurrent evaluation for the same key waits", async () => {
    const fixture = buildFixture();
    const order: string[] = [];
    const first = evaluateMember(RWA_ID, 1, fixture.deps).then((outcome) => {
      order.push("first");
      return outcome;
    });
    const second = evaluateMember(RWA_ID, 1, fixture.deps).then((outcome) => {
      order.push("second");
      return outcome;
    });
    const [a, b] = await Promise.all([first, second]);
    expect(a.status).toBe("VERIFIED");
    expect(b.status).toBe("VERIFIED");
    // Single-flight observable via the memory lock: every scripted fetch ran
    // strictly one at a time, and the second evaluation completed after the
    // first — it waited for the lease instead of failing busy.
    expect(order).toEqual(["first", "second"]);
    expect(fixture.fetchMock.inFlightMax).toBe(1);
  }, 20_000);

  it("a same-window rerun minutes later does not double-stamp the persistence chain", async () => {
    const fixture = buildFixture();
    const first = await evaluateMember(RWA_ID, 1, fixture.deps);
    expect(first.status).toBe("VERIFIED");
    // The §10 key makes a rerun inside the same window a retry of that
    // window's evaluation: two minutes later, the same hour bucket — the
    // run must not append a second stamp (the ≥ 5 min spacing rule would
    // reset the chain) and must still verify on the existing one.
    fixture.deps.now = () => new Date(NOW_MS + 2 * 60_000);
    const rerun = await evaluateMember(RWA_ID, 1, fixture.deps);
    expect(rerun.status).toBe("VERIFIED");
    expect(rerun.claim?.persistenceCount).toBe(3);
    const snapshots = await fixture.repos.paths.last(5, fixture.cohortHash ?? "");
    expect(snapshots).toHaveLength(4); // 3 seeds + the first run's stamp only
    // First row wins: claimId is deterministic per (rwaId, cohortHash,
    // bucket) and the insert is ON CONFLICT DO NOTHING on that PK — the
    // rerun neither crashes on the unique violation nor rewrites the
    // stored row (§9.3: a claim is never silently rewritten).
    // completedAt is the discriminator that holds at ANY execution time:
    // before 12:00 UTC it moves on the rerun (the mint stamp rides
    // deps.now: 12:00 → 12:02), at or after it moves on the never-cached
    // quote re-stamp becoming the newest stamp — whereas asOf alone is
    // wall-clock-vacuous in the morning half, where the identically
    // replayed CG cache stamps keep it fixed even with the fix reverted.
    const stored = await fixture.repos.claims.byId(first.claim!.claimId);
    expect(stored).not.toBeNull();
    expect(stored?.asOf).toBe(first.claim!.asOf);
    expect(stored?.completedAt).toBe(first.claim!.completedAt);
  });

  it("claim sentence carries no prohibited terms and string-matches the computed numbers", async () => {
    const fixture = buildFixture();
    const outcome = await evaluateMember(RWA_ID, 1, fixture.deps);
    const claim = outcome.claim;
    expect(claim).toBeDefined();
    const sentence = claim!.claimSentence;
    for (const term of PROHIBITED_TERMS) {
      expect(new RegExp(`\\b${term}\\b`, "i").test(sentence)).toBe(false);
    }
    const expected = [
      `At ${claim!.asOf.slice(0, 16)} UTC`,
      `${claim!.issuerName}'s cumulative path`,
      formatPct(Math.abs(claim!.currentDivergence)),
      "above the median path",
      `of ${claim!.peerCount} other wrappers`,
      `for the same ${claim!.rwaName}`,
      `a ${formatRobustScore(Math.abs(claim!.robustScore))}-robust-sigma departure`,
      `${claim!.persistenceCount} fresh snapshots agreed`,
      "an independent $100 Solana quote agreed within tolerance",
      "This is a dislocation to investigate, not a trading instruction.",
    ];
    for (const part of expected) expect(sentence).toContain(part);
    // The divergence string-match pins the sign framing too.
    expect(claim!.currentDivergence).toBeCloseTo(expectedCurrentDivergence(150, 0.06), 12);
  });

  it("counterarguments carry venue pool and trade evidence", async () => {
    const fixture = buildFixture({
      targetTickers: [
        tickerWith({ coinId: TARGET_COIN, market: { name: "Venue Qualified", identifier: "vq" }, converted_volume: { usd: 60_000 } }),
        tickerWith({ coinId: TARGET_COIN, market: { name: "Venue Thin", identifier: "vt" }, converted_volume: { usd: 5_000 }, volume: 5_000 }),
        tickerWith({ coinId: TARGET_COIN, market: { name: "Venue Flagged", identifier: "vf" }, is_stale: true }),
      ],
    });
    const outcome = await evaluateMember(RWA_ID, 1, fixture.deps);
    expect(outcome.status).toBe("VERIFIED");
    const entries = outcome.claim!.counterarguments.join("\n");
    // One entry per excluded venue with its exact datum.
    expect(entries).toContain("Venue Thin");
    expect(entries).toContain("5000");
    expect(entries).toContain("Venue Flagged");
    expect(entries).toContain("is_stale");
    // The largest pool's share of qualified volume.
    expect(entries).toContain("poolLargest1111111111111111111111111111111");
    expect(entries).toContain("$500K");
    // The nearest excluded trade.
    expect(entries).toContain("sigNewest111111111111111111111111111111111");
  });

  it("within-window CACHED allows VERIFIED while STALE_CACHE blocks new claims", async () => {
    // Within-window serves stay publishable.
    const cached = buildFixture();
    expect((await evaluateMember(RWA_ID, 1, cached.deps)).status).toBe("VERIFIED");
    expect((await evaluateMember(RWA_ID, 1, cached.deps)).status).toBe("VERIFIED");
    const secondClaim = (await evaluateMember(RWA_ID, 1, cached.deps)).claim;
    const rows = await cached.repos.sourceCalls.byClaimId(secondClaim!.claimId);
    expect(rows.length).toBeGreaterThanOrEqual(12);
    expect(rows.some((row) => row.cacheStatus === "CACHED")).toBe(true);
    // Beyond-window serves after a failed refetch cannot create a claim.
    const stale = buildFixture({ seedStaleCache: true, snapshots: 0 });
    const outcome = await evaluateMember(RWA_ID, 1, stale.deps);
    expect(outcome.status).toBe("STALE_CACHE");
    const stored = await stale.repos.claims.byId("any");
    expect(stored).toBeNull();
  });

  it("issuer without approved terms review is excluded before freeze", async () => {
    const fixture = buildFixture({
      freezeCohort: false,
      snapshots: 0,
      issuerTerms: { [TARGET_ISSUER]: "pending" },
      jumpIssuerId: "issuer-a",
    });
    // Seed the persistence chain under the hash the lazy freeze will pin:
    // the pending-terms issuer is excluded, so issuer-a becomes the target.
    const expectedHash = freezeCohort({
      canonicalId: RWA_ID,
      targetIssuerId: "issuer-a",
      issuerIds: ISSUERS.filter((s) => s.issuerId !== TARGET_ISSUER).map((s) => s.issuerId),
      baseHour: windowBaseHour(150),
      formulaVersion: FORMULA_VERSION,
    }).cohortHash;
    for (let i = 3; i >= 1; i--) {
      await fixture.repos.paths.append({
        cohortHash: expectedHash,
        at: new Date(NOW_MS - i * HOUR_MS).toISOString(),
        points: [{ issuerId: "issuer-a", bucketMs: WINDOW_BUCKET - i * HOUR_MS, cumulativeReturn: 0.01, peerMedianReturn: 0.005, divergence: 0.005 }],
      });
    }

    const outcome = await evaluateMember(RWA_ID, 1, fixture.deps);
    expect(outcome.status).toBe("VERIFIED");
    expect(outcome.claim?.issuerId).toBe("issuer-a");
    // The frozen cohort excludes the non-approved issuer's token outright.
    const row = await fixture.repos.cohorts.byCohortHash(expectedHash);
    expect(row).not.toBeNull();
    expect(row!.issuerTokenIds).not.toContain(TARGET_COIN);
    expect(row!.issuerTokenIds).toHaveLength(4);
  });
});

describe("applyGates (§9.1 order)", () => {
  const passing = {
    z: 4,
    excess: 0.01,
    persistenceOk: true,
    venuesQualified: true,
    unitsVerified: true,
    corporateActionClear: true,
    bucketCount: 150,
  };

  it("orders the §9.1 gates and names the failed gate", () => {
    expect(applyGates({ ...passing, bucketCount: 99 }).status).toBe("INSUFFICIENT_DATA");
    expect(applyGates({ ...passing, bucketCount: 99 }).failedGate).toBe("buckets");
    expect(applyGates({ ...passing, z: 2.5 })).toEqual({ status: "NO_CLAIM", failedGate: "robustScore" });
    expect(applyGates({ ...passing, excess: 0.002 })).toEqual({ status: "NO_CLAIM", failedGate: "excess" });
    expect(applyGates({ ...passing, persistenceOk: false })).toEqual({ status: "NO_CLAIM", failedGate: "persistence" });
    expect(applyGates({ ...passing, venuesQualified: false })).toEqual({ status: "LOW_LIQUIDITY", failedGate: "venues" });
    expect(applyGates({ ...passing, unitsVerified: false })).toEqual({ status: "UNIT_UNVERIFIED", failedGate: "units" });
    expect(applyGates({ ...passing, corporateActionClear: false })).toEqual({ status: "CORPORATE_ACTION_PENDING", failedGate: "corporateAction" });
    // Earlier gates win: a bucket shortfall is named before the z shortfall.
    expect(applyGates({ ...passing, bucketCount: 10, z: 0 }).failedGate).toBe("buckets");
  });

  it("returns VERIFIED when every gate holds", () => {
    expect(applyGates(passing)).toEqual({ status: "VERIFIED" });
  });
});
