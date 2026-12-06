import { assertCronAuth } from "@/lib/cron/guard";
import { runUsagePoll } from "@/lib/cron/jobs";

// §10 usage/budget audit — every 15 min. Polls `/key` fresh, stores the
// entry, and evaluates the §4.4 circuit breaker (the after-each-run half is
// the watchlist cycle's own closing poll).
export async function GET(req: Request): Promise<Response> {
  const denied = assertCronAuth(req);
  if (denied !== null) return denied;
  return Response.json(await runUsagePoll());
}
