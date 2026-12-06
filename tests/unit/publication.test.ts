// @vitest-environment node
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { GET as evidenceGET } from "@/app/api/evidence/[claimId]/route";
import { POST as approvePOST } from "@/app/api/editor/claims/[id]/approve/route";
import { POST as loginPOST } from "@/app/api/editor/login/route";
import { POST as pinPOST } from "@/app/api/editor/publications/[id]/pin/route";
import { exportEvidence, type PublishedBundleRow } from "../../scripts/export-evidence";
import { canonicalBundleHash, type EvidenceBundleInput, type EvidenceBundleV1 } from "@/lib/evidence/bundle";
import { FORMULA_VERSION } from "@/lib/cohort/freeze";
import { drizzle } from "drizzle-orm/postgres-js";
import { createClient } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { claimEditionsByClaimIdQuery } from "@/lib/repositories/drizzle";
import { publishPort, type EditorApiDeps } from "@/lib/editor/port";
import { renderClaimSentence } from "@/lib/prose/templates";
import {
  editorialReviewerName,
  NoPublicationHeadError,
  NotNewEvaluationError,
  PinnedImmutableError,
  PUBLISHED_LATEST_VERIFIED,
  PUBLISHED_PINNED,
  publishClaim,
  readReviewerRoster,
  ReviewerNotNamedError,
  StaleCacheEvaluationError,
  type PublishDeps,
  type ReviewerRoster,
} from "@/lib/pipeline/publish";
import type { ClaimCandidate } from "@/lib/pipeline/evaluate";
import { weekStartOf } from "@/lib/pipeline/watchlist";
import { resetRateLimits } from "@/lib/api/rate-limit";
import {
  createRepos,
  type ClaimInsert,
  type Publication,
  type Repos,
} from "@/lib/repositories/types";
import type { MintCheck } from "@/lib/solana";
import type { BucketSeries, PricePoint } from "@/lib/formula/path";
import { buildBuckets } from "@/lib/formula/path";
import { CSRF_COOKIE, CSRF_HEADER, SESSION_COOKIE, type EditorCookieStore } from "@/lib/session";

// The publication service (plan Task 29): §9.3 state machine over immutable
// publication versions, hash-chained evidence bundles, the claim_editions
// composition row, the §11.1 evidence route, and the repo-committed export
// copies. Handlers run against seeded memory repositories — never a live
// service; the G7 roster gate uses the committed roster or an injected one.

const SECRET = "e".repeat(40);
const PASSWORD = "edit0r-password-2026";
const BASE_URL = "https://claimflow.rectorspace.com";
const CLAIM_ID = "claim_fixture-001";

const HOUR_MS = 3_600_000;
const BASE = Date.parse("2026-12-01T00:00:00.000Z");
const RUN_AT = BASE + 7 * HOUR_MS; // the evaluation instant the fixture run completed
const TARGET_COIN = "coin-target";
const TARGET_ISSUER = "iss-target";

const ISSUER_TOKENS = [
  {
    coinId: TARGET_COIN,
    issuerId: TARGET_ISSUER,
    solanaAddress: "TgtM1111111111111111111111111111111111111",
  },
  { coinId: "coin-alpha", issuerId: "iss-alpha" },
  { coinId: "coin-beta", issuerId: "iss-beta" },
  { coinId: "coin-gamma", issuerId: "iss-gamma" },
] as const;

const PRICES: Record<string, number[]> = {
  [TARGET_COIN]: [40, 40.5, 41, 40.5, 41, 41.5, 42, 50],
  "coin-alpha": [100, 100.5, 101, 100.5, 101, 101.5, 102, 102],
  "coin-beta": [50, 50.25, 50, 50.5, 50.25, 50, 50.5, 50.25],
  "coin-gamma": [200, 199, 201, 200, 202, 201, 203, 202],
};

