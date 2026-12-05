import { HealthResponseSchema } from "@/lib/api/contracts";
import { apiError, apiOk } from "@/lib/api/respond";
import { apiDeps, type ApiDeps } from "@/lib/api/runtime";

// GET /api/health/db — the database boundary probe (plan Task 16): one
// withLease round-trip plus `SELECT 1` over the pooled runtime client.
// Not a §11.1 public surface: it is the deployment's boundary check, so it
// carries no rate limit — an uptime monitor must never be throttled into
// reporting a false outage.

export async function GET(
  _req: Request,
  _ctx: unknown,
  deps: ApiDeps = apiDeps(),
): Promise<Response> {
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
