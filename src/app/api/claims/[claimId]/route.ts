import { ClaimResponseSchema } from "@/lib/api/contracts";
import { PUBLIC_RATE_LIMIT_PER_MIN, rateLimit } from "@/lib/api/rate-limit";
import { apiError, apiOk } from "@/lib/api/respond";
import { apiDeps, type ApiDeps } from "@/lib/api/runtime";
import { RWAS_LIST_CACHE_KEY } from "@/lib/cg/client";
import { RwaListSchema } from "@/lib/cg/schemas";
import { excessDivergence } from "@/lib/formula/score";
import { renderClaimSentence } from "@/lib/prose/templates";

// §11.1 GET /api/claims/{claimId} — the claim card payload: the immutable
// computed fields exactly as stored, the evaluation-rendered claim sentence,
// and the public evidence-bundle URL. Computed values are served immutable
// — there is no write path and the UI disables them (PRD §11).

export async function GET(
  req: Request,
  ctx: { params: Promise<{ claimId: string }> },
  deps: ApiDeps = apiDeps(),
): Promise<Response> {
  const limited = rateLimit(req, { perMin: PUBLIC_RATE_LIMIT_PER_MIN });
  if (limited !== null) return limited;

  const { claimId } = await ctx.params;
  const claim = await deps.repos.claims.byId(claimId);
  if (claim === null) return apiError("NOT_FOUND", "No such claim.");

  const [issuer, cohort, rwasList] = await Promise.all([
    deps.repos.issuers.byId(claim.issuerId),
    deps.repos.cohorts.byCohortHash(claim.cohortHash),
    deps.repos.cache.get(RWAS_LIST_CACHE_KEY),
  ]);

  // Sentence inputs missing from the claims row, resolved from reference
  // data; the raw ids are the honest fallback when reference data has not
  // landed (the ids are themselves computed JSON, so the template still
  // substitutes real values).
  const issuerName = issuer?.name ?? claim.issuerId;
  const peerCount = Math.max(0, (cohort?.issuerTokenIds.length ?? 1) - 1);
  const rwaName = resolveRwaName(rwasList?.payload, claim.canonicalId);

  return apiOk(ClaimResponseSchema, {
    claimId: claim.claimId,
    canonicalId: claim.canonicalId,
    issuerId: claim.issuerId,
    issuerName,
    rwaName,
    peerCount,
    formulaVersion: claim.formulaVersion,
    cohortHash: claim.cohortHash,
    baseHour: claim.baseHour,
    asOf: claim.asOf,
    completedAt: claim.completedAt,
    sign: claim.sign,
    currentDivergence: claim.currentDivergence,
    medianDivergence: claim.medianDivergence,
    mad: claim.mad,
    robustScore: claim.robustScore,
    excessDivergence: excessDivergence(claim.currentDivergence, claim.medianDivergence),
    persistenceCount: claim.persistenceCount,
    evidenceGrade: claim.evidenceGrade,
    status: claim.status,
    counterarguments: claim.counterarguments,
    claimSentence: renderClaimSentence({
      asOf: claim.asOf,
      issuerName,
      divergence: claim.currentDivergence,
      peerCount,
      rwaName,
      robustScore: claim.robustScore,
      persistenceCount: claim.persistenceCount,
    }),
    // The public URL (§11.1); middleware rewrites the .json path onto the
    // API route that serves the pinned bundle (plan ADR row, Task 31).
    evidenceUrl: `/evidence/${claim.claimId}.json`,
  });
}

/**
 * The underlying's canonical name from the cached `/rwas/list` — a display
 * name only. A missing or malformed cached list falls back to the
 * canonicalId; the list never gates a claim's served data.
 */
function resolveRwaName(payload: unknown, canonicalId: string): string {
  const parsed = RwaListSchema.safeParse(payload);
  return parsed.success ? (parsed.data.find((row) => row.id === canonicalId)?.name ?? canonicalId) : canonicalId;
}
