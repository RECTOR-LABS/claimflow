import { mkdirSync, writeFileSync } from "node:fs";
import path, { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { getDb } from "../src/lib/db";
import * as schema from "../src/lib/db/schema";
import { loadDotEnv } from "./lib/dotenv";

// PRD DoD, cycle evidence (plan Task 45): the scheduled hourly evaluation
// must have accumulated ≥ 3 consecutive cycles with no partial publication.
// "Partial publication" is defined by SPEC-BE §132/§83: a partially-evaluated
// cohort publishing — NOT a provider call failing. A cycle that fail-closes
// (member blocked, RATE_LIMITED stops the whole evaluation) publishes nothing
// and is DoD-compliant. So per cycle the script checks publication
// integrity — every `publications` row created in the cycle's window must
// reference an `evidence_bundles` row with the same claimId and bundleHash —
// and treats a cycle with no publication at all as clean. Not-ok provider
// calls are recorded as informational context, never as dirt.
//
// The script reads production rows via DATABASE_URL (consumed by `getDb`,
// value never printed) and writes `evidence/submission/cycles.json`.

/** One `usage_events` row, as the script consumes it. */
export type CycleEventRow = {
  cycleId: string;
  provider: string;
  endpoint: string;
  ok: boolean;
  at: string;
};

/** One `publications` row's integrity-relevant fields. */
export type PublicationRow = {
  claimId: string;
  evidenceBundleHash: string;
  createdAt: string;
};

/** One `evidence_bundles` row's identity fields. */
export type StoredBundleRow = {
  claimId: string;
  bundleHash: string;
};

export type CycleEvidence = {
  cycleId: string;
  startedAt: string;
  lastEventAt: string;
  events: number;
  /** Informational: provider calls in the cycle that did not succeed. */
  notOkEvents: number;
  /** Publications created in this cycle's window. */
  publications: number;
  /** Publications whose bundle reference does not resolve — partial evidence. */
  brokenPublications: number;
  /** No partial publication in this cycle (see module comment). */
  clean: boolean;
};

export type CycleEvidenceReport = {
  generatedAt: string;
  /** PRD DoD floor: ≥ 3 consecutive cycles with no partial publication. */
  requiredConsecutive: number;
  /** Longest run of consecutive hourly clean cycles ("accumulated"). */
  consecutiveClean: number;
  /** PRD DoD satisfied: longest run ≥ 3. */
  complete: boolean;
  note: string;
  cycles: CycleEvidence[];
};

/** Two consecutive scheduled fires are an hour apart; tolerate clock skew. */
const HOURLY_MIN_GAP_MS = 45 * 60 * 1000;
const HOURLY_MAX_GAP_MS = 75 * 60 * 1000;

/**
 * Group the cycle ledger into per-cycle summaries ordered by start time,
 * check each cycle's publications against the stored bundles, and count the
 * LONGEST run of consecutive hourly clean cycles (PRD §163: "has accumulated
 * ≥ 3"). Pure over the rows — the caller decides where they came from.
 */
export function buildCycleEvidence(
  events: CycleEventRow[],
  publications: PublicationRow[],
  storedBundles: StoredBundleRow[],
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
        notOkEvents: rows.filter((r) => !r.ok).length,
        publications: 0,
        brokenPublications: 0,
        clean: true,
      };
    })
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));

  // A publication belongs to the cycle whose window contains its createdAt:
  // from the cycle's start to the next cycle's start (the last cycle owns up
  // to `generatedAt`). A cycle with no window coverage (publication before
  // the first cycle) stays unassigned — pre-ledger history, not cycle dirt.
  const stored = new Set(
    storedBundles.map((b) => `${b.claimId}\u0000${b.bundleHash}`),
  );
  for (let i = 0; i < cycles.length; i++) {
    const windowEnd =
      i + 1 < cycles.length
        ? cycles[i + 1].startedAt
        : generatedAt > cycles[i].lastEventAt
          ? generatedAt
          : cycles[i].lastEventAt;
    for (const pub of publications) {
      if (pub.createdAt < cycles[i].startedAt || pub.createdAt >= windowEnd) {
        continue;
      }
      cycles[i].publications++;
      if (!stored.has(`${pub.claimId}\u0000${pub.evidenceBundleHash}`)) {
        cycles[i].brokenPublications++;
      }
    }
    cycles[i].clean = cycles[i].brokenPublications === 0;
  }

  // Longest run of consecutive hourly clean cycles.
  let consecutiveClean = 0;
  let run = 0;
  for (let i = 0; i < cycles.length; i++) {
    if (!cycles[i].clean) {
      run = 0;
      continue;
    }
    if (run > 0) {
      const gapMs =
        Date.parse(cycles[i].startedAt) - Date.parse(cycles[i - 1].startedAt);
      if (gapMs < HOURLY_MIN_GAP_MS || gapMs > HOURLY_MAX_GAP_MS) run = 0;
    }
    run++;
    if (run > consecutiveClean) consecutiveClean = run;
  }

  const complete = consecutiveClean >= 3;
  const totalBroken = cycles.reduce((n, c) => n + c.brokenPublications, 0);
  const note = complete
    ? `${consecutiveClean} consecutive hourly cycles with no partial publication — PRD DoD met`
    : cycles.length === 0
      ? "no usage_events rows yet — the scheduler has not run"
      : totalBroken > 0
        ? `${totalBroken} publication(s) reference bundles evidence_bundles does not store — partial publication detected`
        : `only ${consecutiveClean} consecutive clean hourly cycle(s) accumulated — PRD DoD needs 3; remaining wait noted in the task report`;

  return {
    generatedAt,
    requiredConsecutive: 3,
    consecutiveClean,
    complete,
    note,
    cycles,
  };
}

async function readRows(): Promise<{
  events: CycleEventRow[];
  publications: PublicationRow[];
  storedBundles: StoredBundleRow[];
}> {
  const db = getDb();
  const [events, publications, storedBundles] = await Promise.all([
    db
      .select({
        cycleId: schema.usageEvents.cycleId,
        provider: schema.usageEvents.provider,
        endpoint: schema.usageEvents.endpoint,
        ok: schema.usageEvents.ok,
        at: schema.usageEvents.at,
      })
      .from(schema.usageEvents),
    db
      .select({
        claimId: schema.publications.claimId,
        evidenceBundleHash: schema.publications.evidenceBundleHash,
        createdAt: schema.publications.createdAt,
      })
      .from(schema.publications),
    db
      .select({
        claimId: schema.evidenceBundles.claimId,
        bundleHash: schema.evidenceBundles.bundleHash,
      })
      .from(schema.evidenceBundles),
  ]);
  return { events, publications, storedBundles };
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
  readRows()
    .then(({ events, publications, storedBundles }) =>
      writeCycles(
        buildCycleEvidence(
          events,
          publications,
          storedBundles,
          new Date().toISOString(),
        ),
        outDir,
      ),
    )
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
