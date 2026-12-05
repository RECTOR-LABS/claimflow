import { requireEnv } from "@/lib/env";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Runtime database access over the pooled Neon endpoint (Global Constraints:
// runtime reads DATABASE_URL; drizzle-kit migrations use DATABASE_URL_UNPOOLED
// via drizzle.config.ts). The client is created lazily and reused across
// invocations — Vercel serverless keeps the module instance warm between
// requests, so one client serves a worker instead of one per call.

export type { PostgresJsDatabase as PostgresDatabase } from "drizzle-orm/postgres-js";

let client: postgres.Sql | undefined;
let database: PostgresJsDatabase<typeof schema> | undefined;

/**
 * A postgres.js client tuned for Neon over PgBouncer transaction pooling:
 * prepared statements are disabled (they are not reusable across pooled
 * sessions), the pool is small, and idle connections expire quickly —
 * scale-to-zero makes a warm pool worthless, and no keep-alive pings are
 * sent (postgres.js has none by default).
 */
export function createClient(url: string): postgres.Sql {
  return postgres(url, {
    prepare: false,
    max: 10,
    idle_timeout: 20,
    max_lifetime: 600,
  });
}

/** The shared drizzle instance bound to the schema (never opens a socket). */
export function getDb(): PostgresJsDatabase<typeof schema> {
  client ??= createClient(requireEnv("DATABASE_URL"));
  database ??= drizzle(client, { schema });
  return database;
}

/** Close the shared client (graceful shutdown; tests never connect). */
export async function disconnectDb(): Promise<void> {
  database = undefined;
  const closing = client;
  client = undefined;
  await closing?.end();
}

// Neon Free scales to zero after 5 minutes: the first request after an idle
// window can fail on a connection that died while the compute was asleep.
// Exactly one retry, classified by Postgres/network error codes — never a
// blanket retry (that would multiply upstream load during an outage).
function isColdStartFailure(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code;
  return (
    code !== undefined &&
    // "08xxx" is the whole connection-exception class; 57P01 is the backend
    // being shut down under scale-to-zero; the rest are socket-level drops.
    (code.startsWith("08") ||
      code === "57P01" ||
      code === "ECONNREFUSED" ||
      code === "ECONNRESET" ||
      code === "EPIPE" ||
      code === "CONNECT_TIMEOUT" ||
      code === "CONNECTION_CLOSED" ||
      code === "CONNECTION_ENDED")
  );
}

/** Run `op`, retrying exactly once when the connection cold-starts badly. */
export async function withColdStartRetry<T>(op: () => Promise<T>): Promise<T> {
  try {
    return await op();
  } catch (error) {
    if (!isColdStartFailure(error)) throw error;
    return op();
  }
}
