import { resolve } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { runWeeklyDraft } from "../src/lib/cron/jobs";
import { weekStartOf } from "../src/lib/pipeline/watchlist";
import { loadDotEnv } from "./lib/dotenv";
import type { EvalDeps } from "../src/lib/pipeline/evaluate";
import type { Edition } from "../src/lib/repositories/types";

// Weekly draft catch-up (plan Task 15): the shared `runWeeklyDraft` entry
// against production — the first scheduled Monday fire may land as late as
// 2026-12-14, so the Task 38 boundary runs this script once to seed the
// week's edition draft. Pass a date inside the target ISO week
// (`YYYY-MM-DD`) to catch up a past week; the current week is the default.

export async function main(
  argv: string[] = process.argv.slice(2),
  deps?: EvalDeps,
): Promise<Edition | null> {
  const target = argv[0];
  const weekStart =
    target === undefined
      ? weekStartOf(new Date())
      : weekStartOf(new Date(`${target}T12:00:00.000Z`));
  return runWeeklyDraft(deps, weekStart);
}

const isDirectInvocation =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isDirectInvocation) {
  loadDotEnv(`${fileURLToPath(new URL("..", import.meta.url))}/.env`);
  main()
    .then((edition) => {
      process.stdout.write(`${JSON.stringify({ weekStart: edition?.weekStart ?? null, edition }, null, 2)}\n`);
    })
    .catch((error: unknown) => {
      process.stderr.write(
        `run-weekly failed: ${error instanceof Error ? error.message : String(error)}\n`,
      );
      process.exitCode = 1;
    });
}
