import { assertCronAuth } from "@/lib/cron/guard";
import { runSnapshotCycle } from "@/lib/cron/jobs";

// §10 snapshot job — hourly. The route is the scheduled adapter: bearer
// guard first, then the shared runner (the on-demand trigger and the tests
// call `runSnapshotCycle` directly, so a manual run, a scheduled fire, and
// a test all hold the same single-flight lease).
export async function GET(req: Request): Promise<Response> {
  const denied = assertCronAuth(req);
  if (denied !== null) return denied;
  return Response.json(await runSnapshotCycle());
}
