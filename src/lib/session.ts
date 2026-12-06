import { createHash, timingSafeEqual } from "node:crypto";
import {
  getIronSession,
  type CookieStore,
  type IronSession,
  type SessionOptions,
} from "iron-session";
import { cookies } from "next/headers";
import { requireEnv } from "@/lib/env";

// Editor session (plan Task 17, SPEC-BE §11.2): a single-editor password
// login over an iron-session sealed cookie. iron-session ^9 — the v9 API
// below was verified against the installed package README before writing
// this helper: `getIronSession(cookieStore, options)` over the App Router's
// cookie store, reads typed as `Partial<T>` (a fresh, expired, or destroyed
// session reads as an empty object), timestamps stored as numbers.

/** The session payload: one editor, fixed identity. */
export type EditorSession = { userId: "editor" };

/** The signed, encrypted session cookie (iron-session seal). */
export const SESSION_COOKIE = "cf_session";

/** Double-submit CSRF cookie — readable by the editor UI on purpose. */
export const CSRF_COOKIE = "cf_csrf";

/** The header the editor UI echoes {@link CSRF_COOKIE} back in. */
export const CSRF_HEADER = "x-csrf-token";

/** The editor session lasts 7 days (plan Task 17). */
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

/** The cookie store iron-session reads and writes; tests substitute a jar. */
export type EditorCookieStore = CookieStore;

function sessionOptions(): SessionOptions {
  return {
    cookieName: SESSION_COOKIE,
    // iron-session itself fails closed on a secret shorter than 32 chars.
    password: requireEnv("EDITOR_SESSION_SECRET"),
    ttl: SESSION_TTL_SECONDS,
    cookieOptions: {
      httpOnly: true,
      // Production serves the canonical https origin (ADR-014); local dev
      // is plain http, where a secure cookie would never round-trip.
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      // maxAge stays unset: iron-session derives ttl - 60 from `ttl` above,
      // so the cookie always expires before the seal does.
    },
  };
}

/**
 * The production cookie store (Next's request cookies): route handlers get
 * the live request's jar; tests pass an injected map-backed jar instead.
 */
export async function requestCookieStore(): Promise<EditorCookieStore> {
  return cookies();
}

async function openEditorSession(
  store?: EditorCookieStore,
): Promise<IronSession<EditorSession>> {
  const jar = store ?? (await requestCookieStore());
  return getIronSession<EditorSession>(jar, sessionOptions());
}

/**
 * sha-256 digest: timingSafeEqual requires equal lengths, and a fixed
 * 32-byte digest means the comparison can never leak the password's length.
 */
function sha256(input: string): Buffer {
  return createHash("sha256").update(input).digest();
}

/**
 * Compare the presented password against `EDITOR_PASSWORD` in constant time
 * (over the digests), and on a match set the `cf_session` cookie (httpOnly,
 * sameSite lax, secure in production, 7 days). Returns false — setting
 * nothing — on a mismatch.
 */
export async function createEditorSession(
  password: string,
  store?: EditorCookieStore,
): Promise<boolean> {
  const expected = sha256(requireEnv("EDITOR_PASSWORD"));
  if (!timingSafeEqual(sha256(password), expected)) return false;
  const session = await openEditorSession(store);
  session.userId = "editor";
  await session.save();
  return true;
}

/**
 * The live editor session, or null when the request carries no valid
 * session cookie. Every editor handler calls this before any other check.
 */
export async function requireEditor(
  store?: EditorCookieStore,
): Promise<EditorSession | null> {
  const session = await openEditorSession(store);
  return session.userId === "editor" ? { userId: "editor" } : null;
}
