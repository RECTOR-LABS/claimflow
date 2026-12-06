import { KeyUsageResponseSchema } from "@/lib/api/contracts";
import { KEY_CACHE_KEY } from "@/lib/cg/client";
import { CgKeySchema } from "@/lib/cg/schemas-onchain";
import { UsageRecorder } from "@/lib/budget/usage";
import { readLatestEditionDraft } from "@/lib/pipeline/weekly";
import { PUBLIC_RATE_LIMIT_PER_MIN, rateLimit } from "@/lib/api/rate-limit";
import { apiOk } from "@/lib/api/respond";
import { apiDeps, type ApiDeps } from "@/lib/api/runtime";

// §11.1 GET /api/key-usage — the call budget surface: ledger counts by
// provider and endpoint, the remaining monthly credit from the latest
// `/key` poll, and the gate G8 14-day projection. Counts are scoped to one
// cycle — the latest the snapshot job recorded, or `?cycle=<cycleId>`.

export async function GET(
  req: Request,
  _ctx: unknown,
  deps: ApiDeps = apiDeps(),
): Promise<Response> {
  const limited = rateLimit(req, { perMin: PUBLIC_RATE_LIMIT_PER_MIN });
  if (limited !== null) return limited;

  const requested = new URL(req.url).searchParams.get("cycle");
  const cycleId =
    requested ??
    (await readLatestEditionDraft(deps.repos))?.cycleId ??
    null;
  const rows = cycleId === null ? [] : await deps.repos.usage.since(cycleId);

  const counts = new Map<string, { provider: string; endpoint: string; count: number }>();
  for (const row of rows) {
    const key = `${row.provider}\u0000${row.endpoint}`;
    const entry = counts.get(key);
    if (entry === undefined) {
      counts.set(key, { provider: row.provider, endpoint: row.endpoint, count: 1 });
    } else {
      entry.count += 1;
    }
  }

  const key = await deps.repos.cache.get(KEY_CACHE_KEY);
  const parsedKey = key === null ? null : CgKeySchema.safeParse(key.payload);

  return apiOk(KeyUsageResponseSchema, {
    calls: [...counts.values()].sort(
      (a, b) =>
        a.provider.localeCompare(b.provider) || a.endpoint.localeCompare(b.endpoint),
    ),
    remaining:
      parsedKey !== null && parsedKey.success
        ? parsedKey.data.current_remaining_monthly_calls
        : null,
    projection: new UsageRecorder(deps.repos.usage).projection(),
  });
}
