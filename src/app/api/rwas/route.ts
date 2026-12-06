import { RWAS_LIST_CACHE_KEY } from "@/lib/cg/client";
import { RwaListSchema } from "@/lib/cg/schemas";
import { RwasResponseSchema } from "@/lib/api/contracts";
import { PUBLIC_RATE_LIMIT_PER_MIN, rateLimit } from "@/lib/api/rate-limit";
import { apiError, apiOk } from "@/lib/api/respond";
import { apiDeps, type ApiDeps } from "@/lib/api/runtime";

// §11.1 GET /api/rwas — the selectable canonical RWAs from the cached
// `/rwas/list` (24 h TTL, §4.3). A pure cache read: this route never calls
// CoinGecko. No cached list yet is an honest empty list — discovery has
// simply not run; a cached payload that fails its schema is SCHEMA_DRIFT.

export async function GET(
  req: Request,
  _ctx: unknown,
  deps: ApiDeps = apiDeps(),
): Promise<Response> {
  const limited = rateLimit(req, { perMin: PUBLIC_RATE_LIMIT_PER_MIN });
  if (limited !== null) return limited;

  const entry = await deps.repos.cache.get(RWAS_LIST_CACHE_KEY);
  if (entry === null) return apiOk(RwasResponseSchema, { rwas: [] });

  const parsed = RwaListSchema.safeParse(entry.payload);
  if (!parsed.success) return apiError("SCHEMA_DRIFT", "cached /rwas/list payload is malformed");

  return apiOk(RwasResponseSchema, {
    rwas: parsed.data.map((row) => ({
      id: row.id,
      symbol: row.symbol,
      name: row.name,
      assetType: row.asset_type,
    })),
    fetchedAt: entry.fetchedAt,
    asOf: entry.asOf,
    cacheStatus: entry.cacheStatus,
    responseHash: entry.responseHash,
  });
}
