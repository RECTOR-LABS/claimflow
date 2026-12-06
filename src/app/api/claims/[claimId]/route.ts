import {
  ClaimResponseSchema,
} from "@/lib/api/contracts";
import { composeClaimPayload } from "@/lib/api/claim-payload";
import { PUBLIC_RATE_LIMIT_PER_MIN, rateLimit } from "@/lib/api/rate-limit";
import { apiError, apiOk } from "@/lib/api/respond";
import { apiDeps, type ApiDeps } from "@/lib/api/runtime";

// §11.1 GET /api/claims/{claimId} — the claim card payload: the immutable
// computed fields exactly as stored, the evaluation-rendered claim sentence,
// and the public evidence-bundle URL. Computed values are served immutable
// — there is no write path and the UI disables them (PRD §11). The payload
// composition itself lives in src/lib/api/claim-payload.ts, shared with the
// embed route (Task 32) so every claim surface renders the same composed
// values from the same stored fields.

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

  return apiOk(ClaimResponseSchema, await composeClaimPayload(deps.repos, claim));
}
