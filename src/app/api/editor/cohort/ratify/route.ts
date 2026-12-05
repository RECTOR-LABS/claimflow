import { z } from "zod";
import { freezeCohort } from "@/lib/cohort/freeze";
import { auditMutation, editorError, parseJson } from "@/lib/editor/http";
import { guard } from "@/lib/editor/guard";
import { editorApiDeps, type EditorApiDeps } from "@/lib/editor/port";
import { nowIso, type CohortInsert } from "@/lib/repositories/types";

// §3.4 step 7 / §11.2 POST /api/editor/cohort/ratify — the per-member
// cohort freeze. The server computes the cohortHash over the pinned inputs
// (membership is a set, the hash never covers the wall clock), so the
// editor ratifies a freeze instead of authoring a hash. An already-frozen
// hash returns the stored row untouched — a frozen cohort is immutable;
// a changed membership yields a new hash and a new row, never a mutation.

const FreezeSchema = z
  .object({
    canonicalId: z.string().min(1),
    targetIssuerId: z.string().min(1),
    issuerIds: z.array(z.string().min(1)).min(1),
    baseHour: z.number().int(),
    issuerTokenIds: z.array(z.string().min(1)).min(1),
    completeBucketCount: z.number().int().min(0),
  })
  .strict();

export async function POST(
  req: Request,
  _ctx: unknown,
  deps: EditorApiDeps = editorApiDeps(),
): Promise<Response> {
  const authorized = await guard(req, deps);
  if (authorized instanceof Response) return authorized;

  const parsed = FreezeSchema.safeParse(await parseJson(req));
  if (!parsed.success) {
    return editorError(
      400,
      "INVALID_BODY",
      "Expected { canonicalId, targetIssuerId, issuerIds, baseHour, issuerTokenIds, completeBucketCount }.",
    );
  }
  const input = parsed.data;

  const frozen = freezeCohort({
    canonicalId: input.canonicalId,
    targetIssuerId: input.targetIssuerId,
    issuerIds: input.issuerIds,
    baseHour: input.baseHour,
  });
  const existing = await deps.repos.cohorts.byCohortHash(frozen.cohortHash);
  if (existing !== null) {
    // Frozen means frozen: the stored row is returned, never rewritten.
    await auditMutation(deps.repos, {
      action: "cohort.ratify",
      entityType: "cohort",
      entityId: frozen.cohortHash,
      before: existing,
      after: existing,
    });
    return Response.json({ cohort: existing, frozen: true });
  }

  const cohort: CohortInsert = {
    cohortHash: frozen.cohortHash,
    canonicalId: frozen.canonicalId,
    issuerTokenIds: [...input.issuerTokenIds].sort(),
    baseHour: frozen.baseHour,
    formulaVersion: frozen.formulaVersion,
    createdAt: nowIso(),
    completeBucketCount: input.completeBucketCount,
  };
  await deps.repos.cohorts.put(cohort);

  await auditMutation(deps.repos, {
    action: "cohort.ratify",
    entityType: "cohort",
    entityId: frozen.cohortHash,
    after: cohort,
  });
  return Response.json({ cohort, frozen: false });
}
