import { sql } from "drizzle-orm";
import { withLease } from "@/lib/repositories/drizzle";
import { getDb } from "@/lib/db";
import { createRepos, type NeonDB, type Repos } from "@/lib/repositories/types";

// Production API runtime (plan Task 16): the one place the public read
// routes bind real infrastructure, mirroring src/lib/cron/runtime.ts.
// Handlers take `deps` as their last parameter; Next never passes it, tests
// always do — so every handler runs against seeded memory repositories in
// the offline suite and against pooled Neon in production.

/** The §10 boundary-probe lease TTL: short, so a failed probe self-heals. */
export const HEALTH_LEASE_TTL_MS = 10_000;

export type ApiDeps = {
  repos: Repos;
  /**
   * GET /api/health/db's boundary probe: one withLease round-trip plus a
   * `SELECT 1` over the pooled runtime client. A rejection means the
   * database boundary is down.
   */
  healthProbe: () => Promise<void>;
};

/** Build the real dependency set: pooled Neon repos and the lease-backed probe. */
export function apiDeps(db: NeonDB = getDb()): ApiDeps {
  return {
    repos: createRepos("drizzle", db),
    healthProbe: () =>
      withLease(db, "health/db", HEALTH_LEASE_TTL_MS, async () => {
        await db.execute(sql`SELECT 1`);
      }),
  };
}
