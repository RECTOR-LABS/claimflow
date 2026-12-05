import { optionalEnv } from "@/lib/env";

// Public route rate limiting (plan Task 16, SPEC-BE §11.1 "Public endpoints
// are rate-limited"): one in-memory token bucket per client IP. Serverless
// scope — each warm instance budgets its own bucket, so the real ceiling is
// perMin per instance per IP; that is the designed posture for a read API
// whose upstream budget is protected server-side anyway.

/** Default public ceiling: 60 requests per minute per IP. */
export const PUBLIC_RATE_LIMIT_PER_MIN = 60;

type Bucket = { tokens: number; updatedAt: number };

const buckets = new Map<string, Bucket>();

/** Buckets above this size trigger a sweep of idle entries (memory bound). */
const MAX_BUCKETS = 10_000;
/** Idle entries older than this are swept. */
const IDLE_MS = 10 * 60_000;

/** Test isolation: drop every bucket (never called in production paths). */
export function resetRateLimits(): void {
  buckets.clear();
}

/** The client IP: Vercel's `x-forwarded-for` first hop, else one shared bucket. */
export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded !== null) {
    const first = forwarded.split(",")[0]?.trim();
    if (first !== undefined && first !== "") return first;
  }
  return "unknown";
}

function sweep(now: number): void {
  for (const [key, bucket] of buckets) {
    if (now - bucket.updatedAt > IDLE_MS) buckets.delete(key);
  }
}

/**
 * Consume one token for this request's IP. Returns null while the bucket
 * holds tokens; once it runs dry, a designed 429 with `Retry-After` —
 * never a bare status, never an upstream body.
 */
export function rateLimit(req: Request, opts: { perMin: number }): Response | null {
  const now = Date.now();
  const capacity = opts.perMin;
  const refillPerMs = capacity / 60_000;
  const ip = clientIp(req);

  const bucket = buckets.get(ip);
  if (bucket === undefined) {
    if (buckets.size >= MAX_BUCKETS) sweep(now);
    buckets.set(ip, { tokens: capacity - 1, updatedAt: now });
    return null;
  }

  // Continuous refill: tokens accrue at perMin per minute, capped.
  const refilled = Math.min(capacity, bucket.tokens + (now - bucket.updatedAt) * refillPerMs);
  if (refilled < 1) {
    bucket.updatedAt = now;
    const retryAfterSeconds = Math.max(1, Math.ceil((1 - refilled) / refillPerMs / 1000));
    return Response.json(
      {
        error: {
          code: "TOO_MANY_REQUESTS",
          message: "Too many requests. The public read API allows " +
            `${capacity} requests per minute; try again shortly.`,
        },
      },
      {
        status: 429,
        headers: {
          "content-type": "application/json; charset=utf-8",
          "retry-after": String(retryAfterSeconds),
        },
      },
    );
  }

  bucket.tokens = refilled - 1;
  bucket.updatedAt = now;
  return null;
}

/**
 * The per-minute ceiling for public routes: `PUBLIC_RATE_LIMIT_PER_MIN`,
 * overridable by `PUBLIC_RATE_LIMIT_PER_MIN` for load testing.
 */
export function publicRateLimit(): { perMin: number } {
  const raw = optionalEnv("PUBLIC_RATE_LIMIT_PER_MIN");
  const parsed = raw === undefined ? undefined : Number.parseInt(raw, 10);
  return { perMin: Number.isInteger(parsed) && parsed! > 0 ? parsed! : PUBLIC_RATE_LIMIT_PER_MIN };
}
