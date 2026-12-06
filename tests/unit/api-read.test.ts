import { describe, expect, it, beforeEach } from "vitest";
import {
  ClaimResponseSchema,
  CohortResponseSchema,
  EditionResponseSchema,
  EvaluationResponseSchema,
  KeyUsageResponseSchema,
  PublicationsResponseSchema,
  RwasResponseSchema,
  WatchlistResponseSchema,
} from "@/lib/api/contracts";
import { PUBLIC_RATE_LIMIT_PER_MIN, rateLimit, resetRateLimits } from "@/lib/api/rate-limit";
import type { ApiDeps } from "@/lib/api/runtime";
import { FORMULA_VERSION } from "@/lib/cohort/freeze";
import { excessDivergence } from "@/lib/formula/score";
import { withLease } from "@/lib/repositories/memory";
import { createRepos, type ClaimInsert, type Repos } from "@/lib/repositories/types";
import { z } from "zod";

import { GET as watchlistGET } from "@/app/api/watchlist/route";
import { GET as rwasGET } from "@/app/api/rwas/route";
import { GET as cohortGET } from "@/app/api/rwas/[id]/cohort/route";
import { GET as evaluationGET } from "@/app/api/rwas/[id]/evaluation/route";
import { GET as claimGET } from "@/app/api/claims/[claimId]/route";
import { GET as publicationsGET } from "@/app/api/publications/[claimId]/route";
import { GET as editionsGET } from "@/app/api/editions/[week]/route";
import { GET as keyUsageGET } from "@/app/api/key-usage/route";
import { GET as healthGET } from "@/app/api/health/db/route";

// The nine public read routes (plan Task 16, SPEC-BE §11.1): each handler
// runs against seeded memory repositories and a constructed Request — never
// a live service. The rate limiter is reset before every test so the shared
// in-process buckets cannot leak between cases.

const NOW = "2026-12-05T12:00:00.000Z";
const RWA_ID = "test-gold";
const COHORT_HASH = "c0h3a4s6h8";

function deps(repos: Repos, probe: () => Promise<void> = async () => {}): ApiDeps {
  return { repos, healthProbe: probe };
}

function req(path: string): Request {
  return new Request(`http://localhost${path}`);
}

function seedWatchlist(repos: Repos): void {
  void repos.watchlist.upsert({ rwaId: "rwa-1", slot: 1, status: "monitoring", lastCycleAt: NOW });
  void repos.watchlist.upsert({ rwaId: "rwa-2", slot: 2, status: "no-claim", lastCycleAt: NOW });
  void repos.watchlist.upsert({
    rwaId: "rwa-3",
    slot: 3,
    status: "blocked",
    blockedReason: "COINGECKO_REQUIRED",
  });
}

function seedCohort(repos: Repos): void {
  void repos.cohorts.put({
    cohortHash: COHORT_HASH,
    canonicalId: RWA_ID,
    issuerTokenIds: ["coin-d", "coin-a", "coin-c", "coin-b"],
    baseHour: 0,
    formulaVersion: FORMULA_VERSION,
    createdAt: NOW,
    completeBucketCount: 168,
  });
}

function seedIssuer(repos: Repos): void {
  void repos.issuers.put({
    id: "issuer-g",
    name: "Gold Wrapper Co",
    termsUrl: "https://example.com/terms/issuer-g",
    termsReviewStatus: "approved",
    reviewer: "reviewer",
  });
}

function seedClaim(repos: Repos): ClaimInsert {
  const claim: ClaimInsert = {
    claimId: "claim_test_1",
    canonicalId: RWA_ID,
    issuerId: "issuer-g",
    formulaVersion: FORMULA_VERSION,
    cohortHash: COHORT_HASH,
    baseHour: 0,
    asOf: "2026-12-05T11:00:00.000Z",
    completedAt: NOW,
    sign: "positive",
    currentDivergence: 0.012,
    medianDivergence: 0.002,
    mad: 0.001,
    robustScore: 3.4,
    persistenceCount: 3,
    evidenceGrade: "A",
    status: "VERIFIED",
    counterarguments: ["Liquidity is thin in one venue.", "The window spans a weekend."],
  };
  void repos.claims.insert(claim);
  return claim;
}

