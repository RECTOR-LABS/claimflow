import type { SourceCall, SourceCallRepo } from "@/lib/repositories/types";

// Source-call manifest recorder (SPEC-BE §4.5): every load-bearing
// upstream call lands as a SourceCall row whose parameters are sanitized
// before storage — credential values and auth headers redacted, query
// credentials scrubbed — and whose shape is exactly the §4.5 field set.

/** The placeholder every redacted credential value is replaced with. */
export const REDACTED = "[REDACTED]";

/** Credential-bearing keys, normalized (lowercase, separators stripped). */
const CREDENTIAL_KEYS: Record<string, true> = {
  authorization: true,
  apikey: true,
  xcgproapikey: true,
  key: true,
  token: true,
  accesstoken: true,
  secret: true,
  password: true,
  credential: true,
  credentials: true,
};

/** Scrubs credential query parameters out of URL-shaped strings. */
const QUERY_CREDENTIAL_RE =
  /([?&](?:api[_-]?key|x[_-]cg[_-]pro[_-]api[_-]?key|key|token|access[_-]?token|secret|password|credentials?)=)[^&]*/gi;

function redactQueryString(value: string): string {
  if (!value.includes("?")) return value;
  return value.replace(QUERY_CREDENTIAL_RE, `$1${REDACTED}`);
}

/**
 * Deep sanitization: credential-keyed values become REDACTED at every
 * level, and credential query parameters inside URL-shaped strings are
 * scrubbed. Benign parameters — including keys that merely contain
 * "key" as a substring, like `cacheKey` — pass through untouched.
 */
export function sanitizeParams<T>(value: T): T {
  if (typeof value === "string") return redactQueryString(value) as T;
  if (Array.isArray(value)) return value.map(sanitizeParams) as T;
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      // Normalized (lowercase, separators stripped) so api_key, api-key and
      // apiKey all match while substrings like cacheKey do not.
      const normalized = key.toLowerCase().replace(/[-_]/g, "");
      out[key] =
        normalized in CREDENTIAL_KEYS ? REDACTED : sanitizeParams(entry);
    }
    return out as T;
  }
  return value;
}

/**
 * Appends one §4.5 manifest row: the entry is stored under exactly the
 * §4.5 fields (provider, endpoint, sanitizedParams, requestId, fetchedAt,
 * httpStatus, responseHash, cacheStatus, rateHeaders?) plus the storage
 * id and the publication linkage the schema carries — with the parameter
 * and rate-header values sanitized in place.
 */
export async function recordSourceCall(
  repo: SourceCallRepo,
  entry: Omit<SourceCall, "id">,
): Promise<void> {
  await repo.append({
    ...entry,
    sanitizedParams: sanitizeParams(entry.sanitizedParams),
    rateHeaders:
      entry.rateHeaders === null ? null : sanitizeParams(entry.rateHeaders),
  });
}
