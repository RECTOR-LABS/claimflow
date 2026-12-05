// @vitest-environment node
import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { POST as approvePOST } from "@/app/api/editor/claims/[id]/approve/route";
import { POST as rejectPOST } from "@/app/api/editor/claims/[id]/reject/route";
import { POST as cohortRatifyPOST } from "@/app/api/editor/cohort/ratify/route";
import { POST as editionApprovePOST } from "@/app/api/editor/editions/[week]/approve/route";
import { PATCH as prosePATCH } from "@/app/api/editor/editions/[week]/prose/route";
import { POST as loginPOST } from "@/app/api/editor/login/route";
import { GET as originalityGET } from "@/app/api/editor/originality/[claimId]/route";
import { POST as pinPOST } from "@/app/api/editor/publications/[id]/pin/route";
import { POST as termsReviewPOST } from "@/app/api/editor/issuer/terms-review/route";
import { POST as watchlistRatifyPOST } from "@/app/api/editor/watchlist/ratify/route";
import { FORMULA_VERSION, freezeCohort } from "@/lib/cohort/freeze";
import { issueCsrfToken } from "@/lib/csrf";
import type { EditorApiDeps, PublishPort } from "@/lib/editor/port";
import {
  createRepos,
  nowIso,
  type AuditEventInsert,
  type ClaimInsert,
  type EditionInsert,
  type Publication,
  type Repos,
} from "@/lib/repositories/types";
import { CSRF_COOKIE, CSRF_HEADER, SESSION_COOKIE, requireEditor, type EditorCookieStore } from "@/lib/session";

// The §11.2 editor API (plan Task 17): session + CSRF guard every mutating
// route, every mutation appends an AuditEvent, and the server owns every
// value the editor must never author (the rubric total, the publication
// fields). Handlers run against seeded memory repositories and a
// map-backed cookie jar — never a live service; the publish port is the
// Task 29 seam, stubbed here with its real contract.

const SECRET = "e".repeat(40);
const PASSWORD = "edit0r-password-2026";
const EDITOR_NAME = "Reviewer Ada";
const BASE_URL = "https://claimflow.rectorspace.com";
const CLAIM_ID = "claim_gold_1";
const WEEK = "2026-12-07";

beforeEach(() => {
  process.env.EDITOR_SESSION_SECRET = SECRET;
  process.env.EDITOR_PASSWORD = PASSWORD;
  process.env.PUBLIC_BASE_URL = BASE_URL;
});

afterEach(() => {
  delete process.env.EDITOR_SESSION_SECRET;
  delete process.env.EDITOR_PASSWORD;
  delete process.env.PUBLIC_BASE_URL;
});

// ——— test infrastructure ———

/** Map-backed iron-session cookie store (same get/set surface as Next's). */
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

type EditorRequestInit = {
  method?: string;
  body?: unknown;
  jar?: EditorCookieStore;
  /** "correct" echoes the jar's cf_csrf; "wrong"/"omit" break the pair. */
  csrf?: "correct" | "wrong" | "omit";
};

/**
 * A request carrying the jar's cookies (assertCsrf reads the header) and
 * the matching x-csrf-token header per the init.
 */
