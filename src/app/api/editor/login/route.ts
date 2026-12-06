import { z } from "zod";
import { editorError, parseJson } from "@/lib/editor/http";
import { editorApiDeps, type EditorApiDeps } from "@/lib/editor/port";
import { createEditorSession } from "@/lib/session";
import { issueCsrfToken } from "@/lib/csrf";

// §11.2 POST /api/editor/login — the single-editor password login. A wrong
// password sets nothing (no session, no CSRF cookie); a correct one seals
// the cf_session cookie and issues the cf_csrf double-submit token the
// editor UI echoes back on every mutation.

const LoginSchema = z.object({ password: z.string() }).strict();

export async function POST(
  req: Request,
  _ctx: unknown,
  deps: EditorApiDeps = editorApiDeps(),
): Promise<Response> {
  const parsed = LoginSchema.safeParse(await parseJson(req));
  if (!parsed.success) {
    return editorError(400, "INVALID_BODY", "Expected { password }.");
  }
  const ok = await createEditorSession(parsed.data.password, deps.cookieStore);
  if (!ok) {
    return editorError(401, "INVALID_CREDENTIALS", "Wrong editor password.");
  }
  const csrfToken = await issueCsrfToken(deps.cookieStore);
  return Response.json({ ok: true, csrfToken });
}
