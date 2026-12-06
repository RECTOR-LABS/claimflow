import { assertCsrf } from "@/lib/csrf";
import { editorError } from "@/lib/editor/http";
import { requireEditor, type EditorSession } from "@/lib/session";
import type { EditorApiDeps } from "@/lib/editor/port";

// The shared gate of every §11.2 route (plan Task 17): an editor session
// first, then the double-submit CSRF pair — in that order, so an
// unauthenticated request is 401 before CSRF is even considered. Returns
// the verified session, or the Response to return immediately. CSRF is
// required on every mutating route; reads pass `{ csrf: false }`.

export async function guard(
  req: Request,
  deps: EditorApiDeps,
  options: { csrf?: boolean } = {},
): Promise<{ session: EditorSession } | Response> {
  const session = await requireEditor(deps.cookieStore);
  if (session === null) {
    return editorError(401, "UNAUTHENTICATED", "An editor session is required.");
  }
  if (options.csrf !== false) {
    const csrfFailure = assertCsrf(req, session);
    if (csrfFailure !== null) return csrfFailure;
  }
  return { session };
}
