import { z } from "zod";
import { auditMutation, editorError, parseJson } from "@/lib/editor/http";
import { guard } from "@/lib/editor/guard";
import { editorApiDeps, type EditorApiDeps } from "@/lib/editor/port";
import type { Edition } from "@/lib/repositories/types";

// §11 / §11.2 PATCH /api/editor/editions/{week}/prose — prose fields only.
// The edition's computed JSON (claim, rejection, selection, review stamps,
// canonical URL) is immutable server-side and disabled in the UI (PRD
// §11): any other field name in the patch is a 403 — and the attempt is
// audited — before anything is written.

const PROSE_FIELD = "bodyMarkdown";

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ week: string }> },
  deps: EditorApiDeps = editorApiDeps(),
): Promise<Response> {
  const authorized = await guard(req, deps);
  if (authorized instanceof Response) return authorized;

  const { week } = await ctx.params;
  const edition = await deps.repos.editions.byWeek(week);
  if (edition === null) return editorError(404, "NOT_FOUND", "No such edition.");

  const body = await parseJson(req);
  if (body === null) {
    return editorError(400, "INVALID_BODY", `Expected { ${PROSE_FIELD} }.`);
  }
  const computed = Object.keys(body).filter((key) => key !== PROSE_FIELD);
  if (computed.length > 0) {
    await auditMutation(deps.repos, {
      action: "edition.prose_rejected",
      entityType: "edition",
      entityId: week,
      before: edition,
    });
    return editorError(
      403,
      "PROSE_FIELD_FORBIDDEN",
      `Computed fields are immutable server-side and disabled in the UI; only ${PROSE_FIELD} is editable (rejected: ${computed.join(", ")}).`,
    );
  }
  const parsed = z.object({ [PROSE_FIELD]: z.string() }).safeParse(body);
  if (!parsed.success) {
    return editorError(400, "INVALID_BODY", `${PROSE_FIELD} must be a string.`);
  }

  const updated: Edition = { ...edition, bodyMarkdown: parsed.data.bodyMarkdown };
  await deps.repos.editions.upsert(updated);

  await auditMutation(deps.repos, {
    action: "edition.prose_update",
    entityType: "edition",
    entityId: week,
    before: edition,
    after: updated,
  });
  return Response.json({ edition: updated });
}
