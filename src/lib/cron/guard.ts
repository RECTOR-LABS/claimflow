import { timingSafeEqual } from "node:crypto";
import { optionalEnv } from "@/lib/env";

// Cron bearer guard (plan Task 15, SPEC-BE §10): every scheduled path
// target arrives as GET with `Authorization: Bearer ${CRON_SECRET}`. The
// guard is the first statement of every cron route; a missing secret and a
// mismatching header return the same 401 JSON body, so the response never
// reveals whether the deployment has a secret configured.

/**
 * Reject with a 401 JSON response when `CRON_SECRET` is unset or the
 * request's bearer token does not match it; return `null` when authorized.
 */
export function assertCronAuth(req: Request): Response | null {
  const secret = optionalEnv("CRON_SECRET");
  if (secret === undefined) return unauthorized();
  const bearer = bearerOf(req.headers.get("authorization"));
  if (bearer === null || !matchesSecret(bearer, secret)) return unauthorized();
  return null;
}

function unauthorized(): Response {
  return Response.json({ error: "unauthorized" }, { status: 401 });
}

function bearerOf(header: string | null): string | null {
  if (header === null) return null;
  const [scheme, token] = header.split(" ");
  return scheme === "Bearer" && token !== undefined && token !== "" ? token : null;
}

/** Length-checked constant-time comparison — never leak the secret's shape. */
function matchesSecret(candidate: string, secret: string): boolean {
  const left = Buffer.from(candidate, "utf8");
  const right = Buffer.from(secret, "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
}
