import { z } from "zod";
import { statusMessage, type Status } from "@/lib/status";

// Sanitized API responses (plan Task 16): designed JSON errors that never
// echo an upstream body, and a serve path that parses every payload against
// its contract before it leaves the process — a route can never emit
// contract-breaking JSON, even from corrupted stored data.

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8" };

/**
 * A designed JSON error: `code` is the closed §9.2 value (or the HTTP-level
 * `NOT_FOUND`), `message` is our own user-visible copy, `detail` optional
 * context. No upstream body, stack trace, or internal path is ever included.
 */
export function apiError(status: Status | "NOT_FOUND", detail?: string): Response {
  const code = status;
  const message =
    status === "NOT_FOUND" ? "No such resource." : statusMessage(status);
  const httpStatus = status === "NOT_FOUND" ? 404 : 503;
  return Response.json(
    { error: { code, message, ...(detail === undefined ? {} : { detail }) } },
    { status: httpStatus, headers: JSON_HEADERS },
  );
}

/**
 * Serve `data` through its response contract: the payload is parsed (and
 * therefore shaped) before it is serialized, so the wire format matches the
 * published schema exactly. A parse failure is the closed SCHEMA_DRIFT
 * status — fail closed, never serve a contract-breaking body.
 */
export function apiOk(schema: z.ZodType, data: unknown): Response {
  const parsed = schema.safeParse(data);
  if (!parsed.success) return apiError("SCHEMA_DRIFT", "response contract violated");
  return Response.json(parsed.data, { headers: JSON_HEADERS });
}
