import {
  persistenceStatus,
  type PersistenceStatus,
  type PersistenceSnapshot as FormulaSnapshot,
} from "@/lib/formula/score";
import type { EvalDeps } from "@/lib/pipeline/evaluate";

// Persistence evaluation run (SPEC-BE §9.2, §10): re-reads the last 3
// persistence snapshots for the member's frozen cohortHash and classifies
// the persistence chain — three consecutive same-sign snapshots ≥ 5 min
// apart on one cohortHash. Any missing/stale/invalid snapshot, sign change,
// or cohort-hash change resets the count per `persistenceStatus`. Call this
// after the current cycle's snapshot has been appended, so the count
// includes the snapshot this evaluation just produced. Pure repository
// reads — no upstream calls.

export type PersistenceRun = PersistenceStatus & {
  /** The frozen cohort the chain is bound to (null when none is frozen). */
  cohortHash: string | null;
};

/**
 * Classify the member's persistence chain. The snapshot series is the
 * target issuer's divergence; the target is the issuer present in every
 * returned snapshot (the pipeline appends exactly the target's point per
 * snapshot), so no upstream data is needed to identify it. With no frozen
 * cohort or no readable chain the result is a zero count with reset
 * reason `MISSING` — never an invented value.
 */
export async function runPersistence(rwaId: string, deps: EvalDeps): Promise<PersistenceRun> {
  const cohort = await deps.repos.cohorts.latestByCanonicalId(rwaId);
  if (cohort === null) {
    return { cohortHash: null, count: 0, ok: false, resetReason: "MISSING" };
  }

  const snapshots = await deps.repos.paths.last(3, cohort.cohortHash);
  const targetIssuerId = commonIssuerId(snapshots);
  if (targetIssuerId === null) {
    return { cohortHash: cohort.cohortHash, count: 0, ok: false, resetReason: "MISSING" };
  }

  const series: FormulaSnapshot[] = [];
  for (const snapshot of snapshots) {
    const point = snapshot.points.find((p) => p.issuerId === targetIssuerId);
    if (point === undefined) continue;
    series.push({
      snapshotAt: Date.parse(snapshot.at),
      divergence: point.divergence,
      cohortHash: snapshot.cohortHash,
    });
  }
  if (series.length === 0) {
    return { cohortHash: cohort.cohortHash, count: 0, ok: false, resetReason: "MISSING" };
  }

  const newest = series[series.length - 1];
  const currentSign = Math.sign(newest.divergence);
  const status = persistenceStatus(series, currentSign);
  return { cohortHash: cohort.cohortHash, ...status };
}

/** The issuer id carried by every snapshot (the pipeline's target). */
export function commonIssuerId(
  snapshots: { points: { issuerId: string }[] }[],
): string | null {
  if (snapshots.length === 0) return null;
  const [first, ...rest] = snapshots;
  for (const point of first.points) {
    if (rest.every((snapshot) => snapshot.points.some((p) => p.issuerId === point.issuerId))) {
      return point.issuerId;
    }
  }
  return null;
}
