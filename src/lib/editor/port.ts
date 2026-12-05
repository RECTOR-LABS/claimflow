import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { apiDeps, type ApiDeps } from "@/lib/api/runtime";
import type { Publication } from "@/lib/repositories/types";
import type { EditorCookieStore } from "@/lib/session";

// The editor handlers' dependency seam (plan Task 17). Every mutating
// editor route takes an injected {@link EditorApiDeps}; Next never passes
// it, tests always do — mirroring src/lib/api/runtime.ts. The publish port
// is the Task 29 publication service: until that task wires the real
// implementation into {@link editorApiDeps}, the production binding throws
// on first use instead of silently no-oping (fail closed).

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

/**
 * The editorial reviewer from the committed G7 roster. Throws when the
 * roster is missing, malformed, or names no editorial reviewer — no
 * publication without a named reviewer (gate G7, fail closed).
 */
export function readEditorialReviewer(): string {
  const raw = readFileSync(
    path.join(process.cwd(), "evidence", "day-1", "g7-reviewers.json"),
    "utf8",
  );
  const roster = ReviewerRosterSchema.parse(JSON.parse(raw));
  const editorial = roster.reviewers.find((entry) => entry.role === "editorial");
  if (editorial === undefined || editorial.name.trim().length === 0) {
    throw new Error(
      "G7 roster names no editorial reviewer — publication fails closed (no reviewer, no publication).",
    );
  }
  return editorial.name;
}

/**
 * The production publish binding until Task 29 lands the real publication
 * service and re-points this at `publishClaim`. A route that reaches the
 * port gets a loud failure, never a quiet one.
 */
const unwiredPublishPort: PublishPort = {
  publishLatestVerified() {
    throw new Error(
      "PublishPort is not wired yet: Task 29 (src/lib/pipeline/publish.ts) supplies the publication service.",
    );
  },
  publishPinned() {
    throw new Error(
      "PublishPort is not wired yet: Task 29 (src/lib/pipeline/publish.ts) supplies the publication service.",
    );
  },
};

/** Build the real editor dependency set: pooled Neon repos + the G7 roster. */
export function editorApiDeps(): EditorApiDeps {
  return {
    ...apiDeps(),
    publish: unwiredPublishPort,
    editorialReviewer: async () => readEditorialReviewer(),
  };
}
