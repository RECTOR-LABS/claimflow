import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { runSnapshotCycle, type SnapshotJobDeps, type SnapshotOutcome } from "../src/lib/cron/jobs";
import { loadDotEnv } from "./lib/dotenv";

// §10 event-triggered on-demand trigger (plan Task 15): the same cycle +
// per-member persistence as the scheduled snapshot route, under the same
// cycle-level single-flight lease — a manual run and a scheduled fire
// serialize instead of overlapping. The API key travels only in the request
// header and is never printed; the summary JSON carries no secrets.

export async function main(deps?: SnapshotJobDeps): Promise<SnapshotOutcome> {
  return runSnapshotCycle(deps);
}

const isDirectInvocation =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isDirectInvocation) {
  loadDotEnv(`${fileURLToPath(new URL("..", import.meta.url))}/.env`);
  main()
    .then((outcome) => {
      process.stdout.write(`${JSON.stringify(outcome, null, 2)}\n`);
    })
    .catch((error: unknown) => {
      process.stderr.write(
        `run-cycle failed: ${error instanceof Error ? error.message : String(error)}\n`,
      );
      process.exitCode = 1;
    });
}