function seedRwasListCache(repos: Repos): void {
  void repos.cache.put({
    key: "cg:rwas:list",
    payload: [
      { id: RWA_ID, symbol: "GOLD", name: "Gold", asset_type: "commodity" },
      { id: "test-silver", symbol: "SILV", name: "Silver", asset_type: "commodity" },
    ],
    fetchedAt: NOW,
    asOf: NOW,
    cacheStatus: "CACHED",
    responseHash: "aa".repeat(8),
  });
}

function seedIssuerTokens(repos: Repos): void {
  void repos.issuers.putToken({
    coinId: "coin-a",
    issuerId: "issuer-a",
    networks: [
      { network: "solana", address: "So1anaAddres11111111111111111111111111111" },
    ],
    decimals: 6,
    priceUnitStatus: "verified",
    gtVerified: true,
  });
  // coin-b's row genuinely carries no network: nothing may be fabricated.
  void repos.issuers.putToken({
    coinId: "coin-b",
    issuerId: "issuer-b",
    networks: [],
    decimals: 8,
    priceUnitStatus: "unverified",
    gtVerified: false,
  });
}

function seedKeyCache(repos: Repos): void {
  void repos.cache.put({
    key: "cg:key",
    payload: {
      rate_limit_request_per_minute: 20,
      monthly_call_credit: 500_000,
      current_total_monthly_calls: 1_000,
      current_remaining_monthly_calls: 499_000,
    },
    fetchedAt: NOW,
    asOf: NOW,
    cacheStatus: "CACHED",
    responseHash: "bb".repeat(8),
  });
}

// The designed error envelope every non-200 public response carries.
const ApiErrorSchema = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});

async function errorBody(res: Response): Promise<z.infer<typeof ApiErrorSchema>> {
  return ApiErrorSchema.parse(await res.json());
}

beforeEach(() => {
  resetRateLimits();
});

// ——— GET /api/watchlist ———

describe("watchlist route", () => {
  it("watchlist returns three fail-closed rows", async () => {
    const repos = createRepos("memory");
    seedWatchlist(repos);

    const res = await watchlistGET(req("/api/watchlist"), undefined, deps(repos));
    expect(res.status).toBe(200);

    const body = WatchlistResponseSchema.parse(await res.json());
    expect(body.rows).toHaveLength(3);
    for (const row of body.rows) {
      expect(row.status).toBeDefined();
    }
    expect(body.rows.map((row) => row.rwaId)).toEqual(["rwa-1", "rwa-2", "rwa-3"]);
    const blocked = body.rows.find((row) => row.status === "blocked");
    expect(blocked?.blockedReason).toBe("COINGECKO_REQUIRED");
  });
});

// ——— GET /api/claims/{claimId} ———

describe("claim route", () => {
  it("claim payload exposes immutable fields and evidence url", async () => {
    const repos = createRepos("memory");
    seedIssuer(repos);
    seedCohort(repos);
    seedRwasListCache(repos);
    const claim = seedClaim(repos);

    const res = await claimGET(req(`/api/claims/${claim.claimId}`), {
      params: Promise.resolve({ claimId: claim.claimId }),
    }, deps(repos));
    expect(res.status).toBe(200);

    const body = ClaimResponseSchema.parse(await res.json());
    // Immutable computed fields echo the stored claim exactly.
    expect(body.claimId).toBe(claim.claimId);
    expect(body.asOf).toBe(claim.asOf);
    expect(body.completedAt).toBe(claim.completedAt);
    expect(body.cohortHash).toBe(claim.cohortHash);
    expect(body.sign).toBe(claim.sign);
    expect(body.robustScore).toBe(claim.robustScore);
    expect(body.counterarguments).toEqual(claim.counterarguments);
    expect(body.evidenceGrade).toBe("A");
    // The evaluation-rendered sentence and the public evidence link.
    expect(body.claimSentence).toContain("Gold Wrapper Co");
    expect(body.claimSentence).toContain("1.20% above");
    expect(body.claimSentence).toContain("3.4-robust-sigma");
    expect(body.evidenceUrl).toBe(`/evidence/${claim.claimId}.json`);
  });

  it("unknown claim is a designed 404", async () => {
    const repos = createRepos("memory");
    const res = await claimGET(req("/api/claims/nope"), {
      params: Promise.resolve({ claimId: "nope" }),
    }, deps(repos));
    expect(res.status).toBe(404);
    expect((await errorBody(res)).error.code).toBe("NOT_FOUND");
  });
});

