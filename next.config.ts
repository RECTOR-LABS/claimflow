import type { NextConfig } from "next";

import { EMBED_CSP } from "./src/lib/csp";

// Route-scoped security headers (plan Task 35, §11 CSP matrices): the
// embed-surface policy is applied verbatim to the embed card and to the
// public evidence URL. Headers evaluate on the pre-rewrite path, so the
// `/evidence/{claimId}.json` rule reaches the request before the
// middleware rewrite onto /api/evidence/{claimId} — the embed surface keeps
// its frozen policy while every other route answers to the middleware's
// nonce policy.

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/embed/:path*",
        headers: [
          { key: "Content-Security-Policy", value: EMBED_CSP },
        ],
      },
      {
        source: "/evidence/:path*.json",
        headers: [
          { key: "Content-Security-Policy", value: EMBED_CSP },
        ],
      },
    ];
  },
};

export default nextConfig;
