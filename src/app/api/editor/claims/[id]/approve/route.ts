import { z } from "zod";
import { auditMutation, editorError, namedEditorialReviewer, parseJson } from "@/lib/editor/http";
import { guard } from "@/lib/editor/guard";
import {
  NotNewEvaluationError,
  PinnedImmutableError,
  ReviewerNotNamedError,
} from "@/lib/pipeline/publish";
import { ORIGINALITY_RUBRIC, editorApiDeps, type EditorApiDeps } from "@/lib/editor/port";
import type { OriginalityScore, Publication } from "@/lib/repositories/types";

// §9.3 / §11.2 POST /api/editor/claims/{id}/approve — the publish gate.
// The server computes the rubric total from the five 0–2 answers (a
// claimed total in the body is accepted but never trusted) and publishes
// latest-verified through the port only when the gate passes: total ≥ 8
// with no zero answer, on a VERIFIED claim, with a named editorial
// reviewer — who lands in Publication.createdBy.

const AnswerSchema = z
  .number()
  .int()
  .min(ORIGINALITY_RUBRIC.scale.min)
  .max(ORIGINALITY_RUBRIC.scale.max);
const ApproveSchema = z
  .object({
    answers: z.tuple([AnswerSchema, AnswerSchema, AnswerSchema, AnswerSchema, AnswerSchema]),
    // Present to expose claimed totals as untrusted; never read below.
    total: z.number().int().optional(),
  })
  .strict();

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
  if (claim.status !== "VERIFIED") {
    return editorError(
      403,
      "CLAIM_NOT_VERIFIED",
      "Only a VERIFIED claim can be approved for publication.",
    );
  }

  const parsed = ApproveSchema.safeParse(await parseJson(req));
  if (!parsed.success) {
    return editorError(
      400,
      "INVALID_BODY",
      `Expected { answers: [five integers ${ORIGINALITY_RUBRIC.scale.min}–${ORIGINALITY_RUBRIC.scale.max}] }; a claimed total is ignored.`,
    );
  }
  const { answers } = parsed.data;
  const total = answers.reduce((sum, answer) => sum + answer, 0);
  if (
    total < ORIGINALITY_RUBRIC.publishMinTotal ||
    answers.some((answer) => answer === 0)
  ) {
    return editorError(
      403,
      "ORIGINALITY_GATE",
      `Publishing requires an originality total of at least ${ORIGINALITY_RUBRIC.publishMinTotal}/${ORIGINALITY_RUBRIC.questions * ORIGINALITY_RUBRIC.scale.max} with no zero answer.`,
    );
  }

  // The reviewer is resolved before anything is stored: a missing name
  // fails the whole approval, leaving no half-written state.
  const editor = await namedEditorialReviewer(deps);
  if (editor instanceof Response) return editor;

  const score: OriginalityScore = { claimId, answers, total };
  await deps.repos.originality.put(score);

  let publication: Publication;
  try {
    publication = await deps.publish.publishLatestVerified(claimId, editor);
  } catch (error) {
    // The score is already stored, so a publish failure is a partial
    // mutation: the attempt must still leave its audit trail (§11.2, every
    // mutation writes an AuditEvent), and the route answers with the
    // designed error instead of a raw failure. The publication service's
    // designed rejections map to their own codes; anything else is a
    // service failure.
    await auditMutation(deps.repos, {
      action: "claim.approve_failed",
      entityType: "claim",
      entityId: claimId,
      before: claim,
    });
    if (error instanceof NotNewEvaluationError || error instanceof PinnedImmutableError) {
      return editorError(409, "ALREADY_PUBLISHED", error.message);
    }
    if (error instanceof ReviewerNotNamedError) {
      return editorError(403, "REVIEWER_NOT_NAMED", error.message);
    }
    return editorError(
      503,
      "PUBLICATION_FAILED",
      "The publication service rejected the approval; the attempt is audited and the claim is unchanged.",
    );
  }

  await auditMutation(deps.repos, {
    action: "claim.approve",
    entityType: "claim",
    entityId: claimId,
    before: claim,
    after: publication,
  });
  return Response.json({ publication, originality: score });
}
