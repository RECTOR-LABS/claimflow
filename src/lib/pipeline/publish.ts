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
// over immutable publication versions. A VERIFIED candidate becomes either
// a `PUBLISHED_PINNED` publication (byte-for-byte immutable: the claim's
// publication head exists, or is pinned, and no call ever rewrites it — the
// repository exposes no update path) or a `PUBLISHED_LATEST_VERIFIED`
// version. A new version — and its own asOf — comes only from a NEW
// VERIFIED evaluation: the context's source-call manifest must be live
// (beyond-window STALE_CACHE cannot create a new live claim, §4.3/§9.2)
// and its asOf must differ from the head bundle's; re-approval of the same
// evaluation is a cache refresh, not a version. Superseded publications
// are linked (each bundle chains to the previous publication's bundleHash,
// and every version keeps its §7 claim_editions composition row), never
// deleted or rewritten. Every publish reads the committed G7 roster
// (evidence/day-1/g7-reviewers.json): no publication without a named
// editorial reviewer — the roster name lands in Publication.createdBy and
// the composition row, never the caller-supplied string.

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

/** Thrown when a pin is attempted over an existing publication head, or
 * any publish over a pinned head — pinned publications are byte-for-byte
 * immutable and seal the claim's publication chain. */
export class PinnedImmutableError extends PublicationError {}

/** Thrown when a latest-verified attempt is not backed by a new VERIFIED
 * evaluation — the head already carries the context's asOf. */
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
 * Publish a VERIFIED claim per §9.3. Builds the evidence bundle (chained
 * to the previous publication's bundleHash), stores it, renders the
 * canonical HTML from the evaluation's computed values (template-only,
 * ADR-003 — never editor-authored numbers), inserts the publication row,
 * writes the §7 claim_editions composition row for the publication's ISO
 * week, and audits `publication.publish`.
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

  const latest = await deps.repos.publications.latestByClaimId(claimId);
  let version = 1;
  let previousBundleHash: string | undefined;
  if (latest !== null) {
    if (mode === "pinned" || latest.reviewStatus === PUBLISHED_PINNED) {
      throw new PinnedImmutableError(
        mode === "pinned"
          ? `${claimId} already has a publication head; a pinned publication is byte-for-byte immutable.`
          : `${claimId}'s publication head is pinned; a pinned publication is byte-for-byte immutable and cannot gain versions.`,
      );
    }
    const previous = await deps.repos.evidence.getByClaimId(claimId);
    if (previous === null) {
      throw new Error(
        `publication head for ${claimId} has no stored evidence bundle to chain from`,
      );
    }
    const previousAsOf = (previous.bundleJson as EvidenceBundleV1).claim.asOf;
    if (context.claim.asOf === previousAsOf) {
      throw new NotNewEvaluationError(
        `${claimId}'s head already carries this evaluation (asOf ${previousAsOf}); a new version comes only from a new VERIFIED evaluation, never from a cache refresh.`,
      );
    }
    version = latest.version + 1;
    previousBundleHash = latest.evidenceBundleHash;
  }

  const now = (deps.now ?? (() => new Date()))();
  const createdAt = now.toISOString();

  const bundle = buildEvidenceBundle({ ...context, previousBundleHash });
  await deps.repos.evidence.put({
    claimId,
    bundleJson: bundle,
    bundleHash: bundle.bundleHash,
    previousBundleHash: previousBundleHash ?? null,
    createdAt,
  });

  const reviewStatus: PublicationReviewStatus =
    mode === "pinned" ? PUBLISHED_PINNED : PUBLISHED_LATEST_VERIFIED;
  const publication: Publication = {
    id: randomUUID(),
    claimId,
    version,
    createdAt,
    createdBy: reviewer,
    reviewStatus,
    canonicalHtml: renderCanonicalHtml({
      claim: context.claim,
      bundle,
      createdAt,
      reviewer,
      reviewStatus,
      version,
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
    beforeHash: latest === null ? null : latest.evidenceBundleHash,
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
