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
