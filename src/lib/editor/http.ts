import { createHash } from "node:crypto";
import { stableStringify } from "@/lib/cohort/freeze";
import { nowIso, type AuditEventInsert, type Repos } from "@/lib/repositories/types";
import type { EditorApiDeps } from "@/lib/editor/port";

// The editor surface's request/response kit (plan Task 17): one designed
// error envelope for every non-200 editor response, JSON body parsing that
// never throws on a malformed request, and the audit helper every §11.2
// mutation goes through — actor "editor", an ISO-8601 timestamp, and
// before/after hashes over the stable JSON form of the entity.

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8" };

/** The closed editor error codes; every non-200 editor response names one. */
export type EditorErrorCode =
  | "UNAUTHENTICATED"
  | "INVALID_CREDENTIALS"
  | "CSRF"
  | "INVALID_BODY"
  | "INVALID_REASON"
  | "PROSE_FIELD_FORBIDDEN"
  | "ORIGINALITY_GATE"
  | "CLAIM_NOT_VERIFIED"
  | "ALREADY_PUBLISHED"
  | "PUBLICATION_FAILED"
  | "REVIEWER_NOT_NAMED"
  | "NOT_FOUND";

/** A designed JSON error for the editor surface: code + message, nothing else. */
export function editorError(
  status: number,
  code: EditorErrorCode,
  message: string,
): Response {
  return Response.json({ error: { code, message } }, { status, headers: JSON_HEADERS });
}

/** SHA-256 over the stable JSON form — the audit row's before/after evidence. */
export function entityHash(value: unknown): string {
  return createHash("sha256").update(stableStringify(value)).digest("hex");
}

/**
 * The request's JSON object body, or null when the body is absent or not a
 * JSON object — callers respond 400 and never crash on a malformed request.
 */
export async function parseJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await req.json();
    return body !== null && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/**
 * Append the mutation's AuditEvent: actor "editor", the action and entity
 * coordinates, `at` now, and hashes of the entity's before/after state
 * (`undefined` state hashes as null — no prior state, or no change).
 */
export async function auditMutation(
  repos: Repos,
  event: {
    action: string;
    entityType: string;
    entityId: string;
    before?: unknown;
    after?: unknown;
  },
): Promise<void> {
  const row: AuditEventInsert = {
    actor: "editor",
    action: event.action,
    entityType: event.entityType,
    entityId: event.entityId,
    at: nowIso(),
    beforeHash: event.before === undefined ? null : entityHash(event.before),
    afterHash: event.after === undefined ? null : entityHash(event.after),
  };
  await repos.audits.append(row);
}

/**
 * The editorial reviewer's name, or a designed 403 when the G7 roster
 * names none — no publication without a named reviewer (gate G7, and the
 * same fail-closed rule every handler that stamps a reviewer obeys).
 */
export async function namedEditorialReviewer(
  deps: EditorApiDeps,
): Promise<string | Response> {
  try {
    return await deps.editorialReviewer();
  } catch {
    return editorError(
      403,
      "REVIEWER_NOT_NAMED",
      "No editorial reviewer is named in the G7 roster; publication fails closed.",
    );
  }
}