function editorRequest(path: string, init: EditorRequestInit = {}): Request {
  const headers = new Headers({ "content-type": "application/json" });
  const jar = init.jar;
  if (jar !== undefined) {
    const pairs = [SESSION_COOKIE, CSRF_COOKIE]
      .map((name) => ({ name, value: jar.get(name)?.value }))
      .filter((pair): pair is { name: string; value: string } => pair.value !== undefined)
      .map((pair) => `${pair.name}=${pair.value}`);
    if (pairs.length > 0) headers.set("cookie", pairs.join("; "));
    if (init.csrf !== "omit") {
      const token =
        init.csrf === "wrong" ? "tampered-token" : (jar.get(CSRF_COOKIE)?.value ?? "");
      headers.set(CSRF_HEADER, token);
    }
  }
  return new Request(`http://localhost${path}`, {
    method: init.method ?? "POST",
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
}

type PublishCall = { mode: "latest-verified" | "pinned"; claimId: string; editor: string };
type StubPublish = PublishPort & { calls: PublishCall[] };

/**
 * The port seam with its real contract: record the call and store the
 * publication the way Task 29's service will — the roster reviewer lands
 * in `createdBy`.
 */
function stubPublish(repos: Repos): StubPublish {
  const calls: PublishCall[] = [];
  const record = async (
    claimId: string,
    editor: string,
    reviewStatus: Publication["reviewStatus"],
  ): Promise<Publication> => {
    const publication: Publication = {
      id: randomUUID(),
      claimId,
      version: 1,
      createdAt: nowIso(),
      createdBy: editor,
      reviewStatus,
      canonicalHtml: "<p>The path difference persisted across snapshots.</p>",
      evidenceBundleHash: "ab".repeat(8),
      embedKind: "claim",
    };
    await repos.publications.insert(publication);
    return publication;
  };
  return {
    calls,
    async publishLatestVerified(claimId, editor) {
      calls.push({ mode: "latest-verified", claimId, editor });
      return record(claimId, editor, "PUBLISHED_LATEST_VERIFIED");
    },
    async publishPinned(claimId, editor) {
      calls.push({ mode: "pinned", claimId, editor });
      return record(claimId, editor, "PUBLISHED_PINNED");
    },
  };
}

function editorDeps(
  repos: Repos,
  jar: EditorCookieStore,
  publish: PublishPort = stubPublish(repos),
): EditorApiDeps {
  return {
    repos,
    healthProbe: async () => {},
    publish,
    editorialReviewer: async () => EDITOR_NAME,
    cookieStore: jar,
  };
}

/** The audits repo is append-only with no read API; capture what handlers append. */
function captureAudits(repos: Repos): AuditEventInsert[] {
  const events: AuditEventInsert[] = [];
  repos.audits.append = async (event) => {
    events.push(event);
  };
  return events;
}

async function loginEditor(
  repos: Repos,
  jar: EditorCookieStore,
  password: string = PASSWORD,
): Promise<Response> {
  return loginPOST(
    editorRequest("/api/editor/login", { body: { password }, jar }),
    undefined,
    editorDeps(repos, jar),
  );
}

const EditorErrorSchema = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});

async function errorBody(res: Response): Promise<z.infer<typeof EditorErrorSchema>> {
  return EditorErrorSchema.parse(await res.json());
}

function seedClaim(repos: Repos, status: ClaimInsert["status"] = "VERIFIED"): ClaimInsert {
  const claim: ClaimInsert = {
    claimId: CLAIM_ID,
    canonicalId: "gold",
    issuerId: "issuer-gold",
    formulaVersion: FORMULA_VERSION,
    cohortHash: "c0ffee00c0ffee00",
    baseHour: 0,
    asOf: "2026-12-05T11:00:00.000Z",
    completedAt: "2026-12-05T12:00:00.000Z",
    sign: "positive",
    currentDivergence: 0.012,
    medianDivergence: 0.002,
    mad: 0.001,
    robustScore: 3.4,
    persistenceCount: 3,
    evidenceGrade: "A",
    status,
    counterarguments: [],
  };
  void repos.claims.insert(claim);
  return claim;
}

function seedEdition(repos: Repos): EditionInsert {
  const edition: EditionInsert = {
    weekStart: WEEK,
    weekEnd: "2026-12-13",
    claim: { claimId: CLAIM_ID },
    rejection: { cycleId: "cycle-1", kind: "claim", rejections: [] },
    selectedFrom: [],
    reviewedBy: null,
    reviewedAt: null,
    publishedAt: null,
    bodyMarkdown: "",
    canonicalUrl: null,
  };
  void repos.editions.upsert(edition);
  return edition;
}

// ——— session + CSRF ———

