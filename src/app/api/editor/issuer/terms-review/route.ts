import { z } from "zod";
import { auditMutation, editorError, namedEditorialReviewer, parseJson } from "@/lib/editor/http";
import { guard } from "@/lib/editor/guard";
import { editorApiDeps, type EditorApiDeps } from "@/lib/editor/port";
import { nowIso, type Issuer } from "@/lib/repositories/types";

// §11.2 POST /api/editor/issuer/terms-review — records the issuer terms
// review. `termsReviewStatus === "approved"` is the value the pipeline's
// pre-freeze exclusion reads; the review is stamped with the named
// editorial reviewer and audited.

const TermsSchema = z
  .object({ issuerId: z.string().min(1), status: z.enum(["approved", "rejected"]) })
  .strict();

export async function POST(
  req: Request,
  _ctx: unknown,
  deps: EditorApiDeps = editorApiDeps(),
): Promise<Response> {
  const authorized = await guard(req, deps);
  if (authorized instanceof Response) return authorized;

  const parsed = TermsSchema.safeParse(await parseJson(req));
  if (!parsed.success) {
    return editorError(400, "INVALID_BODY", "Expected { issuerId, status: \"approved\" | \"rejected\" }.");
  }
  const issuer = await deps.repos.issuers.byId(parsed.data.issuerId);
  if (issuer === null) {
    return editorError(404, "NOT_FOUND", "No such issuer.");
  }
  const reviewer = await namedEditorialReviewer(deps);
  if (reviewer instanceof Response) return reviewer;

  const updated: Issuer = {
    ...issuer,
    termsReviewedAt: nowIso(),
    termsReviewStatus: parsed.data.status,
    reviewer,
  };
  await deps.repos.issuers.put(updated);

  await auditMutation(deps.repos, {
    action: "issuer.terms_review",
    entityType: "issuer",
    entityId: issuer.id,
    before: issuer,
    after: updated,
  });
  return Response.json({ issuer: updated });
}
