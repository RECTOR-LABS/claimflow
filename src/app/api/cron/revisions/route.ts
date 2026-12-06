import { assertCronAuth } from "@/lib/cron/guard";
import { runRevisions } from "@/lib/cron/jobs";

// §10 revision reconciliation — every 6 h. Compares original/revised source
// hashes for REVISION_POSSIBLE claims (< 48 h); a load-bearing change
// creates a new evaluation version linked to the old (§9.4) — a published
// claim is never silently rewritten.
export async function GET(req: Request): Promise<Response> {
  const denied = assertCronAuth(req);
  if (denied !== null) return denied;
  return Response.json(await runRevisions());
}