describe("editor auth", () => {
  it("unauthenticated mutation is 401", async () => {
    const repos = createRepos("memory");
    const jar = makeJar();
    seedClaim(repos);

    const approve = await approvePOST(
      editorRequest(`/api/editor/claims/${CLAIM_ID}/approve`, {
        body: { answers: [2, 2, 2, 2, 2] },
        jar,
      }),
      { params: Promise.resolve({ id: CLAIM_ID }) },
      editorDeps(repos, jar),
    );
    expect(approve.status).toBe(401);
    expect((await errorBody(approve)).error.code).toBe("UNAUTHENTICATED");

    const ratify = await watchlistRatifyPOST(
      editorRequest("/api/editor/watchlist/ratify", {
        body: { rwaIds: ["gold", "silver", "platinum"] },
        jar,
      }),
      undefined,
      editorDeps(repos, jar),
    );
    expect(ratify.status).toBe(401);
    expect((await errorBody(ratify)).error.code).toBe("UNAUTHENTICATED");
    expect((await repos.watchlist.all()).length).toBe(0);
  });

  it("csrf mismatch is 403", async () => {
    const repos = createRepos("memory");
    const jar = makeJar();
    seedClaim(repos);
    expect((await loginEditor(repos, jar)).status).toBe(200);

    const wrong = await approvePOST(
      editorRequest(`/api/editor/claims/${CLAIM_ID}/approve`, {
        body: { answers: [2, 2, 2, 2, 1] },
        jar,
        csrf: "wrong",
      }),
      { params: Promise.resolve({ id: CLAIM_ID }) },
      editorDeps(repos, jar),
    );
    expect(wrong.status).toBe(403);
    expect((await errorBody(wrong)).error.code).toBe("CSRF");

    const omitted = await approvePOST(
      editorRequest(`/api/editor/claims/${CLAIM_ID}/approve`, {
        body: { answers: [2, 2, 2, 2, 1] },
        jar,
        csrf: "omit",
      }),
      { params: Promise.resolve({ id: CLAIM_ID }) },
      editorDeps(repos, jar),
    );
    expect(omitted.status).toBe(403);
    expect((await omitted.json()).error.code).toBe("CSRF");

    // Nothing was published by the rejected attempts.
    expect(await repos.publications.latestByClaimId(CLAIM_ID)).toBeNull();
  });

  it("login with wrong password sets no session", async () => {
    const repos = createRepos("memory");
    const jar = makeJar();

    const res = await loginEditor(repos, jar, "not-the-password");
    expect(res.status).toBe(401);
    expect((await errorBody(res)).error.code).toBe("INVALID_CREDENTIALS");
    expect(jar.get(SESSION_COOKIE)).toBeUndefined();
    expect(jar.get(CSRF_COOKIE)).toBeUndefined();
    expect(await requireEditor(jar)).toBeNull();
  });

  it("correct password issues the session and the CSRF pair", async () => {
    const repos = createRepos("memory");
    const jar = makeJar();

    const res = await loginEditor(repos, jar);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; csrfToken: string };
    expect(body.ok).toBe(true);
    expect(jar.get(SESSION_COOKIE)?.value).toBeDefined();
    expect(jar.get(CSRF_COOKIE)?.value).toBe(body.csrfToken);
    expect(await requireEditor(jar)).toEqual({ userId: "editor" });
    // The CSRF token is issued by the login flow's issueCsrfToken — the
    // helper is what the route calls; exercise it directly so the pair is
    // never stale.
    expect(await issueCsrfToken(jar)).toBeDefined();
  });
});

// ——— §11.2 mutations ———

