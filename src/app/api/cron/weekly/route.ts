import { assertCronAuth } from "@/lib/cron/guard";
import { runWeeklyDraft } from "@/lib/cron/jobs";

// §10 weekly draft — Monday 09:00 UTC. One draft per ISO week for the
// §9.5-selected canonical edition of the latest cycle; editor review is
// required before anything is published.
export async function GET(req: Request): Promise<Response> {
  const denied = assertCronAuth(req);
  if (denied !== null) return denied;
  const edition = await runWeeklyDraft();
  return Response.json(
    { weekStart: edition?.weekStart ?? null, edition },
    { status: edition === null ? 202 : 200 },
  );
}
