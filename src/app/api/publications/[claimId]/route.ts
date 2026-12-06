import { PublicationsResponseSchema } from "@/lib/api/contracts";
import { PUBLIC_RATE_LIMIT_PER_MIN, rateLimit } from "@/lib/api/rate-limit";
import { apiError, apiOk } from "@/lib/api/respond";
import { apiDeps, type ApiDeps } from "@/lib/api/runtime";

// §11.1 GET /api/publications/{claimId} — the publication versions, review
// state, and canonical URL. The repository exposes the newest version; a
// VERIFIED candidate with no publication yet serves `latest: null` — an
// unpublished claim is honest, never fabricated. An unknown claim is a 404.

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

  const latest = await deps.repos.publications.latestByClaimId(claimId);
  return apiOk(PublicationsResponseSchema, {
    claimId,
    latest:
      latest === null
        ? null
        : {
            id: latest.id,
            version: latest.version,
            createdAt: latest.createdAt,
            createdBy: latest.createdBy,
            reviewStatus: latest.reviewStatus,
            evidenceBundleHash: latest.evidenceBundleHash,
            embedKind: latest.embedKind,
            // The publication's canonical landing is the claim page.
            canonicalUrl: `/claims/${claimId}`,
          },
  });
}