describe("editor claim decisions", () => {
  it("computed field prose patch is rejected server-side and audited", async () => {
    const repos = createRepos("memory");
    const jar = makeJar();
    seedEdition(repos);
    expect((await loginEditor(repos, jar)).status).toBe(200);
    const events = captureAudits(repos);

    const res = await prosePATCH(
      editorRequest(`/api/editor/editions/${WEEK}/prose`, {
        method: "PATCH",
        body: { bodyMarkdown: "Honest prose.", canonicalUrl: `${BASE_URL}/editions/${WEEK}` },
        jar,
      }),
      { params: Promise.resolve({ week: WEEK }) },
      editorDeps(repos, jar),
    );
    expect(res.status).toBe(403);
    expect((await errorBody(res)).error.code).toBe("PROSE_FIELD_FORBIDDEN");

    // The edition is untouched: computed fields are immutable server-side.
    const edition = await repos.editions.byWeek(WEEK);
    expect(edition?.canonicalUrl).toBeNull();
    expect(edition?.bodyMarkdown).toBe("");

    // The rejected attempt still leaves an audit trail.
    const rejected = events.filter((event) => event.action === "edition.prose_rejected");
    expect(rejected).toHaveLength(1);
    expect(rejected[0]).toMatchObject({ actor: "editor", entityType: "edition", entityId: WEEK });
    expect(rejected[0]?.beforeHash).not.toBeNull();
    expect(rejected[0]?.afterHash).toBeNull();
  });

  it("reject requires a reason code from the status enum", async () => {
    const repos = createRepos("memory");
    const jar = makeJar();
    seedClaim(repos);
    expect((await loginEditor(repos, jar)).status).toBe(200);
    const events = captureAudits(repos);

    const noReason = await rejectPOST(
      editorRequest(`/api/editor/claims/${CLAIM_ID}/reject`, { body: {}, jar }),
      { params: Promise.resolve({ id: CLAIM_ID }) },
      editorDeps(repos, jar),
    );
    expect(noReason.status).toBe(400);

    const notEnum = await rejectPOST(
      editorRequest(`/api/editor/claims/${CLAIM_ID}/reject`, {
        body: { reason: "TOTALLY_FAKE" },
        jar,
      }),
      { params: Promise.resolve({ id: CLAIM_ID }) },
      editorDeps(repos, jar),
    );
    expect(notEnum.status).toBe(400);
    expect((await errorBody(notEnum)).error.code).toBe("INVALID_REASON");

    const ok = await rejectPOST(
      editorRequest(`/api/editor/claims/${CLAIM_ID}/reject`, { body: { reason: "STALE" }, jar }),
      { params: Promise.resolve({ id: CLAIM_ID }) },
      editorDeps(repos, jar),
    );
    expect(ok.status).toBe(200);
    const rejected = events.filter((event) => event.action === "claim.reject");
    expect(rejected).toHaveLength(1);
    expect(rejected[0]).toMatchObject({
      actor: "editor",
      entityType: "claim",
      entityId: CLAIM_ID,
    });
  });

  it("approve requires originality total of at least 8 with no zero", async () => {
    const repos = createRepos("memory");
    const jar = makeJar();
    seedClaim(repos);
    expect((await loginEditor(repos, jar)).status).toBe(200);

    // Total 7 (no zero): below the publish bar.
    const total7 = await approvePOST(
      editorRequest(`/api/editor/claims/${CLAIM_ID}/approve`, {
        body: { answers: [2, 2, 1, 1, 1] },
        jar,
      }),
      { params: Promise.resolve({ id: CLAIM_ID }) },
      editorDeps(repos, jar),
    );
    expect(total7.status).toBe(403);
    expect((await errorBody(total7)).error.code).toBe("ORIGINALITY_GATE");

    // A claimed total of 9 never bypasses the zero check — the server
    // computes the total itself; a zero answer fails the gate.
    const zeroWithClaimed9 = await approvePOST(
      editorRequest(`/api/editor/claims/${CLAIM_ID}/approve`, {
        body: { answers: [0, 2, 2, 2, 2], total: 9 },
        jar,
      }),
      { params: Promise.resolve({ id: CLAIM_ID }) },
      editorDeps(repos, jar),
    );
    expect(zeroWithClaimed9.status).toBe(403);
    expect((await errorBody(zeroWithClaimed9)).error.code).toBe("ORIGINALITY_GATE");

    // An answer outside the 0–2 scale is a malformed body, not a gate fail.
    const outOfRange = await approvePOST(
      editorRequest(`/api/editor/claims/${CLAIM_ID}/approve`, {
        body: { answers: [0, 2, 2, 2, 5] },
        jar,
      }),
      { params: Promise.resolve({ id: CLAIM_ID }) },
      editorDeps(repos, jar),
    );
    expect(outOfRange.status).toBe(400);

    // No gated attempt reaches the publication flow or the score store.
    expect(await repos.publications.latestByClaimId(CLAIM_ID)).toBeNull();
    expect(await repos.originality.byClaimId(CLAIM_ID)).toBeNull();
  });

  it("approve publishes latest verified through the port with the roster reviewer as createdBy", async () => {
    const repos = createRepos("memory");
    const jar = makeJar();
    seedClaim(repos);
    expect((await loginEditor(repos, jar)).status).toBe(200);
    const publish = stubPublish(repos);
    const events = captureAudits(repos);

    const res = await approvePOST(
      editorRequest(`/api/editor/claims/${CLAIM_ID}/approve`, {
        body: { answers: [2, 2, 2, 2, 1] },
        jar,
      }),
      { params: Promise.resolve({ id: CLAIM_ID }) },
      editorDeps(repos, jar, publish),
    );
    expect(res.status).toBe(200);

    const body = (await res.json()) as {
      publication: Publication;
      originality: { claimId: string; total: number };
    };
    expect(publish.calls).toEqual([
      { mode: "latest-verified", claimId: CLAIM_ID, editor: EDITOR_NAME },
    ]);
    expect(body.publication.createdBy).toBe(EDITOR_NAME);
    expect(body.originality.total).toBe(9);

    // The stored publication and score carry the same server-owned values.
    const stored = await repos.publications.latestByClaimId(CLAIM_ID);
    expect(stored?.createdBy).toBe(EDITOR_NAME);
    expect(stored?.reviewStatus).toBe("PUBLISHED_LATEST_VERIFIED");
    const score = await repos.originality.byClaimId(CLAIM_ID);
    expect(score).toEqual({ claimId: CLAIM_ID, answers: [2, 2, 2, 2, 1], total: 9 });

    const approved = events.filter((event) => event.action === "claim.approve");
    expect(approved).toHaveLength(1);
    expect(approved[0]).toMatchObject({ actor: "editor", entityType: "claim", entityId: CLAIM_ID });
    expect(approved[0]?.beforeHash).not.toBeNull();
    expect(approved[0]?.afterHash).not.toBeNull();
  });

  it("approve refuses a claim that is not VERIFIED", async () => {
    const repos = createRepos("memory");
    const jar = makeJar();
    seedClaim(repos, "STALE");
    expect((await loginEditor(repos, jar)).status).toBe(200);

    const res = await approvePOST(
      editorRequest(`/api/editor/claims/${CLAIM_ID}/approve`, {
        body: { answers: [2, 2, 2, 2, 1] },
        jar,
      }),
      { params: Promise.resolve({ id: CLAIM_ID }) },
      editorDeps(repos, jar),
    );
    expect(res.status).toBe(403);
    expect((await errorBody(res)).error.code).toBe("CLAIM_NOT_VERIFIED");
    expect(await repos.publications.latestByClaimId(CLAIM_ID)).toBeNull();
  });

  it("approve answers the designed error and audits when the publish port fails", async () => {
    const repos = createRepos("memory");
    const jar = makeJar();
    seedClaim(repos);
    expect((await loginEditor(repos, jar)).status).toBe(200);
    const events = captureAudits(repos);
    const failingPublish: PublishPort = {
      publishLatestVerified: async () => {
        throw new Error("publication service down");
      },
      publishPinned: async () => {
        throw new Error("publication service down");
      },
    };

    const res = await approvePOST(
      editorRequest(`/api/editor/claims/${CLAIM_ID}/approve`, {
        body: { answers: [2, 2, 2, 2, 1] },
        jar,
      }),
      { params: Promise.resolve({ id: CLAIM_ID }) },
      editorDeps(repos, jar, failingPublish),
    );
    // The designed envelope, not a raw failure.
    expect(res.status).toBe(503);
    expect((await errorBody(res)).error.code).toBe("PUBLICATION_FAILED");

    // The partial mutation is named: score persisted, attempt audited with
    // an empty after-hash, and no publication row written.
    expect(await repos.originality.byClaimId(CLAIM_ID)).toEqual({
      claimId: CLAIM_ID,
      answers: [2, 2, 2, 2, 1],
      total: 9,
    });
    const failed = events.filter((event) => event.action === "claim.approve_failed");
    expect(failed).toHaveLength(1);
    expect(failed[0]).toMatchObject({ actor: "editor", entityType: "claim", entityId: CLAIM_ID });
    expect(failed[0]?.beforeHash).not.toBeNull();
    expect(failed[0]?.afterHash).toBeNull();
    expect(await repos.publications.latestByClaimId(CLAIM_ID)).toBeNull();
  });
});

