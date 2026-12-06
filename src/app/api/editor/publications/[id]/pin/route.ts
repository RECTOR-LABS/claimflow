import { auditMutation, namedEditorialReviewer, editorError } from "@/lib/editor/http";
import { guard } from "@/lib/editor/guard";
import {
  ClaimNotFoundError,
  ClaimNotVerifiedError,
  NoPublicationHeadError,
  PinnedImmutableError,
  ReviewerNotNamedError,
} from "@/lib/pipeline/publish";
import { editorApiDeps, type EditorApiDeps } from "@/lib/editor/port";
import type { Publication } from "@/lib/repositories/types";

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

  let publication: Publication;
  try {
    publication = await deps.publish.publishPinned(claimId, editor);
  } catch (error) {
    // The publication service's designed rejections answer with their own
    // codes; anything else is a service failure. Nothing was written.
    if (error instanceof ClaimNotFoundError || error instanceof NoPublicationHeadError) {
      return editorError(404, "NOT_FOUND", error.message);
    }
    if (error instanceof ClaimNotVerifiedError) {
      return editorError(403, "CLAIM_NOT_VERIFIED", error.message);
    }
    if (error instanceof PinnedImmutableError) {
      return editorError(409, "ALREADY_PUBLISHED", error.message);
    }
    if (error instanceof ReviewerNotNamedError) {
      return editorError(403, "REVIEWER_NOT_NAMED", error.message);
    }
    return editorError(
      503,
      "PUBLICATION_FAILED",
      "The publication service rejected the pin; the claim is unchanged.",
    );
  }

  await auditMutation(deps.repos, {
    action: "publication.pin",
    entityType: "publication",
    entityId: publication.id,
    after: publication,
  });
  return Response.json({ publication });
}