// ——— GET /api/editions/{week} ———

describe("editions route", () => {
  it("editions 404 carries a designed JSON error", async () => {
    const repos = createRepos("memory");
    const res = await editionsGET(req("/api/editions/2030-01-05"), {
      params: Promise.resolve({ week: "2030-01-05" }),
    }, deps(repos));
    expect(res.status).toBe(404);

    const body = await errorBody(res);
    expect(body.error.code).toBe("NOT_FOUND");
    expect(body.error.message).not.toMatch(/\n\s+at /);
  });

  it("editions serve the structured draft and stored markdown", async () => {
    const repos = createRepos("memory");
    void repos.editions.upsert({
      weekStart: "2026-12-01",
      weekEnd: "2026-12-07",
      claim: {
        claimId: "claim_test_1",
        canonicalId: RWA_ID,
        issuerId: "issuer-g",
        issuerName: "Gold Wrapper Co",
        rwaName: "Gold",
        peerCount: 3,
        formulaVersion: FORMULA_VERSION,
        cohortHash: COHORT_HASH,
        baseHour: 0,
        asOf: "2026-12-05T11:00:00.000Z",
        completedAt: NOW,
        sign: "positive",
        currentDivergence: 0.012,
        medianDivergence: 0.002,
        mad: 0.001,
        robustScore: 3.4,
        persistenceCount: 3,
        evidenceGrade: "A",
        counterarguments: ["Liquidity is thin in one venue."],
        claimSentence: "At 2026-12-05T11:00 UTC, Gold Wrapper Co's path diverged.",
      },
      rejection: {
        cycleId: "cycle_w49",
        kind: "claim",
        rejections: [{ rwaId: "rwa-2", reason: "STALE" }],
      },
      selectedFrom: [{ rwaId: RWA_ID, z1dp: 3.4 }],
      reviewedBy: null,
      reviewedAt: null,
      publishedAt: null,
      bodyMarkdown: "## Week 49\n\nThe path difference held.",
      canonicalUrl: null,
    });

    const res = await editionsGET(req("/api/editions/2026-12-01"), {
      params: Promise.resolve({ week: "2026-12-01" }),
    }, deps(repos));
    expect(res.status).toBe(200);

    const body = EditionResponseSchema.parse(await res.json());
    expect(body.weekStart).toBe("2026-12-01");
    expect(body.weekEnd).toBe("2026-12-07");
    expect(body.kind).toBe("claim");
    expect(body.draft.cycleId).toBe("cycle_w49");
    expect(body.draft.claim?.claimSentence).toContain("Gold Wrapper Co");
    expect(body.draft.rejections[0]?.reason).toBe("STALE");
    expect(body.bodyMarkdown).toContain("path difference");
    expect(body.reviewedBy).toBeNull();
  });
});

// ——— GET /api/key-usage ———

