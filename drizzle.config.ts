import { defineConfig } from "drizzle-kit";
import { loadDotEnv } from "./scripts/lib/dotenv";

// drizzle-kit runs outside Next (which normally loads .env); parse it
// silently — values are never logged. Migrations run against the UNPOOLED
// Neon endpoint (Global Constraints); `drizzle-kit generate` is offline and
// needs no database at all.
loadDotEnv(".env");

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
const touchesDatabase = process.argv
  .slice(2)
  .some((arg) => ["migrate", "push", "studio", "up"].includes(arg));
if (touchesDatabase && url === undefined) {
  throw new Error(
    "Migrations need DATABASE_URL_UNPOOLED (or DATABASE_URL) in the environment",
  );
}

export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  ...(url !== undefined ? { dbCredentials: { url } } : {}),
});