describe("editor editions", () => {
  it("edition approve sets reviewedBy reviewedAt publishedAt and canonicalUrl", async () => {
    const repos = createRepos("memory");
    const jar = makeJar();
    seedEdition(repos);
    expect((await loginEditor(repos, jar)).status).toBe(200);
    const events = captureAudits(repos);

    const res = await editionApprovePOST(
      editorRequest(`/api/editor/editions/${WEEK}/approve`, { body: {}, jar }),
      { params: Promise.resolve({ week: WEEK }) },
      editorDeps(repos, jar),
    );
    expect(res.status).toBe(200);

    const edition = await repos.editions.byWeek(WEEK);
    expect(edition?.reviewedBy).toBe(EDITOR_NAME);
    expect(edition?.reviewedAt).toBeDefined();
    expect(edition?.publishedAt).toBeDefined();
    expect(edition?.canonicalUrl).toBe(`${BASE_URL}/editions/${WEEK}`);

    const approved = events.filter((event) => event.action === "edition.approve");
    expect(approved).toHaveLength(1);
    expect(approved[0]).toMatchObject({ actor: "editor", entityType: "edition", entityId: WEEK });

    // A published edition cannot be re-approved into new timestamps.
    const repeat = await editionApprovePOST(
      editorRequest(`/api/editor/editions/${WEEK}/approve`, { body: {}, jar }),
      { params: Promise.resolve({ week: WEEK }) },
      editorDeps(repos, jar),
    );
    expect(repeat.status).toBe(409);
    expect((await errorBody(repeat)).error.code).toBe("ALREADY_PUBLISHED");
    expect((await repos.editions.byWeek(WEEK))?.publishedAt).toBe(edition?.publishedAt);
  });
});