describe("key usage route", () => {
  it("key usage returns per-endpoint counts and projection", async () => {
    const repos = createRepos("memory");
    seedKeyCache(repos);
    // The snapshot job's handoff names the latest cycle; the route scopes
    // its counts to that cycle (or an explicit ?cycle=).
    void repos.cache.put({
      key: "cron:latest-edition-draft",
      payload: {
        cycleId: "cycle_u",
        weekStart: "2026-12-01",
        kind: "no-claim",
        rejections: [],
      },
      fetchedAt: NOW,
      asOf: NOW,
      cacheStatus: "LIVE",
      responseHash: "dd".repeat(8),
    });
    for (let i = 0; i < 3; i++) {
      void repos.usage.count({
        cycleId: "cycle_u",
        rwaId: RWA_ID,
        provider: "coingecko",
        endpoint: "/coins/markets",
        ok: true,
      });
    }
    void repos.usage.count({
      cycleId: "cycle_u",
      rwaId: RWA_ID,
      provider: "coingecko",
      endpoint: "/market_chart",
      ok: true,
    });
    void repos.usage.count({
      cycleId: "cycle_u",
      rwaId: RWA_ID,
      provider: "jupiter",
      endpoint: "/swap/v2/order",
      ok: true,
    });
    void repos.usage.count({
      cycleId: "cycle_old",
      rwaId: RWA_ID,
      provider: "coingecko",
      endpoint: "/market_chart",
      ok: true,
    });

    const res = await keyUsageGET(req("/api/key-usage"), undefined, deps(repos));
    expect(res.status).toBe(200);

    const body = KeyUsageResponseSchema.parse(await res.json());
    const byEndpoint = new Map(
      body.calls.map((row) => [`${row.provider} ${row.endpoint}`, row.count]),
    );
    expect(byEndpoint.get("coingecko /coins/markets")).toBe(3);
    expect(byEndpoint.get("coingecko /market_chart")).toBe(1);
    expect(byEndpoint.get("jupiter /swap/v2/order")).toBe(1);
    expect(body.remaining).toBe(499_000);
    // The gate G8 planning projection over the K = 3 watchlist.
    expect(body.projection).toEqual({ perCycle: 75, raw14d: 25_200, withContingency: 37_800 });
  });
});

// ——— rate limiting ———

describe("public route rate limit", () => {
  it("public routes rate limit at 61st request within a minute", async () => {
    const repos = createRepos("memory");
    seedWatchlist(repos);
    const d = deps(repos);
    const request = req("/api/watchlist");

    for (let i = 0; i < 60; i++) {
      const res = await watchlistGET(request, undefined, d);
      expect(res.status).toBe(200);
    }
    const limited = await watchlistGET(request, undefined, d);
    expect(limited.status).toBe(429);
    const body = await errorBody(limited);
    expect(body.error.code).toBe("TOO_MANY_REQUESTS");
    expect(limited.headers.get("retry-after")).not.toBeNull();
  });
});

// ——— GET /api/health/db ———

describe("health db route", () => {
  it("health db reports ok", async () => {
    const repos = createRepos("memory");
    const probe = (): Promise<void> => withLease("health-db-test", 5_000, async () => {});

    const res = await healthGET(req("/api/health/db"), undefined, deps(repos, probe));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; latencyMs: number };
    expect(body.ok).toBe(true);
    expect(body.latencyMs).toBeGreaterThanOrEqual(0);
  });

  it("health db failure is a designed 503", async () => {
    const repos = createRepos("memory");
    const failing = deps(repos, async () => {
      throw new Error("connection refused");
    });

    const res = await healthGET(req("/api/health/db"), undefined, failing);
    expect(res.status).toBe(503);
    expect((await errorBody(res)).error.code).toBe("UPSTREAM_UNAVAILABLE");
  });

  it("health db sits behind the public rate limiter", async () => {
    const repos = createRepos("memory");
    // The 429 shape is pinned by the limiter tests; exhaust the IP bucket
    // through the limiter itself and pin that this route answers through it.
    for (let i = 0; i < PUBLIC_RATE_LIMIT_PER_MIN; i++) {
      rateLimit(req("/api/health/db"), { perMin: PUBLIC_RATE_LIMIT_PER_MIN });
    }
    const res = await healthGET(req("/api/health/db"), undefined, deps(repos));
    expect(res.status).toBe(429);
  });
});

