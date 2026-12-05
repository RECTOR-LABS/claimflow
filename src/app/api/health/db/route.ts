import { HealthResponseSchema } from "@/lib/api/contracts";
import { PUBLIC_RATE_LIMIT_PER_MIN, rateLimit } from "@/lib/api/rate-limit";
import { apiError, apiOk } from "@/lib/api/respond";
import { apiDeps, type ApiDeps } from "@/lib/api/runtime";

// GET /api/health/db — the database boundary probe (plan Task 16): one
// withLease round-trip plus `SELECT 1` over the pooled runtime client.
// Rate-limited like every §11.1-scope public endpoint (SPEC-BE §11.1:
// "Public endpoints are rate-limited") — a monitor probing at normal rates
// never approaches the 60/min ceiling.

export async function GET(
  req: Request,
  _ctx: unknown,
  deps: ApiDeps = apiDeps(),
): Promise<Response> {
  const limited = rateLimit(req, { perMin: PUBLIC_RATE_LIMIT_PER_MIN });
  if (limited !== null) return limited;
  const startedAt = performance.now();
  try {
    await deps.healthProbe();
  } catch {
    return apiError("UPSTREAM_UNAVAILABLE", "database boundary probe failed");
  }
  return apiOk(HealthResponseSchema, {
    ok: true,
    latencyMs: Math.round(performance.now() - startedAt),
  });
}
