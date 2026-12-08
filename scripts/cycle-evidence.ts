import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { getDb } from "../src/lib/db";
import * as schema from "../src/lib/db/schema";
import { loadDotEnv } from "./lib/dotenv";

// PRD DoD, cycle evidence (plan Task 45): the scheduled hourly evaluation
// must have accumulated ≥ 3 consecutive cycles with no partial publication.
// The script reads the production `usage_events` rows (the per-cycle provider
// ledger the cycle appends under its single-flight lease) via DATABASE_URL —
// the connection string is consumed by `getDb` and its value never printed —
// groups the rows into cycles, and writes `evidence/submission/cycles.json`.
// Publication rows are single-statement atomic inserts, so "partial
// publication" can only enter through a cycle whose provider calls did not
// all succeed; a cycle with any not-ok event is flagged unclean.

/** One `usage_events` row, as the script consumes it. */
export type CycleEventRow = {
  cycleId: string;
  provider: string;
  endpoint: string;
  ok: boolean;
  at: string;
};

export type CycleEvidence = {
  cycleId: string;
  startedAt: string;
  lastEventAt: string;
  events: number;
  allOk: boolean;
};

export type CycleEvidenceReport = {
  generatedAt: string;
  /** PRD DoD floor: three consecutive clean hourly cycles. */
  requiredConsecutive: number;
  /** Count of the trailing run of consecutive clean hourly cycles. */
  consecutiveClean: number;
  /** PRD DoD satisfied: ≥ 3 consecutive clean hourly cycles. */
  complete: boolean;
  note: string;
  cycles: CycleEvidence[];
};

/** Two consecutive scheduled fires are an hour apart; tolerate clock skew. */
const HOURLY_MIN_GAP_MS = 45 * 60 * 1000;
const HOURLY_MAX_GAP_MS = 75 * 60 * 1000;

function compareByAt(a: CycleEvidence, b: CycleEvidence): number {
  return a.startedAt.localeCompare(b.startedAt);
}

/**
 * Group the cycle ledger into per-cycle summaries ordered by start time,
 * then count the trailing run of consecutive clean cycles spaced an hour
 * apart. Pure over the rows — the caller decides where they came from.
 */
export function buildCycleEvidence(
  events: CycleEventRow[],
  generatedAt: string,
): CycleEvidenceReport {
  const byCycle = new Map<string, CycleEventRow[]>();
  for (const event of events) {
    const bucket = byCycle.get(event.cycleId);
    if (bucket === undefined) byCycle.set(event.cycleId, [event]);
    else bucket.push(event);
  }

  const cycles: CycleEvidence[] = [...byCycle.entries()]
    .map(([cycleId, rows]) => {
      const times = rows.map((r) => r.at).sort();
      return {
        cycleId,
        startedAt: times[0],
        lastEventAt: times[times.length - 1],
        events: rows.length,
        allOk: rows.every((r) => r.ok),
      };
    })
    .sort(compareByAt);

  // Trailing run: walk backwards while each cycle is clean and hourly-spaced.
  let consecutiveClean = 0;
  for (let i = cycles.length - 1; i >= 0; i--) {
    const cycle = cycles[i];
    if (!cycle.allOk) break;
    if (consecutiveClean > 0) {
      const gapMs =
        Date.parse(cycles[i + 1].startedAt) - Date.parse(cycle.startedAt);
      if (gapMs < HOURLY_MIN_GAP_MS || gapMs > HOURLY_MAX_GAP_MS) break;
    }
    consecutiveClean++;
  }

  const complete = consecutiveClean >= 3;
  const note = complete
    ? `${consecutiveClean} consecutive clean hourly cycles — PRD DoD met`
    : cycles.length === 0
      ? "no usage_events rows yet — the scheduler has not run"
      : `only ${consecutiveClean} consecutive clean hourly cycle(s) so far — PRD DoD needs 3; remaining wait noted in the task report`;

  return {
    generatedAt,
    requiredConsecutive: 3,
    consecutiveClean,
    complete,
    note,
    cycles,
  };
}

async function readCycleEvents(): Promise<CycleEventRow[]> {
  const db = getDb();
  const rows = await db
    .select({
      cycleId: schema.usageEvents.cycleId,
      provider: schema.usageEvents.provider,
      endpoint: schema.usageEvents.endpoint,
      ok: schema.usageEvents.ok,
      at: schema.usageEvents.at,
    })
    .from(schema.usageEvents);
  return rows;
}

function writeCycles(report: CycleEvidenceReport, outDir: string): string {
  mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "cycles.json");
  writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`);
  return outPath;
}

const repoRoot = fileURLToPath(new URL("..", import.meta.url));

const isDirectInvocation =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isDirectInvocation) {
  loadDotEnv(`${repoRoot}/.env`);
  const outDir =
    process.argv[2] ?? path.join(repoRoot, "evidence", "submission");
  readCycleEvents()
    .then((events) => writeCycles(buildCycleEvidence(events, new Date().toISOString()), outDir))
    .then((outPath) => {
      process.stdout.write(`cycle evidence written to ${outPath}\n`);
    })
    .catch((error: unknown) => {
      process.stderr.write(
        `cycle-evidence failed: ${error instanceof Error ? error.message : String(error)}\n`,
      );
      process.exitCode = 1;
    });
}