describe("editor ratification", () => {
  it("watchlist ratify persists three monitoring rows and an audit event", async () => {
    const repos = createRepos("memory");
    const jar = makeJar();
    expect((await loginEditor(repos, jar)).status).toBe(200);
    const events = captureAudits(repos);

    const res = await watchlistRatifyPOST(
      editorRequest("/api/editor/watchlist/ratify", {
        body: { rwaIds: ["gold", "silver", "platinum"] },
        jar,
      }),
      undefined,
      editorDeps(repos, jar),
    );
    expect(res.status).toBe(200);

    const rows = await repos.watchlist.all();
    expect(rows).toHaveLength(3);
    expect(rows.map((row) => row.slot)).toEqual([1, 2, 3]);
    expect(rows.map((row) => row.rwaId)).toEqual(["gold", "silver", "platinum"]);
    for (const row of rows) expect(row.status).toBe("monitoring");

    const ratified = events.filter((event) => event.action === "watchlist.ratify");
    expect(ratified).toHaveLength(1);
    expect(ratified[0]).toMatchObject({ actor: "editor", entityType: "watchlist" });
  });

  it("cohort ratify freezes with cohortHash and is immutable after", async () => {
    const repos = createRepos("memory");
    const jar = makeJar();
    expect((await loginEditor(repos, jar)).status).toBe(200);
    const events = captureAudits(repos);

    const input = {
      canonicalId: "gold",
      targetIssuerId: "issuer-a",
      issuerIds: ["issuer-a", "issuer-b", "issuer-c", "issuer-d"],
      baseHour: 0,
      issuerTokenIds: ["coin-b", "coin-a"],
      completeBucketCount: 168,
    };
    const res = await cohortRatifyPOST(
      editorRequest("/api/editor/cohort/ratify", { body: input, jar }),
      undefined,
      editorDeps(repos, jar),
    );
    expect(res.status).toBe(200);

    const frozen = freezeCohort({
      canonicalId: input.canonicalId,
      targetIssuerId: input.targetIssuerId,
      issuerIds: input.issuerIds,
      baseHour: input.baseHour,
    });
    const first = await repos.cohorts.byCohortHash(frozen.cohortHash);
    expect(first).not.toBeNull();
    expect(first?.issuerTokenIds).toEqual(["coin-a", "coin-b"]);
    expect(first?.formulaVersion).toBe(FORMULA_VERSION);

    // A repeat ratify of the same membership returns the frozen row and
    // never rewrites it.
    const repeatRes = await cohortRatifyPOST(
      editorRequest("/api/editor/cohort/ratify", { body: input, jar }),
      undefined,
      editorDeps(repos, jar),
    );
    expect(repeatRes.status).toBe(200);
    const repeatBody = (await repeatRes.json()) as { cohort: { createdAt: string } };
    expect(repeatBody.cohort).toEqual(first);

    // A different issuer set is a different cohort: a new row, and the
    // frozen one stays byte-identical.
    const drifted = {
      ...input,
      issuerIds: ["issuer-a", "issuer-b", "issuer-c", "issuer-e"],
    };
    const driftRes = await cohortRatifyPOST(
      editorRequest("/api/editor/cohort/ratify", { body: drifted, jar }),
      undefined,
      editorDeps(repos, jar),
    );
    expect(driftRes.status).toBe(200);
    const driftedFrozen = freezeCohort({
      canonicalId: drifted.canonicalId,
      targetIssuerId: drifted.targetIssuerId,
      issuerIds: drifted.issuerIds,
      baseHour: drifted.baseHour,
    });
    expect(driftedFrozen.cohortHash).not.toBe(frozen.cohortHash);
    expect((await repos.cohorts.latestByCanonicalId("gold"))?.cohortHash).toBe(
      driftedFrozen.cohortHash,
    );
    expect(await repos.cohorts.byCohortHash(frozen.cohortHash)).toEqual(first);

    const ratified = events.filter((event) => event.action === "cohort.ratify");
    expect(ratified.length).toBe(3);
    expect(new Set(ratified.map((event) => event.entityId))).toEqual(
      new Set([frozen.cohortHash, driftedFrozen.cohortHash]),
    );
  });
});

