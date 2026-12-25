import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { middleware } from "@/middleware";

function request(path: string): NextRequest {
  return new NextRequest(new URL(`https://claimflow.rectorspace.com${path}`));
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("middleware API parked gate", () => {
  it("returns 410 parked JSON for /api/* by default", async () => {
    const response = middleware(request("/api/health/db"));
    expect(response.status).toBe(410);
    expect(response.headers.get("Content-Type")).toContain("application/json");
    expect(await response.json()).toEqual({
      status: "parked",
      reason: "project parked — hackathon wind-down 2026-12-25",
    });
  });

  it("returns 410 for nested and cron paths", () => {
    expect(middleware(request("/api/editor/login")).status).toBe(410);
    expect(middleware(request("/api/cron/snapshot")).status).toBe(410);
    expect(middleware(request("/api/evidence/claim_x_1_2")).status).toBe(410);
    // the public evidence URL rewrites onto /api/evidence/* internally and
    // does not re-run middleware, so the gate must catch it pre-rewrite
    expect(middleware(request("/evidence/claim_x_1_2.json")).status).toBe(410);
  });

  it("passes page routes through", () => {
    const response = middleware(request("/"));
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Security-Policy")).toContain(
      "script-src 'self' 'nonce-",
    );
  });

  it("disables the gate when API_PARKED=0", () => {
    vi.stubEnv("API_PARKED", "0");
    const response = middleware(request("/api/health/db"));
    expect(response.status).toBe(200);
    expect(response.headers.get("x-nextjs-middleware-rewrite")).toBeNull();
  });
});
