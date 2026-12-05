import { z } from "zod";
import { STATUS_VALUES, type Status } from "@/lib/status";
import { auditMutation, editorError, parseJson } from "@/lib/editor/http";
import { guard } from "@/lib/editor/guard";
import { editorApiDeps, type EditorApiDeps } from "@/lib/editor/port";

// §11.2 POST /api/editor/claims/{id}/reject — rejects a candidate with a
// reason code that must be a closed §9.2 status value. The rejection is
// audited; the reason travels in the audit row's after hash.

const RejectSchema = z.object({ reason: z.string().min(1) }).strict();

function isStatusValue(value: string): value is Status {
  return (STATUS_VALUES as readonly string[]).includes(value);
}

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
  deps: EditorApiDeps = editorApiDeps(),
): Promise<Response> {
  const authorized = await guard(req, deps);
  if (authorized instanceof Response) return authorized;

  const { id: claimId } = await ctx.params;
  const claim = await deps.repos.claims.byId(claimId);
  if (claim === null) return editorError(404, "NOT_FOUND", "No such claim.");

  const parsed = RejectSchema.safeParse(await parseJson(req));
  if (!parsed.success) {
    return editorError(400, "INVALID_BODY", "Expected { reason: <§9.2 status code> }.");
  }
  if (!isStatusValue(parsed.data.reason)) {
    return editorError(
      400,
      "INVALID_REASON",
      "The rejection reason must be a §9.2 status code from the closed enum.",
    );
  }

  await auditMutation(deps.repos, {
    action: "claim.reject",
    entityType: "claim",
    entityId: claimId,
    before: claim,
    after: { claimId, reason: parsed.data.reason },
  });
  return Response.json({ ok: true, claimId, reason: parsed.data.reason });
}
