import { assertCronAuth } from "@/lib/cron/guard";
import { runRetention } from "@/lib/cron/jobs";

// §10 retention cleanup — daily. Deletes only expired non-publication
// raw bundles; publication evidence and audit hashes are never touched.
export async function GET(req: Request): Promise<Response> {
  const denied = assertCronAuth(req);
  if (denied !== null) return denied;
  return Response.json(await runRetention());
}
