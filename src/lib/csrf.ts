import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { editorError } from "@/lib/editor/http";
import {
  CSRF_COOKIE,
  CSRF_HEADER,
  SESSION_TTL_SECONDS,
  requestCookieStore,
  type EditorCookieStore,
  type EditorSession,
} from "@/lib/session";

// Double-submit CSRF (plan Task 17): login hands the editor a random token
// in the `cf_csrf` cookie — readable by the editor UI on purpose, because
// echoing it is the whole mechanism — and every mutating request must
// present the same value in the `x-csrf-token` header. A cross-site form
// post can set neither, so the pair fails and the mutation is refused.

/**
 * Issue a fresh CSRF token and set it on the editor's cookie jar (not
 * httpOnly: the editor UI must read it to echo it back). Called by the
 * login route right after the session cookie is sealed.
 */
export async function issueCsrfToken(store?: EditorCookieStore): Promise<string> {
  const jar = store ?? (await requestCookieStore());
  const token = randomBytes(32).toString("hex");
  jar.set(CSRF_COOKIE, token, {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return token;
}

/** The named cookie from the request's Cookie header, raw (the token is hex). */
function requestCookie(req: Request, name: string): string | undefined {
  const header = req.headers.get("cookie");
  if (header === null) return undefined;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return undefined;
}

/** Constant-time comparison over fixed-length digests: no length leak. */
function tokensMatch(a: string, b: string): boolean {
  return timingSafeEqual(
    createHash("sha256").update(a).digest(),
    createHash("sha256").update(b).digest(),
  );
}

/**
 * The CSRF gate for every mutating editor route: returns a designed 403 on
 * a missing/mismatched pair, or null to proceed. `session` is the
 * already-verified editor session the caller got from `requireEditor()` —
 * passing one is what proves the auth check ran first, and the check below
 * refuses to pass for anything else.
 */
export function assertCsrf(req: Request, session: EditorSession): Response | null {
  if (session.userId !== "editor") {
    return editorError(403, "CSRF", "CSRF validation requires an editor session.");
  }
  const cookieToken = requestCookie(req, CSRF_COOKIE);
  const headerToken = req.headers.get(CSRF_HEADER);
  if (
    cookieToken === undefined ||
    headerToken === null ||
    !tokensMatch(cookieToken, headerToken)
  ) {
    return editorError(
      403,
      "CSRF",
      "The x-csrf-token header is missing or does not match the cf_csrf cookie.",
    );
  }
  return null;
}
