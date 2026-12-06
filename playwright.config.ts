import { defineConfig } from "@playwright/test";

// Local-only e2e (plan Task 37): the writer flow and the embed payload
// checks run against the local production build (`pnpm build && pnpm
// start`) backed by a throwaway Postgres — never in CI (vitest excludes
// tests/e2e), never against the live Neon database. Run manually:
//
//   DATABASE_URL=postgres://postgres@localhost:5455/claimflow_e2e \
//     pnpm exec playwright test
//
// The server reads DATABASE_URL from the environment (process variables
// win over the .env file, whose live value must never be touched here).

/** Local-only hosts; anything else would seed or serve against live infra. */
const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]", "::1"];

const databaseUrl = process.env.DATABASE_URL;
const databaseHost = databaseUrl === undefined ? null : new URL(databaseUrl).hostname;
if (databaseHost === null || !LOCAL_HOSTS.includes(databaseHost)) {
  throw new Error(
    "playwright e2e needs DATABASE_URL pointed at a local throwaway Postgres " +
      "(e.g. postgres://postgres@localhost:5455/claimflow_e2e); refusing to " +
      "run against the configured database",
  );
}

export default defineConfig({
  testDir: "tests/e2e",
  // The writer flow is a guided walk over one shared server state.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  use: {
    baseURL: "http://localhost:3000",
  },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
  webServer: {
    command: "pnpm start",
    url: "http://localhost:3000/api/health/db",
    reuseExistingServer: true,
    timeout: 120_000,
    // Explicit over the default (Playwright composes process.env plus this
    // object): the spawned server must serve the seeded local database,
    // never whatever the committed .env points at.
    env: { ...process.env, DATABASE_URL: databaseUrl! },
  },
});
