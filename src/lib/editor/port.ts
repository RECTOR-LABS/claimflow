import { apiDeps, type ApiDeps } from "@/lib/api/runtime";
import {
  editorialReviewerName,
  publishClaim,
  readReviewerRoster,
  type PublishDeps,
} from "@/lib/pipeline/publish";
import type { EvidenceBundleInput } from "@/lib/evidence/bundle";
import type { Publication } from "@/lib/repositories/types";
import type { EditorCookieStore } from "@/lib/session";

// The editor handlers' dependency seam (plan Task 17). Every mutating
// editor route takes an injected {@link EditorApiDeps}; Next never passes
// it, tests always do — mirroring src/lib/api/runtime.ts. The publish port
// is the Task 29 publication service (src/lib/pipeline/publish.ts) behind
// {@link publishPort}; production binds the pooled-Neon repos and the
// committed G7 roster, and its evaluation-context loader fails closed
// loudly until a persisted context source exists (the publication service
// documents the seam).

/**
 * The publication actions the §11.2 handlers drive (§9.3). Task 29's
 * publication service supplies the real implementation; handler tests stub
 * this contract.
 */
export type PublishPort = {
  publishLatestVerified(claimId: string, editor: string): Promise<Publication>;
  publishPinned(claimId: string, editor: string): Promise<Publication>;
};

export type EditorApiDeps = ApiDeps & {
  publish: PublishPort;
  /**
   * The editorial reviewer named in the G7 roster
   * (`evidence/day-1/g7-reviewers.json`) — the name that lands in
   * `Publication.createdBy` and `Edition.reviewedBy`. Throws when the
   * roster names no editorial reviewer (G7 fails closed).
   */
  editorialReviewer: () => Promise<string>;
  /** Cookie-store override for offline handler tests; production reads next/headers. */
  cookieStore?: EditorCookieStore;
};

/** The originality rubric contract (§11.2): 5 questions × 0–2. */
export const ORIGINALITY_RUBRIC = {
  questions: 5,
  scale: { min: 0, max: 2 },
  publishMinTotal: 8,
  forbidZeroAnswers: true,
} as const;

/**
 * The editorial reviewer from the committed G7 roster. Throws when the
 * roster is missing, malformed, or names no editorial reviewer — no
 * publication without a named reviewer (gate G7, fail closed).
 */
export function readEditorialReviewer(): string {
  return editorialReviewerName(readReviewerRoster());
}

/**
 * The production evaluation-context loader. The pipeline holds a claim's
 * evaluation context (the rendered candidate plus the Task 13 bundle
 * inputs) in memory during its run and nothing persists it yet, so a
 * route-driven publish of a pipeline claim cannot reconstruct one — this
 * fails closed loudly rather than fabricating a bundle. Offline callers
 * that DO hold the context (the seed script, tests) build their own
 * {@link PublishDeps} and pass it straight to the publication service.
 */
function productionEvaluationContext(claimId: string): Promise<EvidenceBundleInput> {
  return Promise.reject(
    new Error(
      `no persisted evaluation context for ${claimId}: the evaluation's bundle inputs ` +
        "are not stored yet, so the editor port cannot rebuild the evidence bundle " +
        "(publication contexts reach publishClaim through PublishDeps.evaluation)",
    ),
  );
}

/** The real publication service behind the §11.2 routes (plan Task 29). */
export function publishPort(deps: PublishDeps): PublishPort {
  return {
    publishLatestVerified(claimId, editor) {
      return publishClaim(claimId, "latest-verified", editor, deps);
    },
    publishPinned(claimId, editor) {
      return publishClaim(claimId, "pinned", editor, deps);
    },
  };
}

/** Build the real editor dependency set: pooled Neon repos + the G7 roster. */
export function editorApiDeps(): EditorApiDeps {
  const { repos, healthProbe } = apiDeps();
  return {
    repos,
    healthProbe,
    publish: publishPort({ repos, evaluation: productionEvaluationContext }),
    editorialReviewer: async () => readEditorialReviewer(),
  };
}