const PERSISTENCE = [
  { snapshotAt: "2026-12-01T06:46:00.000Z", divergence: 0.15 },
  { snapshotAt: "2026-12-01T06:52:00.000Z", divergence: 0.16 },
  { snapshotAt: "2026-12-01T06:58:00.000Z", divergence: 0.17 },
];

const QUOTE_CHECK = {
  outUsdValue: 49.9,
  priceImpact: 0.0012,
  feeBps: 10,
  routePlanSummary: "2 hops",
  quoteFetchedAt: new Date(RUN_AT).toISOString(),
  tolerance: 0.05,
  difference: 0.002,
};

const MINT_CHECK: MintCheck = {
  mint: ISSUER_TOKENS[0].solanaAddress,
  ownerProgram: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
  decimals: 6,
  supplyRaw: "1000000000000",
  supplyUi: "1000000",
  accountSlot: 26_500_000,
  supplySlot: 26_500_001,
  rpcUrlLabel: "fixture-rpc",
  status: "OK",
};

const CORPORATE_ACTION = [
  {
    id: "00000000-0000-4000-8000-000000000002",
    issuerId: TARGET_ISSUER,
    currentMultiplier: 1,
    pendingMultiplier: null,
    activationDateTime: null,
    sourceUrl: "https://fixtures.example.com/corporate-action",
    fetchedAt: new Date(RUN_AT).toISOString(),
    status: "OK",
    notes: "",
  },
];

function sourceCallRow(overrides?: Partial<{ fetchedAt: string; cacheStatus: "LIVE" | "CACHED" | "STALE_CACHE" }>) {
  const at = overrides?.fetchedAt ?? new Date(RUN_AT).toISOString();
  return {
    id: randomUUID(),
    provider: "coingecko",
    endpoint: "/coins/{id}/market_chart",
    sanitizedParams: { id: TARGET_COIN, vs_currency: "usd", days: "7" },
    requestId: `req-${randomUUID().slice(0, 8)}`,
    fetchedAt: at,
    httpStatus: 200,
    responseHash: "sha256-fixture-response",
    cacheStatus: overrides?.cacheStatus ?? ("LIVE" as const),
    rateHeaders: { "x-ratelimit-remaining": "19" },
    claimId: null,
  };
}

function fixtureSeries(): BucketSeries {
  const perIssuer = new Map<string, PricePoint[]>();
  for (const [coinId, prices] of Object.entries(PRICES)) {
    perIssuer.set(
      coinId,
      prices.map((priceUsd, i) => ({
        coinId,
        bucketMs: BASE + i * HOUR_MS,
        priceUsd,
        sourceHash: "sha256-fixture-chart",
      })),
    );
  }
  return buildBuckets(perIssuer);
}

function fixtureClaim(claimId = CLAIM_ID, at = RUN_AT): ClaimCandidate {
  const asOf = new Date(at).toISOString();
  const headline = {
    currentDivergence: 0.012,
    medianDivergence: 0.002,
    mad: 0.001,
    robustScore: 3.4,
  };
  return {
    claimId,
    canonicalId: "rwa-fixture-001",
    issuerId: TARGET_ISSUER,
    issuerName: "Fixture Target Ltd",
    rwaName: "Fixture RWA",
    peerCount: 3,
    formulaVersion: FORMULA_VERSION,
    cohortHash: "cohorthash-fixture-001",
    baseHour: BASE,
    asOf,
    completedAt: asOf,
    sign: "positive",
    ...headline,
    persistenceCount: 3,
    evidenceGrade: "B",
    status: "VERIFIED",
    counterarguments: [],
    claimSentence: renderClaimSentence({
      asOf,
      issuerName: "Fixture Target Ltd",
      divergence: headline.currentDivergence,
      peerCount: 3,
      rwaName: "Fixture RWA",
      robustScore: headline.robustScore,
      persistenceCount: 3,
    }),
  };
}

