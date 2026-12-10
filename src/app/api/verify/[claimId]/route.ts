import { PUBLIC_RATE_LIMIT_PER_MIN, rateLimit } from "@/lib/api/rate-limit";
import { apiError } from "@/lib/api/respond";
import { apiDeps, type ApiDeps } from "@/lib/api/runtime";
import { EvidenceBundleResponseSchema } from "@/lib/api/contracts";
import { verifyBundle } from "@/lib/verify/recompute";

// GET /api/verify/[claimId] — the landing reproduce-panel's payload: run
// the repo's independent recomputation of record over the stored evidence
// bundle and return the published-vs-recomputed trace (§12, plan Task 45).
// Public and unauthenticated, like /api/evidence/[claimId]; carries no
// secrets — the trace is derived from the published bundle alone. A
// missing claim or an unusable bundle fails closed with the named error
// envelope, never a fabricated value.

export async function GET(
  req: Request,
  ctx: { params: Promise<{ claimId: string }> },
  deps: ApiDeps = apiDeps(),
): Promise<Response> {
  const limited = rateLimit(req, { perMin: PUBLIC_RATE_LIMIT_PER_MIN });
  if (limited !== null) return limited;

  const { claimId } = await ctx.params;
  const row = await deps.repos.evidence.getByClaimId(claimId);
  if (row === null) {
    return apiError("NOT_FOUND", `No evidence bundle exists for ${claimId}.`);
  }
  // Same contract the /api/evidence/[claimId] route serves under: the
  // stored JSON is parsed against evidence-schema@1 before any arithmetic
  // runs, so the verifier never draws unvalidated data.
  const parsed = EvidenceBundleResponseSchema.safeParse(row.bundleJson);
  if (!parsed.success) {
    return apiError(
      "UNIT_UNVERIFIED",
      `The stored bundle for ${claimId} does not match evidence-schema@1, so no independent recompute is offered.`,
    );
  }
  try {
    const trace = verifyBundle(parsed.data);
    return Response.json(trace, { headers: { "cache-control": "no-store" } });
  } catch (error: unknown) {
    // UNIT_UNVERIFIED is the closed §9.2 code closest to "the pinned record
    // cannot support the verification it promises".
    return apiError(
      "UNIT_UNVERIFIED",
      error instanceof Error
        ? `The stored bundle for ${claimId} cannot support an independent recompute: ${error.message}`
        : `The stored bundle for ${claimId} cannot support an independent recompute.`,
    );
  }
}
