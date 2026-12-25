import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

afterEach(() => {
  vi.unstubAllEnvs();
});

import { EMBED_CSP, nonceCsp } from "@/lib/csp";
import { config, middleware } from "@/middleware";

// §11 CSP matrices (plan Task 35): the app surface carries a per-request
// nonce policy; the embed surface (embed card + evidence JSON) carries the
// frozen zero-script policy. Middleware rewrites the public evidence URL
// onto the pinned-bundle route handler and stamps the nonce policy on every
// other app route; the embed and cron surfaces are matcher-excluded and
// stay inert under a direct invocation too.

describe("csp policies", () => {
  it("app csp carries nonce and strict dynamic", () => {
    expect(nonceCsp("QmFzZTY0Tm9uY2U=")).toBe(
      "script-src 'self' 'nonce-QmFzZTY0Tm9uY2U=' 'strict-dynamic'; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
    );
  });

  it("embed csp matches the section 11.1 policy exactly", () => {
    expect(EMBED_CSP).toBe(
      "default-src 'none'; img-src 'self'; style-src 'self'; script-src 'none'; connect-src 'none'; frame-ancestors *",
    );
  });
});

describe("middleware", () => {
  it("middleware skips embed paths", () => {
    // the production matcher excludes the embed surface outright; /api/*
    // is deliberately NOT excluded so the parked gate can answer 410
    // before any route handler runs
    expect(config.matcher).toHaveLength(1);
    const source = (config.matcher as readonly { source: string }[])[0]
      .source;
    for (const excluded of [
      "embed",
      "_next/static",
      "_next/image",
      "favicon.ico",
    ]) {
      expect(source).toContain(excluded);
    }
    for (const included of ["api/cron", "api/evidence"]) {
      expect(source).not.toContain(included);
    }

    // a direct invocation stays inert on the embed surface — no app nonce
    // policy stacked on top of the frozen §11.1 policy
    const embed = middleware(new NextRequest("http://localhost/embed/claim_x"));
    expect(embed.headers.get("content-security-policy")).toBeNull();
    expect(embed.headers.get("x-middleware-request-x-nonce")).toBeNull();

    // /api/* paths are gated by the parked gate: 410 with no CSP attached
    for (const path of [
      "/api/cron/snapshot",
      "/api/evidence/claim_gold_abc_1",
    ]) {
      const response = middleware(new NextRequest(`http://localhost${path}`));
      expect(response.status).toBe(410);
      expect(response.headers.get("content-security-policy")).toBeNull();
    }
  });

  it("middleware rewrites evidence json to the api route", () => {
    // API_PARKED=0: the parked gate would otherwise answer 410 pre-rewrite
    vi.stubEnv("API_PARKED", "0");
    const response = middleware(
      new NextRequest("http://localhost/evidence/claim_gold_abc_1.json"),
    );
    expect(response.headers.get("x-middleware-rewrite")).toBe(
      "http://localhost/api/evidence/claim_gold_abc_1",
    );
    // the rewrite returns before any app policy is attached, so the
    // embed-surface policy from next.config headers — evaluated on the
    // pre-rewrite path — is never overwritten by the app policy
    expect(response.headers.get("content-security-policy")).toBeNull();
    expect(response.headers.get("x-middleware-request-x-nonce")).toBeNull();
  });

  it("middleware forwards csp and nonce on request headers", () => {
    const response = middleware(new NextRequest("http://localhost/"));
    const nonce = response.headers.get("x-middleware-request-x-nonce");
    expect(nonce).toBeTruthy();
    expect(
      response.headers.get("x-middleware-request-content-security-policy"),
    ).toBe(nonceCsp(nonce as string));
  });

  it("middleware sets the nonce header on app routes", () => {
    const response = middleware(
      new NextRequest("http://localhost/editor/watchlist"),
    );
    const csp = response.headers.get("content-security-policy");
    expect(csp).toContain("'strict-dynamic'");
    const nonce = /'nonce-([^']+)'/.exec(csp ?? "")?.[1];
    expect(nonce).toBeTruthy();
    // the nonce is base64 over a random UUID, per the Next.js 15 CSP guide
    expect(Buffer.from(nonce as string, "base64").toString("utf8")).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    expect(response.headers.get("x-middleware-request-x-nonce")).toBe(nonce);
  });
});

describe("layout", () => {
  it("layout opts into dynamic rendering", () => {
    // With a nonce CSP every page renders per request: a statically
    // pre-rendered page would carry a build-time nonce that matches no
    // runtime request, so the root layout awaits next/server's
    // connection() to opt the whole tree into dynamic rendering.
    const source = readFileSync(
      resolve(process.cwd(), "src/app/layout.tsx"),
      "utf8",
    );
    expect(source).toMatch(
      /import\s*{[^}]*\bconnection\b[^}]*}\s*from\s*"next\/server"/,
    );
    expect(source).toContain("await connection();");
  });
});
