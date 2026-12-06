import { PUBLIC_RATE_LIMIT_PER_MIN, rateLimit } from "@/lib/api/rate-limit";
import { apiError } from "@/lib/api/respond";
import { apiDeps, type ApiDeps } from "@/lib/api/runtime";

// §11.1 GET /api/evidence/{claimId} — the stored evidence bundle (§12),
// served verbatim from the evidence_bundles head. The public
// `/evidence/{claimId}.json` URL is middleware-rewritten onto this route
// (a page.tsx and a route.ts cannot share the /evidence/[claimId] segment
// in App Router), so the response carries the §11.1 embed CSP and the
// immutable cache headers the published bundle URL promises: the served
// bytes are the hash-addressed record of a publication.

/** The frozen §11.1 embed CSP — the evidence surface is an embed surface. */
export const EVIDENCE_CSP =
  "default-src 'none'; img-src 'self'; style-src 'self'; script-src 'none'; connect-src 'none'; frame-ancestors *";

/** §9.3: the published bundle is hash-addressed content — cache forever. */
export const EVIDENCE_CACHE_CONTROL = "public, max-age=31536000, immutable";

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
  return Response.json(row.bundleJson, {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": EVIDENCE_CACHE_CONTROL,
      "content-security-policy": EVIDENCE_CSP,
    },
  });
}
