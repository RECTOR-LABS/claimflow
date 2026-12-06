import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { requireEnv } from "@/lib/env";
import {
  buildEvidenceBundle,
  type EvidenceBundleInput,
  type EvidenceBundleV1,
} from "@/lib/evidence/bundle";
import type { ClaimCandidate } from "@/lib/pipeline/evaluate";
import { weekStartOf } from "@/lib/pipeline/watchlist";
import type {
  Publication,
  PublicationInsert,
  Repos,
} from "@/lib/repositories/types";

// Publication service (plan Task 29, SPEC-BE §9.3): the §9.3 state machine
// over immutable publication versions. One publication head exists per
// claimId — a VERIFIED candidate becomes the claim's single
// `PUBLISHED_LATEST_VERIFIED` publication (v1), and `pinned` seals that
// head with a new publication row carrying the head's canonical HTML
// bytes verbatim (byte-for-byte immutable). Nothing ever rewrites or
// deletes a publication row; the repository exposes no update path, and
// superseded publications stay linked through their §7 claim_editions
// composition rows. A new VERIFIED evaluation mints a NEW claimId (the id
// encodes the bucket), so per-claimId content never changes — the claim
// serves its bundle at `/evidence/{claimId}.json` under immutable cache
// headers, and per-claimId republication is rejected (a cache refresh
// never republishes). Every publish reads the committed G7 roster
// (evidence/day-1/g7-reviewers.json): no publication without a named
// editorial reviewer — the roster name lands in Publication.createdBy and
// the composition row, never the caller-supplied string. Content creation
// (`latest-verified`) is reached only through the rubric-gated approve
// route; the publication service never publishes content without it.

/** The closed §9.3 published review statuses a publication can carry. */
export const PUBLISHED_PINNED = "PUBLISHED_PINNED";
export const PUBLISHED_LATEST_VERIFIED = "PUBLISHED_LATEST_VERIFIED";
export type PublicationReviewStatus =
  | typeof PUBLISHED_PINNED
  | typeof PUBLISHED_LATEST_VERIFIED;

/** Base of the publication service's designed errors; routes map these to
 * their envelopes, anything else stays a loud failure. */
export class PublicationError extends Error {}

/** Thrown when the G7 roster names no editorial reviewer (gate G7 fails
 * closed: no publication without a named reviewer). */
export class ReviewerNotNamedError extends PublicationError {}

/** Thrown when a pin is attempted with no publication head — the claim
 * was never approved; the originality gate is the approve route. */
export class NoPublicationHeadError extends PublicationError {}

/** Thrown when a pin is attempted over an already-pinned head — pinned
 * publications are byte-for-byte immutable. (A latest-verified publish
 * over any head — pinned or not — throws {@link NotNewEvaluationError}.) */
export class PinnedImmutableError extends PublicationError {}

/** Thrown when a latest-verified attempt targets a claim that already has
 * a publication head — publication is one per claim; a new VERIFIED
 * evaluation mints a new claimId, and a cache refresh never republishes. */
export class NotNewEvaluationError extends PublicationError {}

/** Thrown when the evaluation context is backed by beyond-window cached
 * data (§9.2 STALE_CACHE cannot create a new live claim). */
export class StaleCacheEvaluationError extends PublicationError {}

/** Thrown when the claim row is not a VERIFIED candidate. */
export class ClaimNotVerifiedError extends PublicationError {}

/** Thrown when no claim row exists for the id. */
export class ClaimNotFoundError extends PublicationError {}

const ReviewerRosterSchema = z.object({
  reviewers: z
    .array(
      z.object({
        role: z.enum(["arithmetic", "solana", "editorial"]),
        name: z.string().min(1),
      }),
    )
    .min(1),
});

export type ReviewerRoster = z.infer<typeof ReviewerRosterSchema>;

/**
 * The committed G7 reviewer roster, or an injected one (tests). Fails
 * closed on a missing or malformed file — no publication path reads a
 * roster it cannot parse.
 */
export function readReviewerRoster(rosterPath?: string): ReviewerRoster {
  const raw = readFileSync(
    rosterPath ?? path.join(process.cwd(), "evidence", "day-1", "g7-reviewers.json"),
    "utf8",
  );
  return ReviewerRosterSchema.parse(JSON.parse(raw));
}

/**
 * The editorial reviewer's name from the roster — the name every
 * publication stamps. Throws {@link ReviewerNotNamedError} when the roster
 * names no editorial reviewer or the entry is blank.
 */
export function editorialReviewerName(roster: ReviewerRoster): string {
  const editorial = roster.reviewers.find((entry) => entry.role === "editorial");
  if (editorial === undefined || editorial.name.trim().length === 0) {
    throw new ReviewerNotNamedError(
      "G7 roster names no editorial reviewer — publication fails closed (no reviewer, no publication).",
    );
  }
  return editorial.name;
}

