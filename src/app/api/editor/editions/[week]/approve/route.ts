import { requireEnv } from "@/lib/env";
import { auditMutation, editorError, namedEditorialReviewer } from "@/lib/editor/http";
import { guard } from "@/lib/editor/guard";
import { editorApiDeps, type EditorApiDeps } from "@/lib/editor/port";
import { nowIso, type Edition } from "@/lib/repositories/types";

// §11.2 POST /api/editor/editions/{week}/approve — the step that turns the
// week's draft into the published edition: reviewedBy, reviewedAt,
// publishedAt, and canonicalUrl = ${PUBLIC_BASE_URL}/editions/{week}.
// Session + CSRF + audit, same contract as every editor mutation; a
// published edition is immutable, so a second approve is a 409.

export async function POST(
  req: Request,
  ctx: { params: Promise<{ week: string }> },
  deps: EditorApiDeps = editorApiDeps(),
): Promise<Response> {
  const authorized = await guard(req, deps);
  if (authorized instanceof Response) return authorized;

  const { week } = await ctx.params;
  const edition = await deps.repos.editions.byWeek(week);
  if (edition === null) return editorError(404, "NOT_FOUND", "No such edition.");
  if (edition.publishedAt !== null) {
    return editorError(
      409,
      "ALREADY_PUBLISHED",
      "This edition is already published; a published edition is immutable.",
    );
  }

  const reviewer = await namedEditorialReviewer(deps);
  if (reviewer instanceof Response) return reviewer;

  const at = nowIso();
  const updated: Edition = {
    ...edition,
    reviewedBy: reviewer,
    reviewedAt: at,
    publishedAt: at,
    canonicalUrl: `${requireEnv("PUBLIC_BASE_URL")}/editions/${week}`,
  };
  await deps.repos.editions.upsert(updated);

  await auditMutation(deps.repos, {
    action: "edition.approve",
    entityType: "edition",
    entityId: week,
    before: edition,
    after: updated,
  });
  return Response.json({ edition: updated });
}
