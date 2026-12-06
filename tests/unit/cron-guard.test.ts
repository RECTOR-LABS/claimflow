import { afterEach, describe, expect, it } from "vitest";
import { assertCronAuth } from "@/lib/cron/guard";

// Cron bearer guard (plan Task 15): every scheduled path target arrives as
// GET with `Authorization: Bearer ${CRON_SECRET}`. A missing secret and a
// mismatching header both reject with 401 JSON — fail closed, with no
// signal that distinguishes an unset secret from a wrong one.

const SECRET = "test-cron-secret";

function requestWith(authorization?: string): Request {
  return new Request("https://claimflow.rectorspace.com/api/cron/snapshot", {
    headers: authorization === undefined ? {} : { authorization },
  });
}

describe("cron bearer guard", () => {
  const original = process.env.CRON_SECRET;

  afterEach(() => {
    if (original === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = original;
  });

  it("missing secret rejects with 401", async () => {
    delete process.env.CRON_SECRET;
    const response = assertCronAuth(requestWith(`Bearer ${SECRET}`));
    expect(response).not.toBeNull();
    expect(response?.status).toBe(401);
    await expect(response?.json()).resolves.toEqual({ error: "unauthorized" });
  });

  it("wrong bearer rejects with 401", () => {
    process.env.CRON_SECRET = SECRET;
    expect(assertCronAuth(requestWith("Bearer nope"))?.status).toBe(401);
    expect(assertCronAuth(requestWith(undefined))?.status).toBe(401);
    expect(assertCronAuth(requestWith("Basic nope"))?.status).toBe(401);
    // Scheme matching is exact — a case variant is not the header Vercel sends.
    expect(assertCronAuth(requestWith(`bearer ${SECRET}`))?.status).toBe(401);
  });

  it("correct bearer passes (returns null)", () => {
    process.env.CRON_SECRET = SECRET;
    expect(assertCronAuth(requestWith(`Bearer ${SECRET}`))).toBeNull();
  });
});
