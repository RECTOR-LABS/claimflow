import { getDb } from "@/lib/db";
import { optionalEnv, requireEnv } from "@/lib/env";
import { CoinGeckoClient, RateLimiter } from "@/lib/cg/client";
import { fetchQuoteOrder } from "@/lib/jupiter";
import { verifyMint } from "@/lib/solana";
import { createRepos, type NeonDB, type Repos } from "@/lib/repositories/types";
import type { EvalDeps } from "@/lib/pipeline/evaluate";

// Production cron runtime (plan Task 15): the one place the scheduled jobs
// and their scripts bind real infrastructure. Every value is read at call
// time so a warm serverless instance always sees the current environment;
// a missing required variable fails closed before any upstream call.

/** The §10 evaluation-window single-flight TTL (matches evaluateMember). */
export const CYCLE_LEASE_TTL_MS = 600_000;

/** Build the real EvalDeps set: pooled Neon repos, budgeted client, live quote/RPC. */
export function cronEvalDeps(): EvalDeps {
  const db: NeonDB = getDb();
  const repos: Repos = createRepos("drizzle", db);
  const client = new CoinGeckoClient({
    apiKey: requireEnv("COINGECKO_API_KEY"),
    limiter: new RateLimiter(),
    cache: repos.cache,
    usage: { count: () => {} },
  });
  return {
    db,
    repos,
    client,
    fetchQuoteOrder,
    verifyMint,
    now: () => new Date(),
    jupiterApiKey: optionalEnv("JUPITER_API_KEY"),
  };
}
