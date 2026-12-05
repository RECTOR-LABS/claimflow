import { WatchlistResponseSchema } from "@/lib/api/contracts";
import { rateLimit, publicRateLimit } from "@/lib/api/rate-limit";
import { apiOk } from "@/lib/api/respond";
import { apiDeps, type ApiDeps } from "@/lib/api/runtime";

// §11.1 GET /api/watchlist — the ratified watchlist's per-RWA status rows.
// Fail-closed by construction: the repository boundary never stores a
// stateless row, so every served row names its exact state.

export async function GET(
  req: Request,
  _ctx: unknown,
  deps: ApiDeps = apiDeps(),
): Promise<Response> {
  const limited = rateLimit(req, publicRateLimit());
  if (limited !== null) return limited;
  const rows = await deps.repos.watchlist.all();
  return apiOk(WatchlistResponseSchema, { rows });
}
