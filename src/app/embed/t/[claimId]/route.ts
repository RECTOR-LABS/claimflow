import { EVIDENCE_CACHE_CONTROL } from "@/app/api/evidence/[claimId]/route";
import { EMBED_CSP } from "@/lib/csp";
import {
  PUBLIC_RATE_LIMIT_PER_MIN,
  rateLimit,
} from "@/lib/api/rate-limit";
import { apiDeps, type ApiDeps } from "@/lib/api/runtime";
import { brandRamp, buildBrandCss, type BrandRamp } from "@/lib/embed/theme";

// §11.1 GET /embed/t/{claimId} (plan Task 32, SPEC-FE §1.5): the per-edition
// brand variables as `text/css`, generated per request (no FS). The embed
// scope's light overrides come from `issuers.brandColor`, the dark overrides
// from `darkBrandColor`; an issuer without a stored color emits nothing and
// the generated token file's `--primary` applies by absence. Like the pinned
// bundle itself, the edition's brand vars are claim-addressed immutable
// (T29 ruling): one claimId serves one ramp forever.

/** One stored color's ramp, or null when nothing is stored or the stored
 * value is malformed — the fallback to the token default is data-driven. */
function ramp(hex: string | null | undefined): BrandRamp | null {
  if (hex === null || hex === undefined) return null;
  try {
    return brandRamp(hex);
  } catch {
    return null;
  }
}

export async function GET(
  req: Request,
  ctx: { params: Promise<{ claimId: string }> },
  deps: ApiDeps = apiDeps(),
): Promise<Response> {
  const limited = rateLimit(req, { perMin: PUBLIC_RATE_LIMIT_PER_MIN });
  if (limited !== null) return limited;

  const { claimId } = await ctx.params;
  const claim = await deps.repos.claims.byId(claimId);
  if (claim === null || claim.status !== "VERIFIED") {
    return new Response("not found\n", { status: 404 });
  }
  const issuer = await deps.repos.issuers.byId(claim.issuerId);
  const light = ramp(issuer?.brandColor);
  const dark = ramp(issuer?.darkBrandColor);
  const css = buildBrandCss(light, dark);

  return new Response(css, {
    headers: {
      "content-type": "text/css; charset=utf-8",
      "cache-control": EVIDENCE_CACHE_CONTROL,
      "content-security-policy": EMBED_CSP,
    },
  });
}
