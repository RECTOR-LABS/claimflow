import { NextResponse, type NextRequest } from "next/server";

import { nonceCsp } from "@/lib/csp";

// CSP middleware (plan Task 35, §11 CSP matrices): every app route renders
// with a per-request nonce policy — the nonce is base64 over a random UUID
// per the Next.js 15 CSP guide. The policy is set both on the response and
// on the forwarded request headers: Next parses the request CSP during SSR
// and attaches the nonce to its framework/flight scripts, and `x-nonce`
// carries it for any manual script tag. The embed and cron surfaces are
// matcher-excluded — the embed card and the pinned evidence JSON answer to
// the frozen §11.1 policy from next.config.ts, and the cron routes keep
// their bearer guard untouched.

/** The public evidence URL `/evidence/{claimId}.json` is rewritten onto the
 * pinned-bundle route handler (§9.3): a page.tsx and a route.ts cannot
 * share the /evidence/[claimId] segment. Claim ids are server-minted slugs
 * (`claim_{rwaId}_{cohortHash}_{bucketMs}`), so the capture admits exactly
 * that alphabet — anything else falls through and 404s downstream. */
const EVIDENCE_JSON = /^\/evidence\/([A-Za-z0-9_-]+)\.json$/;

/** One literal for the exclusion set: the production matcher below and the
 * direct-invocation guard derive from it. The matcher source must be a
 * build-time literal for Next's static analysis, so the guard compiles its
 * own RegExp from the exported config instead of repeating the string. The
 * asset extensions are the public files (favicon, brand marks, embed
 * styles); `.json` is deliberately absent — the evidence URL must reach
 * the middleware to be rewritten. `api/evidence` is excluded so a direct
 * GET /api/evidence/{claimId} serves the route handler's explicit EMBED_CSP
 * alone — the app nonce policy must not stack a stricter frame-ancestors on
 * top of the §11.1 embed contract; the /evidence/{claimId}.json rewrite
 * path is unaffected and still matches. */
export const config = {
  matcher: [
    {
      source:
        "/((?!embed|api/cron|api/evidence|_next/static|_next/image|favicon.ico|.*\\.(?:css|js|map|txt|xml|svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)",
    },
  ],
};

const MATCHED = new RegExp(`^${config.matcher[0].source}$`);

export function middleware(request: NextRequest): NextResponse {
  // The evidence surface is an embed surface: return the rewrite before any
  // nonce/CSP is attached, so the §11.1 policy that next.config headers
  // applies on the pre-rewrite path is never overwritten by the app policy.
  const evidence = EVIDENCE_JSON.exec(request.nextUrl.pathname);
  if (evidence !== null) {
    return NextResponse.rewrite(
      new URL(`/api/evidence/${evidence[1]}`, request.url),
    );
  }

  // Mirror of the production matcher: the Next server skips these paths
  // before middleware runs; the guard keeps a direct invocation equally
  // inert on surfaces that own their policies.
  if (!MATCHED.test(request.nextUrl.pathname)) {
    return NextResponse.next();
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = nonceCsp(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}
