// Server-side environment access (SPEC-BE §14): every secret and
// configuration value is read through these helpers, only from server-side
// process.env — never a NEXT_PUBLIC_* binding, never the browser. A missing
// value fails closed; it is never defaulted and never becomes zero.

/** Thrown by {@link requireEnv} when a required variable is unset or empty. */
export class MissingEnvError extends Error {
  constructor(name: string) {
    super(`Missing required environment variable: ${name}`);
    this.name = "MissingEnvError";
  }
}

/** An unset variable and an empty string are both "absent". */
function read(name: string): string | undefined {
  const value = process.env[name];
  return value === undefined || value === "" ? undefined : value;
}

/**
 * Required environment variable; throws {@link MissingEnvError} naming the
 * variable when it is unset or empty.
 */
export function requireEnv(name: string): string {
  const value = read(name);
  if (value === undefined) throw new MissingEnvError(name);
  return value;
}

/** Optional environment variable; undefined when unset or empty. */
export function optionalEnv(name: string): string | undefined {
  return read(name);
}

/**
 * Public, secret-free posture flag: is the editor wired up at all? The
 * command palette (and any other public surface) uses this to degrade
 * honestly — the editor workflow is hidden when `EDITOR_PASSWORD` or
 * `EDITOR_SESSION_SECRET` is absent, instead of linking to a login that
 * can never succeed. Values are never exposed, only their presence. Read
 * at request time (the root layout renders per request under the nonce
 * CSP), so a redeploy with the editor env synced flips the flag.
 *
 * The session secret must also be usable: iron-session fails closed on a
 * secret shorter than 32 chars, so a short or placeholder value (an env
 * pull's `[SENSITIVE]`, for instance) would still surface editor links
 * whose login can never succeed — it counts as unconfigured here.
 */
export function editorConfigured(): boolean {
  const secret = read("EDITOR_SESSION_SECRET");
  return (
    read("EDITOR_PASSWORD") !== undefined &&
    secret !== undefined &&
    secret.length >= 32
  );
}