// ——— GET /api/rwas/{id}/cohort ———

describe("cohort route", () => {
  it("cohort serves the frozen cohort with floors and exclusions", async () => {
    const repos = createRepos("memory");
    seedCohort(repos);
    seedIssuerTokens(repos);

    const res = await cohortGET(req(`/api/rwas/${RWA_ID}/cohort`), {
      params: Promise.resolve({ id: RWA_ID }),
    }, deps(repos));
    expect(res.status).toBe(200);

    const body = CohortResponseSchema.parse(await res.json());
    expect(body.cohortHash).toBe(COHORT_HASH);
    expect(body.issuers).toEqual(["coin-a", "coin-b", "coin-c", "coin-d"]);
    // Per-token networks in membership order: present where stored,
    // omitted where the row genuinely carries none or no row exists.
    expect(body.networks).toEqual([
      {
        coinId: "coin-a",
        networks: [
          { network: "solana", address: "So1anaAddres11111111111111111111111111111" },
        ],
      },
      { coinId: "coin-b" },
      { coinId: "coin-c" },
      { coinId: "coin-d" },
    ]);
    const floors = new Map(body.floors.map((floor) => [floor.key, floor.threshold]));
    expect(floors.get("minVolumeUsd")).toBe(10_000);
    expect(floors.get("minBuckets")).toBe(100);
    expect(body.exclusions).toEqual([]);
  });

  it("cohort omits networks entirely when no token rows are stored", async () => {
    const repos = createRepos("memory");
    seedCohort(repos);

    const res = await cohortGET(req(`/api/rwas/${RWA_ID}/cohort`), {
      params: Promise.resolve({ id: RWA_ID }),
    }, deps(repos));
    expect(res.status).toBe(200);
    expect(CohortResponseSchema.parse(await res.json()).networks).toBeUndefined();
  });

  it("cohort without a freeze is a designed 404", async () => {
    const repos = createRepos("memory");
    const res = await cohortGET(req("/api/rwas/none/cohort"), {
      params: Promise.resolve({ id: "none" }),
    }, deps(repos));
    expect(res.status).toBe(404);
  });
});

// ——— GET /api/rwas/{id}/evaluation ———

describe("evaluation route", () => {
  it("evaluation serves status, points, persistence, baseline, score, gate", async () => {
    const repos = createRepos("memory");
    seedCohort(repos);
    seedIssuer(repos);
    seedRwasListCache(repos);
    const claim = seedClaim(repos);
    void repos.watchlist.upsert({
      rwaId: RWA_ID,
      slot: 1,
      status: "claim-detected",
      candidateZ: 3.4,
      lastCycleAt: NOW,
    });
    const hourMs = 3_600_000;
    for (let i = 3; i >= 1; i--) {
      void repos.paths.append({
        cohortHash: COHORT_HASH,
        at: new Date(Date.parse(NOW) - i * hourMs).toISOString(),
        points: [
          {
            issuerId: "issuer-g",
            bucketMs: 0,
            cumulativeReturn: 0.01,
            peerMedianReturn: -0.002,
            divergence: 0.012,
          },
        ],
      });
    }

    const res = await evaluationGET(req(`/api/rwas/${RWA_ID}/evaluation`), {
      params: Promise.resolve({ id: RWA_ID }),
    }, deps(repos));
    expect(res.status).toBe(200);

    const body = EvaluationResponseSchema.parse(await res.json());
    expect(body.status).toBe("VERIFIED");
    expect(body.claimId).toBe(claim.claimId);
    expect(body.cohortHash).toBe(COHORT_HASH);
    expect(body.pathPoints).toHaveLength(3);
    expect(body.persistence).toHaveLength(3);
    expect(body.persistence.every((entry) => entry.sign === "positive")).toBe(true);
    expect(body.persistenceStatus).toEqual({ count: 3, ok: true });
    expect(body.baseline).toEqual({ medianDivergence: 0.002, mad: 0.001 });
    expect(body.score).toEqual({
      robustScore: 3.4,
      excessDivergence: excessDivergence(0.012, 0.002),
    });
    expect(body.gate).toEqual({ status: "VERIFIED" });
  });

  it("unevaluated member serves the stored row state", async () => {
    const repos = createRepos("memory");
    void repos.watchlist.upsert({
      rwaId: "rwa-3",
      slot: 3,
      status: "blocked",
      blockedReason: "RATE_LIMITED",
    });

    const res = await evaluationGET(req("/api/rwas/rwa-3/evaluation"), {
      params: Promise.resolve({ id: "rwa-3" }),
    }, deps(repos));
    expect(res.status).toBe(200);
    const body = EvaluationResponseSchema.parse(await res.json());
    expect(body.status).toBe("RATE_LIMITED");
    expect(body.gate?.status).toBe("RATE_LIMITED");
    expect(body.pathPoints).toEqual([]);
  });

  it("unknown member is a designed 404", async () => {
    const repos = createRepos("memory");
    const res = await evaluationGET(req("/api/rwas/none/evaluation"), {
      params: Promise.resolve({ id: "none" }),
    }, deps(repos));
    expect(res.status).toBe(404);
  });
});

