import { z } from "zod";
import { auditMutation, editorError, parseJson } from "@/lib/editor/http";
import { guard } from "@/lib/editor/guard";
import { editorApiDeps, type EditorApiDeps } from "@/lib/editor/port";
import type { WatchlistEntry } from "@/lib/repositories/types";

// §3.5 / §11.2 POST /api/editor/watchlist/ratify — ratifies the K = 3
// watchlist: exactly three canonical RWA ids become monitoring rows in
// slots 1–3, and the act is audited. Ratification sets the members; the
// scheduler moves their rows from here.

const RatifySchema = z.object({ rwaIds: z.array(z.string().min(1)).length(3) }).strict();

export async function POST(
  req: Request,
  _ctx: unknown,
  deps: EditorApiDeps = editorApiDeps(),
): Promise<Response> {
  const authorized = await guard(req, deps);
  if (authorized instanceof Response) return authorized;

  const parsed = RatifySchema.safeParse(await parseJson(req));
  if (!parsed.success) {
    return editorError(
      400,
      "INVALID_BODY",
      "Expected { rwaIds: [id, id, id] } — exactly three canonical RWA ids.",
    );
  }
  const { rwaIds } = parsed.data;
  if (new Set(rwaIds).size !== rwaIds.length) {
    return editorError(400, "INVALID_BODY", "The three watchlist ids must be distinct.");
  }

  const before = await deps.repos.watchlist.all();
  const entries: WatchlistEntry[] = rwaIds.map((rwaId, index) => ({
    rwaId,
    slot: (index + 1) as 1 | 2 | 3,
    status: "monitoring",
  }));
  for (const entry of entries) {
    await deps.repos.watchlist.upsert(entry);
  }
  // Ratification is authoritative for the roster (§3.5): rows no longer in
  // config are pruned outright — a stale id must never reappear on the
  // front door, and the reconcile alone (scheduler-side) must not be the
  // only prune path.
  const ratifiedIds = new Set(rwaIds);
  for (const row of before) {
    if (!ratifiedIds.has(row.rwaId)) await deps.repos.watchlist.remove(row.rwaId);
  }

  await auditMutation(deps.repos, {
    action: "watchlist.ratify",
    entityType: "watchlist",
    entityId: rwaIds.join(","),
    before,
    after: entries,
  });
  return Response.json({ rows: entries });
}
