import { editorError } from "@/lib/editor/http";
import { editorApiDeps, ORIGINALITY_RUBRIC, type EditorApiDeps } from "@/lib/editor/port";
import { guard } from "@/lib/editor/guard";

// §11.2 GET /api/editor/originality/{claimId} — the rubric contract plus
// the claim's stored score, for the editor's rubric form. A read: session
// required, no CSRF, no audit.

export async function GET(
  req: Request,
  ctx: { params: Promise<{ claimId: string }> },
  deps: EditorApiDeps = editorApiDeps(),
): Promise<Response> {
  const authorized = await guard(req, deps, { csrf: false });
  if (authorized instanceof Response) return authorized;

  const { claimId } = await ctx.params;
  const claim = await deps.repos.claims.byId(claimId);
  if (claim === null) return editorError(404, "NOT_FOUND", "No such claim.");

  const score = await deps.repos.originality.byClaimId(claimId);
  return Response.json({ rubric: ORIGINALITY_RUBRIC, score });
}