describe("editor review surface", () => {
  it("terms review persists reviewer state and an audit event", async () => {
    const repos = createRepos("memory");
    const jar = makeJar();
    void repos.issuers.put({
      id: "issuer-gold",
      name: "Gold Wrapper Co",
      termsUrl: "https://example.com/terms/issuer-gold",
      termsReviewStatus: "pending",
      reviewer: "nobody",
    });
    expect((await loginEditor(repos, jar)).status).toBe(200);
    const events = captureAudits(repos);

    const res = await termsReviewPOST(
      editorRequest("/api/editor/issuer/terms-review", {
        body: { issuerId: "issuer-gold", status: "approved" },
        jar,
      }),
      undefined,
      editorDeps(repos, jar),
    );
    expect(res.status).toBe(200);

    const issuer = await repos.issuers.byId("issuer-gold");
    expect(issuer?.termsReviewStatus).toBe("approved");
    expect(issuer?.termsReviewedAt).toBeDefined();
    expect(issuer?.reviewer).toBe(EDITOR_NAME);

    const reviewed = events.filter((event) => event.action === "issuer.terms_review");
    expect(reviewed).toHaveLength(1);
    expect(reviewed[0]).toMatchObject({ actor: "editor", entityType: "issuer", entityId: "issuer-gold" });

    const unknown = await termsReviewPOST(
      editorRequest("/api/editor/issuer/terms-review", {
        body: { issuerId: "issuer-none", status: "approved" },
        jar,
      }),
      undefined,
      editorDeps(repos, jar),
    );
    expect(unknown.status).toBe(404);
  });

  it("pin publishes through the port with the roster reviewer", async () => {
    const repos = createRepos("memory");
    const jar = makeJar();
    seedClaim(repos);
    expect((await loginEditor(repos, jar)).status).toBe(200);
    const publish = stubPublish(repos);
    const events = captureAudits(repos);

    const res = await pinPOST(
      editorRequest(`/api/editor/publications/${CLAIM_ID}/pin`, { jar }),
      { params: Promise.resolve({ id: CLAIM_ID }) },
      editorDeps(repos, jar, publish),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { publication: Publication };
    expect(publish.calls).toEqual([{ mode: "pinned", claimId: CLAIM_ID, editor: EDITOR_NAME }]);
    expect(body.publication.createdBy).toBe(EDITOR_NAME);
    expect(body.publication.reviewStatus).toBe("PUBLISHED_PINNED");

    const pinned = events.filter((event) => event.action === "publication.pin");
    expect(pinned).toHaveLength(1);
    expect(pinned[0]).toMatchObject({
      actor: "editor",
      entityType: "publication",
      entityId: body.publication.id,
    });
  });

  it("originality get returns the rubric and the stored score", async () => {
    const repos = createRepos("memory");
    const jar = makeJar();
    seedClaim(repos);
    expect((await loginEditor(repos, jar)).status).toBe(200);
    void repos.originality.put({ claimId: CLAIM_ID, answers: [2, 2, 2, 2, 1], total: 9 });

    const res = await originalityGET(
      editorRequest(`/api/editor/originality/${CLAIM_ID}`, { method: "GET", jar }),
      { params: Promise.resolve({ claimId: CLAIM_ID }) },
      editorDeps(repos, jar),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      rubric: { publishMinTotal: number; questions: number };
      score: { total: number } | null;
    };
    expect(body.rubric.publishMinTotal).toBe(8);
    expect(body.rubric.questions).toBe(5);
    expect(body.score?.total).toBe(9);

    const fresh = makeJar();
    const unauthed = await originalityGET(
      editorRequest(`/api/editor/originality/${CLAIM_ID}`, { method: "GET", jar: fresh }),
      { params: Promise.resolve({ claimId: CLAIM_ID }) },
      editorDeps(repos, fresh),
    );
    expect(unauthed.status).toBe(401);
  });
});
