// The editor UI's fetch kit (plan Task 33): every mutating editor call
// carries the double-submit CSRF pair — the `cf_csrf` cookie value echoed
// in `x-csrf-token` (src/lib/csrf.ts) — and surfaces the designed error
// envelope (`src/lib/editor/http.ts`) as a thrown Error carrying the
// server's message, so components can render consequence copy instead of a
// raw status code.

/** Read the double-submit CSRF cookie the login route issues. */
export function csrfToken(): string {
  for (const part of document.cookie.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === "cf_csrf") {
      return part.slice(eq + 1).trim();
    }
  }
  return "";
}

/**
 * The designed error envelope's message, narrowed without casts; the bare
 * status line when the response is not the envelope.
 */
function designedMessage(body: unknown, status: number): string {
  if (
    typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "object" &&
    body.error !== null &&
    "message" in body.error &&
    typeof body.error.message === "string"
  ) {
    return body.error.message;
  }
  return `Request failed with status ${status}.`;
}

/**
 * POST/PATCH against an editor route with the CSRF pair attached. Resolves
 * with the parsed JSON body; throws an Error carrying the designed error
 * envelope's message (or the status) on any non-200 response.
 */
export async function editorFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "content-type": "application/json",
      "x-csrf-token": csrfToken(),
      ...init.headers,
    },
  });
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(designedMessage(body, res.status));
  }
  return body as T;
}
