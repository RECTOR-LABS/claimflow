import { z } from "zod";
import {
  BlockedReasonSchema,
  EditionClaimSchema,
  EditionResponseSchema,
} from "@/lib/api/contracts";
import { PUBLIC_RATE_LIMIT_PER_MIN, rateLimit } from "@/lib/api/rate-limit";
import { apiError, apiOk } from "@/lib/api/respond";
import { apiDeps, type ApiDeps } from "@/lib/api/runtime";

// §11.1 GET /api/editions/{week} — the weekly edition as its structured
// claim/cycle JSON plus the editor's stored Markdown. `week` is the
// `weekStart` (Monday, `YYYY-MM-DD`). The stored cycle JSON is validated
// against the edition contract before it is served — a malformed stored
// draft fails closed as SCHEMA_DRIFT, never served half-structured.

const StoredRejectionSchema = z.object({
  cycleId: z.string(),
  kind: z.enum(["claim", "no-claim"]),
  rejections: z.array(z.object({ rwaId: z.string(), reason: BlockedReasonSchema })),
});

const WEEK_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(
  req: Request,
  ctx: { params: Promise<{ week: string }> },
  deps: ApiDeps = apiDeps(),
): Promise<Response> {
  const limited = rateLimit(req, { perMin: PUBLIC_RATE_LIMIT_PER_MIN });
  if (limited !== null) return limited;

  const { week } = await ctx.params;
  // The week parameter names a storage key: a malformed week simply names
  // no edition — the same designed 404 as an unknown one.
  if (!WEEK_RE.test(week) || Number.isNaN(Date.parse(`${week}T00:00:00.000Z`))) {
    return apiError("NOT_FOUND", "No edition for this week.");
  }

  const edition = await deps.repos.editions.byWeek(week);
  if (edition === null) return apiError("NOT_FOUND", "No edition for this week.");

  const rejection = StoredRejectionSchema.safeParse(edition.rejection);
  if (!rejection.success) {
    return apiError("SCHEMA_DRIFT", "stored edition cycle JSON is malformed");
  }
  let storedClaim: z.infer<typeof EditionClaimSchema> | null = null;
  if (edition.claim !== null && edition.claim !== undefined) {
    const claim = EditionClaimSchema.safeParse(edition.claim);
    if (!claim.success) {
      return apiError("SCHEMA_DRIFT", "stored edition claim JSON is malformed");
    }
    storedClaim = claim.data;
  }

  return apiOk(EditionResponseSchema, {
    weekStart: edition.weekStart,
    weekEnd: edition.weekEnd,
    kind: rejection.data.kind,
    draft: {
      cycleId: rejection.data.cycleId,
      kind: rejection.data.kind,
      claim: storedClaim,
      rejections: rejection.data.rejections,
      selectedFrom: edition.selectedFrom,
    },
    bodyMarkdown: edition.bodyMarkdown,
    reviewedBy: edition.reviewedBy,
    reviewedAt: edition.reviewedAt,
    publishedAt: edition.publishedAt,
    canonicalUrl: edition.canonicalUrl,
  });
}
