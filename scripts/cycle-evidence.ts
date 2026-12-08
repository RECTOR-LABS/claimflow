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

/** The hourly snapshot fires at :05 (vercel.json); tolerate dispatcher skew
 * around that minute when attributing a cycle to the hourly schedule. */
const SNAPSHOT_MINUTE = 5;
const SNAPSHOT_MINUTE_TOLERANCE = 9;

/**
 * Is this cycle one of the hourly snapshot runs (the sequence the PRD DoD
 * counts)? Two discriminators, documented for the note field:
 *
 * 1. Data discriminator — snapshot cycles are `cycle_<ts>` ids. The other
 *    scheduled jobs tag theirs distinctly (`discovery:<ts>`,
 *    `revision:<ts>`), and the 15-minute usage poll records no
 *    usage_events rows at all (it bills nothing: its `/key` read runs
 *    outside any cycle). An allowlist on the `cycle_` prefix excludes
 *    every other tag, known or future.
 * 2. Cadence attribution — a `cycle_` id is snapshot-origin only when the
 *    cycle STARTED on the hourly schedule (circular minute-distance ≤ 9
 *    from the :05 fire). Manual/on-demand `cycle_` runs (scripts/
 *    run-cycle.ts, the on-demand trigger) that fire within that tolerance
 *    are indistinguishable from scheduled fires and count as snapshot
 *    fires — disclosed here and in the note basis. Off-schedule cycles
 *    are excluded, so the measured run is genuinely the scheduled hourly
 *    sequence — raw array adjacency would reset the run whenever a
 *    non-hourly cycle lands between two snapshot fires.
 */
export function isSnapshotOriginCycle(cycleId: string, startedAt: string): boolean {
  if (!cycleId.startsWith("cycle_")) return false;
  const minute = new Date(startedAt).getUTCMinutes();
  const after = (minute - SNAPSHOT_MINUTE + 60) % 60;
  const before = (SNAPSHOT_MINUTE - minute + 60) % 60;
  return after <= SNAPSHOT_MINUTE_TOLERANCE || before <= SNAPSHOT_MINUTE_TOLERANCE;
}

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

  // A publication belongs to the snapshot cycle whose window contains its
  // createdAt. Windows are sliced over the SNAPSHOT-ORIGIN sequence only
  // (snapshot i owns [startedAt, next snapshot's startedAt); the last
  // snapshot owns up to max(generatedAt, its own lastEventAt)) — the same
  // window rule as before, applied to the sequence the run measures. An
  // excluded (off-cadence or other-job) cycle never owns a window: its
  // publications are attributed to the ENCLOSING snapshot fire, so dirt
  // can never be silently absorbed by a cycle the run excludes — the
  // enclosing snapshot reads dirty and the run resets, exactly as raw
  // adjacency surfaced it pre-fix. A publication before the first
  // snapshot's start stays unassigned — pre-ledger history, not cycle
  // dirt (unchanged doctrine).
  const stored = new Set(
    storedBundles.map((b) => `${b.claimId}\u0000${b.bundleHash}`),
  );
  const snapshotCycles = cycles.filter((c) =>
    isSnapshotOriginCycle(c.cycleId, c.startedAt),
  );
  const windowEnd = (index: number): string => {
    const cycle = snapshotCycles[index];
    if (index + 1 < snapshotCycles.length) {
      return snapshotCycles[index + 1].startedAt;
    }
    return generatedAt > cycle.lastEventAt ? generatedAt : cycle.lastEventAt;
  };
  for (const pub of publications) {
    const owner = snapshotCycles.findIndex(
      (cycle, i) =>
        pub.createdAt >= cycle.startedAt && pub.createdAt < windowEnd(i),
    );
    if (owner === -1) continue; // pre-ledger history — no snapshot window covers it
    snapshotCycles[owner].publications++;
    if (!stored.has(`${pub.claimId}\u0000${pub.evidenceBundleHash}`)) {
      snapshotCycles[owner].brokenPublications++;
    }
  }
  for (const cycle of cycles) {
    cycle.clean = cycle.brokenPublications === 0;
  }

  // Longest run of consecutive clean hourly SNAPSHOT cycles (PRD DoD):
  // the run is measured over the snapshot-origin sequence only, with the
  // 45–75m gap check between consecutive SNAPSHOT fires — interleaved
  // non-snapshot cycles (usage-cadence noise, manual runs, discovery/
  // revisions) neither extend nor reset the hourly run. Raw array
  // adjacency would reset the run every hour such a cycle lands between
  // two snapshot fires, making the DoD unreachable by construction while
  // any other job fires.
  const excluded = cycles.length - snapshotCycles.length;
  let consecutiveClean = 0;
  let run = 0;
  for (let i = 0; i < snapshotCycles.length; i++) {
    if (!snapshotCycles[i].clean) {
      run = 0;
      continue;
    }
    if (run > 0) {
      const gapMs =
        Date.parse(snapshotCycles[i].startedAt) -
        Date.parse(snapshotCycles[i - 1].startedAt);
      if (gapMs < HOURLY_MIN_GAP_MS || gapMs > HOURLY_MAX_GAP_MS) run = 0;
    }
    run++;
    if (run > consecutiveClean) consecutiveClean = run;
  }

  const totalBroken = cycles.reduce((n, c) => n + c.brokenPublications, 0);
  // The DoD is met only when the run reached 3 AND no partial publication
  // exists anywhere in the ledger (including inside excluded cycles'
  // windows, which attribute to their enclosing snapshot) — "PRD DoD met"
  // must never print while brokenPublications > 0.
  const complete = consecutiveClean >= 3 && totalBroken === 0;
  const basis = `${consecutiveClean} consecutive clean hourly snapshot cycle(s); ${excluded} non-snapshot-cadence cycle(s) excluded (off-schedule or other-job runs; their window publications attribute to the enclosing snapshot)`;
  const note = complete
    ? `${basis} — PRD DoD met`
    : cycles.length === 0
      ? "no usage_events rows yet — the scheduler has not run"
      : totalBroken > 0
        ? `${totalBroken} publication(s) reference bundles evidence_bundles does not store — partial publication detected; ${basis}`
        : `PRD DoD needs 3: ${basis}; remaining wait noted in the task report`;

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

const isDirectInvocation =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isDirectInvocation) {
  // import.meta.url is a file URL only under direct node/tsx execution;
  // module consumers (tests) may load this file through other loaders.
  const repoRoot = fileURLToPath(new URL("..", import.meta.url));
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
