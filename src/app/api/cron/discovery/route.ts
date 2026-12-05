import { assertCronAuth } from "@/lib/cron/guard";
import { runDiscovery } from "@/lib/cron/jobs";

// §10 discovery + cohort refresh — every 6 h. A changed cohort is proposed
// as a new cohort row (new cohortHash, never retroactive, §7.1); failures
// leave the previous cohort untouched.
export async function GET(req: Request): Promise<Response> {
  const denied = assertCronAuth(req);
  if (denied !== null) return denied;
  return Response.json(await runDiscovery());
}