/** The evaluation context the publisher builds the bundle from. `at` moves
 * the whole run (asOf/completedAt/fetchedAt) so a "new evaluation" is a
 * one-argument change. */
function fixtureContext(at = RUN_AT, claimId = CLAIM_ID): EvidenceBundleInput {
  const fetchedAt = new Date(at).toISOString();
  return {
    claim: fixtureClaim(claimId, at),
    cohort: {
      targetIssuerId: TARGET_ISSUER,
      issuerTokenIds: ISSUER_TOKENS.map((token) => ({ ...token })),
      exclusions: [{ issuerId: "iss-delta", reason: "NOT_APPROVED" }],
    },
    series: fixtureSeries(),
    persistence: PERSISTENCE,
    sourceCalls: [sourceCallRow({ fetchedAt })],
    quoteCheck: { ...QUOTE_CHECK, quoteFetchedAt: fetchedAt },
    mintCheck: MINT_CHECK,
    corporateAction: CORPORATE_ACTION,
  };
}

function seedClaim(repos: Repos, candidate = fixtureContext().claim): void {
  const row: ClaimInsert = {
    claimId: candidate.claimId,
    canonicalId: candidate.canonicalId,
    issuerId: candidate.issuerId,
    formulaVersion: candidate.formulaVersion,
    cohortHash: candidate.cohortHash,
    baseHour: candidate.baseHour,
    asOf: candidate.asOf,
    completedAt: candidate.completedAt,
    sign: candidate.sign,
    currentDivergence: candidate.currentDivergence,
    medianDivergence: candidate.medianDivergence,
    mad: candidate.mad,
    robustScore: candidate.robustScore,
    persistenceCount: candidate.persistenceCount,
    evidenceGrade: candidate.evidenceGrade,
    status: candidate.status,
    counterarguments: candidate.counterarguments,
  };
  void repos.claims.insert(row);
}

function publishDeps(
  repos: Repos,
  context: EvidenceBundleInput,
  opts?: { roster?: ReviewerRoster; now?: Date },
): PublishDeps {
  const roster = opts?.roster;
  const now = opts?.now;
  const deps: PublishDeps = { repos, evaluation: async () => context };
  if (roster !== undefined) deps.roster = () => roster;
  if (now !== undefined) deps.now = () => now;
  return deps;
}

function committedReviewer(): string {
  return editorialReviewerName(readReviewerRoster());
}

function emptyEditorialRoster(): ReviewerRoster {
  return {
    reviewers: [
      { role: "arithmetic", name: "internal second reviewer" },
      { role: "editorial", name: "   " },
    ],
  };
}

// ——— editor route helpers (the §11.2 session + CSRF dance) ———

function makeJar(): EditorCookieStore {
  const values = new Map<string, string>();
  return {
    get(name) {
      const value = values.get(name);
      return value === undefined ? undefined : { name, value };
    },
    set(name, value) {
      values.set(name, value);
    },
  };
}