// ——— GET /api/rwas ———

describe("rwas route", () => {
  it("rwas serves the cached canonical list with cache metadata", async () => {
    const repos = createRepos("memory");
    seedRwasListCache(repos);

    const res = await rwasGET(req("/api/rwas"), undefined, deps(repos));
    expect(res.status).toBe(200);

    const body = RwasResponseSchema.parse(await res.json());
    expect(body.rwas).toEqual([
      { id: RWA_ID, symbol: "GOLD", name: "Gold", assetType: "commodity" },
      { id: "test-silver", symbol: "SILV", name: "Silver", assetType: "commodity" },
    ]);
    expect(body.fetchedAt).toBe(NOW);
    expect(body.cacheStatus).toBe("CACHED");
  });

  it("rwas without any discovery serves an honest empty list", async () => {
    const repos = createRepos("memory");
    const res = await rwasGET(req("/api/rwas"), undefined, deps(repos));
    expect(res.status).toBe(200);
    const body = RwasResponseSchema.parse(await res.json());
    expect(body.rwas).toEqual([]);
    expect(body.fetchedAt).toBeUndefined();
  });
});

// ——— GET /api/publications/{claimId} ———

describe("publications route", () => {
  it("publications serve latest publication state", async () => {
    const repos = createRepos("memory");
    seedClaim(repos);
    void repos.publications.insert({
      claimId: "claim_test_1",
      version: 1,
      createdAt: NOW,
      createdBy: "editor",
      reviewStatus: "PUBLISHED_PINNED",
      canonicalHtml: "<article>claim</article>",
      evidenceBundleHash: "cc".repeat(8),
      embedKind: "card",
    });

    const res = await publicationsGET(req("/api/publications/claim_test_1"), {
      params: Promise.resolve({ claimId: "claim_test_1" }),
    }, deps(repos));
    expect(res.status).toBe(200);

    const body = PublicationsResponseSchema.parse(await res.json());
    expect(body.latest?.version).toBe(1);
    expect(body.latest?.reviewStatus).toBe("PUBLISHED_PINNED");
    expect(body.latest?.canonicalUrl).toBe("/claims/claim_test_1");
  });

  it("unpublished claim serves latest null and unknown claim 404s", async () => {
    const repos = createRepos("memory");
    seedClaim(repos);

    const res = await publicationsGET(req("/api/publications/claim_test_1"), {
      params: Promise.resolve({ claimId: "claim_test_1" }),
    }, deps(repos));
    expect(res.status).toBe(200);
    expect(PublicationsResponseSchema.parse(await res.json()).latest).toBeNull();

    const missing = await publicationsGET(req("/api/publications/nope"), {
      params: Promise.resolve({ claimId: "nope" }),
    }, deps(repos));
    expect(missing.status).toBe(404);
  });
});
