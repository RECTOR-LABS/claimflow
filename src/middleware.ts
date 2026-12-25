import { NextResponse, type NextRequest } from "next/server";

import { nonceCsp } from "@/lib/csp";

// CSP middleware (plan Task 35, §11 CSP matrices): every app route renders
// with a per-request nonce policy — the nonce is base64 over a random UUID
// per the Next.js 15 CSP guide. The policy is set both on the response and
// on the forwarded request headers: Next parses the request CSP during SSR
// and attaches the nonce to its framework/flight scripts, and `x-nonce`
// The embed surface is matcher-excluded — the embed card answers to the
// frozen §11.1 policy from next.config.ts. The /api/* gate runs first
// regardless of the matcher (see below): parked routes answer 410 before
// any handler, provider, or database call.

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
 * the middleware to be rewritten. `/api/*` is deliberately NOT excluded:
 * it must reach the middleware so the parked gate below can answer 410
 * before any route handler runs. */
export const config = {
  matcher: [
    {
      source:
        "/((?!embed|_next/static|_next/image|favicon.ico|.*\\.(?:css|js|map|txt|xml|svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)",
    },
  ],
};

const MATCHED = new RegExp(`^${config.matcher[0].source}$`);

export function middleware(request: NextRequest): NextResponse {
  // Parked gate: every /api/* route — and the /evidence/{claimId}.json
  // public URL that rewrites onto /api/evidence/* — answers 410 while the
  // project is parked (hackathon wind-down). Internal rewrites do not
  // re-run middleware, so the evidence URL must be gated here, before the
  // rewrite return, or a real claimId would still serve the stored bundle
  // (DB read) with 200. Fires before the evidence rewrite, the matcher
  // guard, and any handler/provider/DB call. Set API_PARKED=0 to
  // re-enable the API surface.
  const isApi = request.nextUrl.pathname.startsWith("/api/");
  const isEvidenceJson = EVIDENCE_JSON.test(request.nextUrl.pathname);
  if ((isApi || isEvidenceJson) && process.env.API_PARKED !== "0") {
    return NextResponse.json(
      { status: "parked", reason: "project parked — hackathon wind-down 2026-12-25" },
      { status: 410 },
    );
  }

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