export type PublishDeps = {
  repos: Repos;
  /**
   * The claim's evaluation context — the pipeline's rendered candidate and
   * the bundle inputs the evaluation held in memory (Task 13's
   * {@link EvidenceBundleInput}). The evaluation process supplies it; the
   * seed and tests build it offline. A loader, so the publisher resolves
   * exactly the claim being published.
   */
  evaluation: (claimId: string) => Promise<EvidenceBundleInput> | EvidenceBundleInput;
  /** Roster source; defaults to the committed G7 roster file. */
  roster?: () => ReviewerRoster;
  /** Publication clock; defaults to the current time. */
  now?: () => Date;
};

/**
 * Publish a VERIFIED claim per §9.3. One publication head exists per
 * claimId — the `/evidence/{claimId}.json` URL serves the head bundle
 * under immutable cache headers, so content at a claim address can never
 * change:
 *
 * - `latest-verified` creates the claim's publication (v1,
 *   `PUBLISHED_LATEST_VERIFIED`): builds the evidence bundle (chain link
 *   from the context's `previousBundleHash`, e.g. a §9.4 revision chain),
 *   stores it, renders the canonical HTML from the evaluation's computed
 *   values (template-only, ADR-003 — never editor-authored numbers), and
 *   writes the §7 claim_editions composition row. The freshness gate
 *   (§4.3/§9.2: beyond-window STALE_CACHE cannot create a new live claim)
 *   runs before any write. The originality rubric gate is the approve
 *   route upstream — this service never publishes content without it.
 * - `pinned` seals the existing `PUBLISHED_LATEST_VERIFIED` head: a new
 *   publication row whose canonical HTML is the head's bytes verbatim
 *   (byte-for-byte immutable) and whose `evidenceBundleHash` names the
 *   same stored bundle — no new content, so no evaluation context is
 *   needed and no new bundle row is written. Pinning without a head
 *   throws {@link NoPublicationHeadError} (approve first); pinning an
 *   already-pinned head throws {@link PinnedImmutableError}.
 *
 * Both modes stamp the roster reviewer as `createdBy`, keep a
 * claim_editions composition row per publication version (superseded
 * publications are linked, never deleted), and audit `publication.publish`.
 */
export async function publishClaim(
  claimId: string,
  mode: "pinned" | "latest-verified",
  editor: string,
  deps: PublishDeps,
): Promise<Publication> {
  const roster = await (deps.roster ?? readReviewerRoster)();
  const reviewer = editorialReviewerName(roster);

  const claim = await deps.repos.claims.byId(claimId);
  if (claim === null) {
    throw new ClaimNotFoundError(`No such claim: ${claimId}`);
  }
  if (claim.status !== "VERIFIED") {
    throw new ClaimNotVerifiedError(
      `Only a VERIFIED candidate can be published; ${claimId} is ${claim.status}.`,
    );
  }

  const latest = await deps.repos.publications.latestByClaimId(claimId);
  const now = (deps.now ?? (() => new Date()))();
  const createdAt = now.toISOString();

  if (mode === "pinned") {
    if (latest === null) {
      throw new NoPublicationHeadError(
        `${claimId} has no publication head to pin — approve the claim first (the originality gate is the approve route).`,
      );
    }
    if (latest.reviewStatus === PUBLISHED_PINNED) {
      throw new PinnedImmutableError(
        `${claimId}'s publication head is already pinned; a pinned publication is byte-for-byte immutable.`,
      );
    }
    const sealed: Publication = {
      id: randomUUID(),
      claimId,
      version: latest.version + 1,
      createdAt,
      createdBy: reviewer,
      reviewStatus: PUBLISHED_PINNED,
      // Byte-for-byte: the pinned row preserves the published content's
      // exact bytes — no re-render, no new bundle.
      canonicalHtml: latest.canonicalHtml,
      evidenceBundleHash: latest.evidenceBundleHash,
      embedKind: latest.embedKind,
    };
    await deps.repos.publications.insert(sealed satisfies PublicationInsert);
    await deps.repos.claimEditions.put({
      claimId,
      publicationId: sealed.id,
      editionId: weekStartOf(now),
      evidenceBundleHash: sealed.evidenceBundleHash,
      canonicalUrl: `${requireEnv("PUBLIC_BASE_URL")}/claims/${claimId}`,
    });
    await deps.repos.audits.append({
      actor: reviewer,
      action: "publication.publish",
      entityType: "publication",
      entityId: sealed.id,
      at: createdAt,
      beforeHash: latest.evidenceBundleHash,
      afterHash: sealed.evidenceBundleHash,
    });
    return sealed;
  }

  if (latest !== null) {
    throw new NotNewEvaluationError(
      `${claimId} already has a publication head; publication is one per claim — a new VERIFIED evaluation mints a new claimId, and a cache refresh never republishes.`,
    );
  }

  const context = await deps.evaluation(claimId);
  if (context.claim.claimId !== claimId) {
    throw new Error(
      `publication evaluation context is for ${context.claim.claimId}, not ${claimId}`,
    );
  }
  // The freshness gate (§4.3/§9.2): beyond-window STALE_CACHE cannot
  // create a new live claim — an attempt backed only by a cache refresh
  // is rejected before any state is written.
  if (context.sourceCalls.some((call) => call.cacheStatus === "STALE_CACHE")) {
    throw new StaleCacheEvaluationError(
      `${claimId}'s evaluation manifest carries STALE_CACHE calls — a cache refresh cannot create a new live claim.`,
    );
  }

  // The bundle chain link arrives with the evaluation context (e.g. a
  // §9.4 revision republication linking its prior version's bundle).
  const previousBundleHash = context.previousBundleHash;
  const bundle = buildEvidenceBundle({ ...context, previousBundleHash });
  await deps.repos.evidence.put({
    claimId,
    bundleJson: bundle,
    bundleHash: bundle.bundleHash,
    previousBundleHash: previousBundleHash ?? null,
    createdAt,
  });

  const publication: Publication = {
    id: randomUUID(),
    claimId,
    version: 1,
    createdAt,
    createdBy: reviewer,
    reviewStatus: PUBLISHED_LATEST_VERIFIED,
    canonicalHtml: renderCanonicalHtml({
      claim: context.claim,
      bundle,
      createdAt,
      reviewer,
      reviewStatus: PUBLISHED_LATEST_VERIFIED,
      version: 1,
    }),
    evidenceBundleHash: bundle.bundleHash,
    embedKind: "claim",
  };
  await deps.repos.publications.insert(publication satisfies PublicationInsert);

  // The §7 composition row: claim + publication + edition + bundle, the
  // single judge-path output. The edition is the ISO week of publication.
  await deps.repos.claimEditions.put({
    claimId,
    publicationId: publication.id,
    editionId: weekStartOf(now),
    evidenceBundleHash: bundle.bundleHash,
    canonicalUrl: `${requireEnv("PUBLIC_BASE_URL")}/claims/${claimId}`,
  });

  await deps.repos.audits.append({
    actor: reviewer,
    action: "publication.publish",
    entityType: "publication",
    entityId: publication.id,
    at: createdAt,
    beforeHash: null,
    afterHash: bundle.bundleHash,
  });

  return publication;
}