function editorRequest(route: string, init: { body?: unknown; jar?: EditorCookieStore }): Request {
  const headers = new Headers({ "content-type": "application/json" });
  const jar = init.jar;
  if (jar !== undefined) {
    const pairs = [SESSION_COOKIE, CSRF_COOKIE]
      .map((name) => ({ name, value: jar.get(name)?.value }))
      .filter((pair): pair is { name: string; value: string } => pair.value !== undefined)
      .map((pair) => `${pair.name}=${pair.value}`);
    if (pairs.length > 0) headers.set("cookie", pairs.join("; "));
    headers.set(CSRF_HEADER, jar.get(CSRF_COOKIE)?.value ?? "");
  }
  return new Request(`http://localhost${route}`, {
    method: "POST",
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
}

function editorDeps(repos: Repos, jar: EditorCookieStore, context: EvidenceBundleInput): EditorApiDeps {
  return {
    repos,
    healthProbe: async () => {},
    // The real publication service behind the port — no stub (plan Task 29
    // route-level wiring: "stub port swapped for the real one").
    publish: publishPort(publishDeps(repos, context)),
    editorialReviewer: async () => committedReviewer(),
    cookieStore: jar,
  };
}

beforeEach(() => {
  process.env.EDITOR_SESSION_SECRET = SECRET;
  process.env.EDITOR_PASSWORD = PASSWORD;
  process.env.PUBLIC_BASE_URL = BASE_URL;
  resetRateLimits();
});

afterEach(async () => {
  delete process.env.EDITOR_SESSION_SECRET;
  delete process.env.EDITOR_PASSWORD;
  delete process.env.PUBLIC_BASE_URL;
});

// ——— §9.3 state machine ———

describe("pinned publication", () => {
  it("pinned publication is byte-for-byte immutable", async () => {
    const repos = createRepos("memory");
    seedClaim(repos);
    const context = fixtureContext();

    // The §11.2 flow: approve publishes the head, pin seals it.
    const published = await publishClaim(
      CLAIM_ID,
      "latest-verified",
      committedReviewer(),
      publishDeps(repos, context),
    );
    const pinned = await publishClaim(CLAIM_ID, "pinned", committedReviewer(), publishDeps(repos, context));
    expect(pinned.version).toBe(2);
    expect(pinned.reviewStatus).toBe(PUBLISHED_PINNED);
    expect(pinned.createdBy).toBe(committedReviewer());

    // The seal keeps the published content's exact bytes.
    expect(pinned.canonicalHtml).toBe(published.canonicalHtml);
    expect(pinned.evidenceBundleHash).toBe(published.evidenceBundleHash);

    // A second pin attempt throws; the stored row keeps its exact bytes.
    await expect(
      publishClaim(CLAIM_ID, "pinned", committedReviewer(), publishDeps(repos, context)),
    ).rejects.toBeInstanceOf(PinnedImmutableError);

    const stored = await repos.publications.latestByClaimId(CLAIM_ID);
    expect(stored?.id).toBe(pinned.id);
    expect(stored?.canonicalHtml).toBe(pinned.canonicalHtml);
    expect(stored?.evidenceBundleHash).toBe(pinned.evidenceBundleHash);
    expect(stored?.createdAt).toBe(pinned.createdAt);

    // Pinning a claim that was never approved is a designed rejection —
    // the originality gate is the approve route, so no publish bypasses it.
    const unapproved = createRepos("memory");
    seedClaim(unapproved);
    await expect(
      publishClaim(CLAIM_ID, "pinned", committedReviewer(), publishDeps(unapproved, context)),
    ).rejects.toBeInstanceOf(NoPublicationHeadError);
    expect(await unapproved.publications.latestByClaimId(CLAIM_ID)).toBeNull();

    // And there is no mutation path at all: the repository exposes no
    // update/delete — stored canonical HTML cannot be rewritten via it.
    expect(Object.keys(repos.publications).sort()).toEqual(["insert", "latestByClaimId"]);
  });
});

describe("latest-verified versioning", () => {
  it("latest verified gains a version only from a new verified evaluation", async () => {
    const repos = createRepos("memory");
    seedClaim(repos);

    // A cache-refresh-backed attempt is rejected whole: nothing stored.
    const staleContext = fixtureContext();
    staleContext.sourceCalls = [
      sourceCallRow({ cacheStatus: "STALE_CACHE" }),
      ...staleContext.sourceCalls,
    ];
    await expect(
      publishClaim(CLAIM_ID, "latest-verified", committedReviewer(), publishDeps(repos, staleContext)),
    ).rejects.toBeInstanceOf(StaleCacheEvaluationError);
    expect(await repos.publications.latestByClaimId(CLAIM_ID)).toBeNull();

    // First publication of a live VERIFIED evaluation: version 1, and the
    // claim's one and only publication.
    const context = fixtureContext();
    const first = await publishClaim(
      CLAIM_ID,
      "latest-verified",
      committedReviewer(),
      publishDeps(repos, context, { now: new Date("2026-12-01T08:00:00.000Z") }),
    );
    expect(first.version).toBe(1);
    expect(first.reviewStatus).toBe(PUBLISHED_LATEST_VERIFIED);

    // Republishing the same claim is rejected — publication is one per
    // claim id (a new VERIFIED evaluation mints a new claimId; a cache
    // refresh never republishes) — even when the context carries a later
    // asOf. No version is gained and the stored bundle is untouched.
    await expect(
      publishClaim(
        CLAIM_ID,
        "latest-verified",
        committedReviewer(),
        publishDeps(repos, fixtureContext(RUN_AT + HOUR_MS)),
      ),
    ).rejects.toBeInstanceOf(NotNewEvaluationError);
    const headRow = await repos.publications.latestByClaimId(CLAIM_ID);
    expect(headRow?.version).toBe(1);
    expect(headRow?.id).toBe(first.id);

    const head = await repos.evidence.getByClaimId(CLAIM_ID);
    expect(head).not.toBeNull();
    const bundle = head?.bundleJson as EvidenceBundleV1;
    expect(bundle.claim.asOf).toBe(new Date(RUN_AT).toISOString());
    expect(bundle.bundleHash).toBe(first.evidenceBundleHash);
  });
});

describe("superseded publications", () => {
  it("superseded publications are linked never deleted", async () => {
    const repos = createRepos("memory");
    seedClaim(repos);

    // The §11.2 flow: approve publishes the head, pin seals it — the seal
    // is a new publication row with the published bytes verbatim and the
    // SAME bundle hash (no new content).
    const published = await publishClaim(
      CLAIM_ID,
      "latest-verified",
      committedReviewer(),
      publishDeps(repos, fixtureContext(), { now: new Date("2026-12-01T08:00:00.000Z") }),
    );
    const pinned = await publishClaim(CLAIM_ID, "pinned", committedReviewer(), publishDeps(repos, fixtureContext()));

    expect(pinned.version).toBe(2);
    expect(pinned.reviewStatus).toBe(PUBLISHED_PINNED);
    expect(pinned.canonicalHtml).toBe(published.canonicalHtml);
    expect(pinned.evidenceBundleHash).toBe(published.evidenceBundleHash);

    // Both composition rows still exist, one per publication version — the
    // superseded version is linked, never deleted — and come back oldest
    // first (the published row predates the seal).
    const editions = await repos.claimEditions.byClaimId(CLAIM_ID);
    expect(editions.map((row) => row.publicationId)).toEqual([published.id, pinned.id]);
    const publishedRow = editions[0];
    expect(publishedRow?.evidenceBundleHash).toBe(published.evidenceBundleHash);

    // And the pinned head serves the same stored bundle — one bundle per
    // claim, so the claim-addressed evidence URL never changes content.
    const stored = await repos.evidence.getByClaimId(CLAIM_ID);
    expect(stored?.bundleHash).toBe(published.evidenceBundleHash);
  });

  it("composition rows come back oldest-first regardless of insertion order", async () => {
    // The §7 contract is byClaimId ordered oldest first; the composition
    // row carries no timestamp, so the key is the linked publication's
    // createdAt, then version. Rows land here out of order on purpose —
    // insertion order must not leak through (the drizzle backend joins
    // publications for the same key).
    const repos = createRepos("memory");
    const early = { ...publicationRow("2026-12-01T08:00:00.000Z", 1) };
    const late = { ...publicationRow("2026-12-01T09:00:00.000Z", 2) };
    await repos.publications.insert(early);
    await repos.publications.insert(late);
    await repos.claimEditions.put(compositionRow(CLAIM_ID, late)); // newer first
    await repos.claimEditions.put(compositionRow(CLAIM_ID, early));

    const editions = await repos.claimEditions.byClaimId(CLAIM_ID);
    expect(editions.map((row) => row.publicationId)).toEqual([early.id, late.id]);
    expect(editions[0]?.editionId).toBe("2026-11-30"); // Monday of that week
    expect(editions[1]?.editionId).toBe("2026-11-30");
  });

  it("byClaimId join SQL is type-homogeneous (text = text, not text = uuid)", () => {
    // publications.id is a uuid column and claim_editions.publication_id
    // is text; Postgres has no text = uuid operator, so the join must cast
    // the uuid side to text. The cast of record lives in the exported
    // builder (src/lib/repositories/drizzle.ts) — this pins the generated
    // SQL offline (a live-DB boundary check rides the next boundary gate).
    const db = drizzle(createClient("postgres://offline:offline@localhost:5432/offline"), { schema });
    const { sql } = claimEditionsByClaimIdQuery(db, CLAIM_ID).toSQL();
    expect(sql).toContain('= "publications"."id"::text');
    expect(sql).toContain('"claim_editions"."publication_id" = "publications"."id"::text');
    // The ordering key is the linked publication's time, then version.
    expect(sql).toContain('order by "publications"."created_at" asc, "publications"."version" asc');
  });
});

/** A minimal publication row at a fixed instant and version. */
function publicationRow(createdAt: string, version: number): Publication {
  return {
    id: randomUUID(),
    claimId: CLAIM_ID,
    version,
    createdAt,
    createdBy: committedReviewer(),
    reviewStatus: PUBLISHED_LATEST_VERIFIED,
    canonicalHtml: `<p>${version}</p>`,
    evidenceBundleHash: "ab".repeat(32),
    embedKind: "claim",
  };
}

/** The composition row the publisher writes for a publication. */
function compositionRow(claimId: string, publication: Publication) {
  return {
    claimId,
    publicationId: publication.id,
    editionId: weekStartOf(new Date(publication.createdAt)),
    evidenceBundleHash: publication.evidenceBundleHash,
    canonicalUrl: `${BASE_URL}/claims/${claimId}`,
  };
}

// ——— reviewer gate ———

describe("reviewer gate", () => {
  it("publish without a named editorial reviewer is rejected", async () => {
    const repos = createRepos("memory");
    seedClaim(repos);
    const deps = publishDeps(repos, fixtureContext(), { roster: emptyEditorialRoster() });

    await expect(publishClaim(CLAIM_ID, "pinned", "Anyone", deps)).rejects.toBeInstanceOf(
      ReviewerNotNamedError,
    );
    await expect(publishClaim(CLAIM_ID, "latest-verified", "Anyone", deps)).rejects.toThrow(
      /no reviewer, no publication/i,
    );

    // The failed attempts wrote nothing — no half-published state.
    expect(await repos.publications.latestByClaimId(CLAIM_ID)).toBeNull();
    expect(await repos.evidence.getByClaimId(CLAIM_ID)).toBeNull();
    expect(await repos.claimEditions.byClaimId(CLAIM_ID)).toEqual([]);
  });
});

// ——— composition row ———

describe("claim editions composition", () => {
  it("claim editions composition row is written with the canonical url", async () => {
    const repos = createRepos("memory");
    seedClaim(repos);
    const now = new Date("2026-12-08T10:00:00.000Z"); // a Tuesday

    const publication = await publishClaim(
      CLAIM_ID,
      "latest-verified",
      committedReviewer(),
      publishDeps(repos, fixtureContext(), { now }),
    );

    const rows = await repos.claimEditions.byClaimId(CLAIM_ID);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.claimId).toBe(CLAIM_ID);
    expect(rows[0]?.publicationId).toBe(publication.id);
    expect(rows[0]?.editionId).toBe(weekStartOf(now));
    expect(rows[0]?.evidenceBundleHash).toBe(publication.evidenceBundleHash);
    expect(rows[0]?.canonicalUrl).toBe(`${BASE_URL}/claims/${CLAIM_ID}`);
  });
});

// ——— evidence route ———

describe("evidence route", () => {
  const EMBED_CSP =
    "default-src 'none'; img-src 'self'; style-src 'self'; script-src 'none'; connect-src 'none'; frame-ancestors *";

  it("evidence route serves the stored bundle with immutable cache headers", async () => {
    const repos = createRepos("memory");
    seedClaim(repos);
    const publication = await publishClaim(
      CLAIM_ID,
      "latest-verified",
      committedReviewer(),
      publishDeps(repos, fixtureContext()),
    );

    const res = await evidenceGET(
      new Request(`http://localhost/api/evidence/${CLAIM_ID}`),
      { params: Promise.resolve({ claimId: CLAIM_ID }) },
      { repos, healthProbe: async () => {} },
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    expect(res.headers.get("content-security-policy")).toBe(EMBED_CSP);
    expect(res.headers.get("content-type")).toContain("application/json");

    const body = (await res.json()) as EvidenceBundleV1;
    expect(body.schemaVersion).toBe("1");
    expect(body.bundleHash).toBe(publication.evidenceBundleHash);
    expect(canonicalBundleHash(body)).toBe(publication.evidenceBundleHash);
  });

  it("evidence route 404 is a designed JSON error", async () => {
    const repos = createRepos("memory");
    const res = await evidenceGET(
      new Request("http://localhost/api/evidence/claim_unknown"),
      { params: Promise.resolve({ claimId: "claim_unknown" }) },
      { repos, healthProbe: async () => {} },
    );
    expect(res.status).toBe(404);
    const body = (await res.json()) as { error: { code: string; message: string } };
    expect(body.error.code).toBe("NOT_FOUND");
    expect(body.error.message.length).toBeGreaterThan(0);
  });
});

// ——— export script ———

describe("export script", () => {
  it("export script writes hash-matching committed copies", async () => {
    const repos = createRepos("memory");
    seedClaim(repos);
    const publication = await publishClaim(
      CLAIM_ID,
      "latest-verified",
      committedReviewer(),
      publishDeps(repos, fixtureContext()),
    );
    const stored = await repos.evidence.getByClaimId(CLAIM_ID);
    const rows: PublishedBundleRow[] = [
      {
        claimId: CLAIM_ID,
        bundleJson: stored?.bundleJson as EvidenceBundleV1,
        bundleHash: publication.evidenceBundleHash,
      },
    ];

    const dir = await mkdtemp(path.join(tmpdir(), "claimflow-export-"));
    try {
      const written = await exportEvidence(async () => rows, dir);
      expect(written).toEqual([path.join(dir, `${CLAIM_ID}.json`)]);
      const parsed = JSON.parse(await readFile(written[0] ?? "", "utf8")) as EvidenceBundleV1;
      expect(parsed.claim.claimId).toBe(CLAIM_ID);
      expect(parsed.bundleHash).toBe(publication.evidenceBundleHash);
      expect(canonicalBundleHash(parsed)).toBe(publication.evidenceBundleHash);

      // A row whose stored hash does not match its bundle bytes fails loud.
      await expect(
        exportEvidence(
          async () => [{ ...rows[0]!, bundleHash: "0".repeat(64) }],
          dir,
        ),
      ).rejects.toThrow(/refusing to export/);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

// ——— route-level wiring ———

describe("approve route with the real publication port", () => {
  it("approve publishes latest verified and records the reviewer", async () => {
    const repos = createRepos("memory");
    const jar = makeJar();
    seedClaim(repos);

    const deps = editorDeps(repos, jar, fixtureContext());
    expect((await loginPOST(editorRequest("/api/editor/login", { body: { password: PASSWORD }, jar }), undefined, deps)).status).toBe(200);

    const res = await approvePOST(
      editorRequest(`/api/editor/claims/${CLAIM_ID}/approve`, { body: { answers: [2, 2, 2, 2, 2] }, jar }),
      { params: Promise.resolve({ id: CLAIM_ID }) },
      deps,
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { publication: { createdBy: string; reviewStatus: string; evidenceBundleHash: string } };
    expect(body.publication.createdBy).toBe(committedReviewer());
    expect(body.publication.reviewStatus).toBe(PUBLISHED_LATEST_VERIFIED);

    // The whole publication act landed: bundle + composition row + audit.
    const stored = await repos.evidence.getByClaimId(CLAIM_ID);
    expect(stored?.bundleHash).toBe(body.publication.evidenceBundleHash);
    const editions = await repos.claimEditions.byClaimId(CLAIM_ID);
    expect(editions).toHaveLength(1);
    expect(editions[0]?.canonicalUrl).toBe(`${BASE_URL}/claims/${CLAIM_ID}`);
  });

  it("approve then pin seals the head byte-for-byte and records the reviewer", async () => {
    const repos = createRepos("memory");
    const jar = makeJar();
    seedClaim(repos);

    const deps = editorDeps(repos, jar, fixtureContext());
    await loginPOST(editorRequest("/api/editor/login", { body: { password: PASSWORD }, jar }), undefined, deps);
    const approved = await approvePOST(
      editorRequest(`/api/editor/claims/${CLAIM_ID}/approve`, { body: { answers: [2, 2, 2, 2, 2] }, jar }),
      { params: Promise.resolve({ id: CLAIM_ID }) },
      deps,
    );
    const approvedBody = (await approved.json()) as { publication: Publication };
    const publishedPublication = approvedBody.publication;

    // The rubric passed upstream; the pin seals the published head.
    const res = await pinPOST(
      editorRequest(`/api/editor/publications/${CLAIM_ID}/pin`, { jar }),
      { params: Promise.resolve({ id: CLAIM_ID }) },
      deps,
    );
    expect(res.status).toBe(200);
    const { publication: pinned } = (await res.json()) as { publication: Publication };
    expect(pinned.reviewStatus).toBe(PUBLISHED_PINNED);
    expect(pinned.version).toBe(2);
    expect(pinned.createdBy).toBe(committedReviewer());
    expect(pinned.canonicalHtml).toBe(publishedPublication.canonicalHtml);
    expect(pinned.evidenceBundleHash).toBe(publishedPublication.evidenceBundleHash);

    // The head is the pinned row; the evidence URL still serves the same
    // bundle bytes.
    const head = await repos.publications.latestByClaimId(CLAIM_ID);
    expect(head?.id).toBe(pinned.id);
    const stored = await repos.evidence.getByClaimId(CLAIM_ID);
    expect(stored?.bundleHash).toBe(publishedPublication.evidenceBundleHash);
    expect(await repos.claimEditions.byClaimId(CLAIM_ID)).toHaveLength(2);
  });

  it("pin without approve is a designed 404 — no publish bypasses the rubric", async () => {
    const repos = createRepos("memory");
    const jar = makeJar();
    seedClaim(repos);

    const deps = editorDeps(repos, jar, fixtureContext());
    await loginPOST(editorRequest("/api/editor/login", { body: { password: PASSWORD }, jar }), undefined, deps);

    const res = await pinPOST(
      editorRequest(`/api/editor/publications/${CLAIM_ID}/pin`, { jar }),
      { params: Promise.resolve({ id: CLAIM_ID }) },
      deps,
    );
    expect(res.status).toBe(404);
    const body = (await res.json()) as { error: { code: string; message: string } };
    expect(body.error.code).toBe("NOT_FOUND");
    expect(await repos.publications.latestByClaimId(CLAIM_ID)).toBeNull();
    expect(await repos.evidence.getByClaimId(CLAIM_ID)).toBeNull();
    expect(await repos.claimEditions.byClaimId(CLAIM_ID)).toEqual([]);
  });
});
