import { auditMutation, namedEditorialReviewer } from "@/lib/editor/http";
import { guard } from "@/lib/editor/guard";
import { editorApiDeps, type EditorApiDeps } from "@/lib/editor/port";

// §9.3 / §11.2 POST /api/editor/publications/{id}/pin — pins the claim's
// publication head: `{id}` is the claim id, the address the port's
// `publishPinned(claimId, editor)` contract uses (publications are
// addressed by claimId across §11.1 too). The named editorial reviewer
// lands in Publication.createdBy; the pin is audited.

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
  deps: EditorApiDeps = editorApiDeps(),
): Promise<Response> {
  const authorized = await guard(req, deps);
  if (authorized instanceof Response) return authorized;

  const { id: claimId } = await ctx.params;
  const editor = await namedEditorialReviewer(deps);
  if (editor instanceof Response) return editor;

  const publication = await deps.publish.publishPinned(claimId, editor);

  await auditMutation(deps.repos, {
    action: "publication.pin",
    entityType: "publication",
    entityId: publication.id,
    after: publication,
  });
  return Response.json({ publication });
}