// ——— canonical HTML ———

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

type Headline = { label: string; value: string };

/**
 * The canonical publication markup: template-only (ADR-003) — every
 * number, timestamp, and name is string-substituted from the evaluation's
 * computed output, so each rendered value is a literal substring of the
 * stored JSON. Zero scripts, zero inline styles, deterministic bytes.
 */
function renderCanonicalHtml(input: {
  claim: ClaimCandidate;
  bundle: EvidenceBundleV1;
  createdAt: string;
  reviewer: string;
  reviewStatus: PublicationReviewStatus;
  version: number;
}): string {
  const { claim, bundle, createdAt, reviewer, reviewStatus, version } = input;
  const headlines: Headline[] = [
    { label: "Current divergence", value: String(claim.currentDivergence) },
    { label: "Median divergence", value: String(claim.medianDivergence) },
    { label: "MAD", value: String(claim.mad) },
    { label: "Robust score, not a probability", value: String(claim.robustScore) },
    { label: "Persistence snapshots", value: String(claim.persistenceCount) },
    { label: "Evidence grade", value: claim.evidenceGrade },
    { label: "As of", value: claim.asOf },
    { label: "Cohort hash", value: claim.cohortHash },
    { label: "Formula version", value: claim.formulaVersion },
  ];
  const evidenceUrl = `/evidence/${claim.claimId}.json`;
  return [
    "<!DOCTYPE html>",
    "<html lang=\"en\">",
    "<head><meta charset=\"utf-8\"><title>",
    escapeHtml(`${claim.issuerName} — canonical claim publication`),
    "</title></head>",
    "<body>",
    "<article>",
    "<h1>",
    escapeHtml(`${claim.issuerName} — ${claim.rwaName} path dislocation notice`),
    "</h1>",
    `<p>${escapeHtml(claim.claimSentence)}</p>`,
    "</article>",
    "<section><h2>Computed record</h2><dl>",
    ...headlines.map(
      ({ label, value }) =>
        `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd>`,
    ),
    "</dl></section>",
    "<section><h2>Counterarguments</h2><ol>",
    ...claim.counterarguments.map((entry) => `<li>${escapeHtml(entry)}</li>`),
    "</ol></section>",
    "<footer>",
    `<p>Reviewed by ${escapeHtml(reviewer)} at ${escapeHtml(createdAt)} — ${escapeHtml(reviewStatus)}, version ${String(version)}.</p>`,
    `<p>Evidence bundle ${escapeHtml(bundle.bundleHash)} — <a href="${escapeHtml(evidenceUrl)}">${escapeHtml(evidenceUrl)}</a></p>`,
    "</footer>",
    "</body>",
    "</html>",
  ].join("");
}
