import type { z } from "zod";
import type { EvaluationResponseSchema } from "@/lib/api/contracts";
import { DivergenceChart } from "@/components/viz/divergence-chart";
import { PersistenceTracker } from "@/components/viz/persistence-tracker";
import { SourceCallTable, type SourceCallRow } from "@/components/viz/source-call-table";
import { formatRobustScore } from "@/lib/format";

// The evaluation detail surface (SPEC-UIUX §6): divergence chart, peer-path
// table, baseline (m, MAD), robust score always labeled, persistence
// snapshots and the source-call manifest. One rule above all: no
// mixed-cohort series is ever rendered — when the stored series belongs to
// a cohort other than the current freeze, the re-freeze notice replaces
// the whole series block.

type Evaluation = z.infer<typeof EvaluationResponseSchema>;
type PathPoint = Evaluation["pathPoints"][number];

/** Per-issuer path summary: the issuer's latest bucket on record. */
export function buildPeerPaths(points: readonly PathPoint[]): PathPoint[] {
  const latest = new Map<string, PathPoint>();
  for (const point of points) {
    const held = latest.get(point.issuerId);
    if (held === undefined || point.bucketMs > held.bucketMs) {
      latest.set(point.issuerId, point);
    }
  }
  return [...latest.values()].sort((a, b) =>
    a.issuerId.localeCompare(b.issuerId),
  );
}

/**
 * The re-freeze notice: names both cohort hashes and explains that no
 * series is shown, because a series spanning two cohort freezes would be
 * a fabricated splice, not evidence.
 */
export function CohortRefreezeNotice({
  storedCohortHash,
  currentCohortHash,
  className,
}: {
  storedCohortHash: string;
  currentCohortHash: string;
  className?: string;
}) {
  return (
    <aside
      data-testid="cohort-refreeze-notice"
      className={
        className ?? "rounded-2xl border border-border-subtle bg-muted/40 p-4"
      }
    >
      <h3 className="font-display text-base text-foreground-emphasis">
        Cohort re-frozen: stored series not shown
      </h3>
      <p className="mt-2 text-sm text-foreground-muted">
        The stored path series belongs to cohort{" "}
        <span className="tabular-nums text-foreground">{storedCohortHash.slice(0, 12)}</span>
        , but the current cohort freeze is{" "}
        <span className="tabular-nums text-foreground">{currentCohortHash.slice(0, 12)}</span>
        . A path drawn across two cohort freezes would splice different peer
        sets together, so the series is withheld until the next evaluation
        completes on the current cohort.
      </p>
    </aside>
  );
}

function BaselineScore({
  evaluation,
}: {
  evaluation: Evaluation;
}) {
  return (
    <dl className="grid gap-1 text-sm">
      {evaluation.baseline !== undefined ? (
        <>
          <div className="flex justify-between gap-4">
            <dt className="text-foreground-muted">Baseline (median divergence)</dt>
            <dd className="tabular-nums text-foreground">
              {evaluation.baseline.medianDivergence.toFixed(4)}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-foreground-muted">MAD</dt>
            <dd className="tabular-nums text-foreground">
              {evaluation.baseline.mad.toFixed(4)}
            </dd>
          </div>
        </>
      ) : null}
      {evaluation.score !== undefined ? (
        <div className="flex justify-between gap-4">
          <dt className="text-foreground-muted">Score (robust score, not a probability)</dt>
          <dd className="tabular-nums text-foreground-emphasis">
            {formatRobustScore(evaluation.score.robustScore)}
          </dd>
        </div>
      ) : null}
    </dl>
  );
}

function PeerPathTable({ points }: { points: readonly PathPoint[] }) {
  const paths = buildPeerPaths(points);
  return (
    <table
      data-testid="peer-path-table"
      className="w-full border-collapse text-sm"
    >
      <thead>
        <tr className="border-b border-border-subtle text-left text-xs text-foreground-muted">
          <th scope="col" className="py-1.5 font-medium">Issuer</th>
          <th scope="col" className="py-1.5 text-right font-medium">Cumulative return</th>
          <th scope="col" className="py-1.5 text-right font-medium">Peer median</th>
          <th scope="col" className="py-1.5 text-right font-medium">Divergence</th>
        </tr>
      </thead>
      <tbody>
        {paths.map((p) => (
          <tr key={p.issuerId} className="border-b border-border-subtle/60">
            <td className="py-1.5 text-foreground">{p.issuerId}</td>
            <td className="py-1.5 text-right tabular-nums text-foreground">
              {p.cumulativeReturn.toFixed(4)}
            </td>
            <td className="py-1.5 text-right tabular-nums text-foreground">
              {p.peerMedianReturn.toFixed(4)}
            </td>
            <td className="py-1.5 text-right tabular-nums text-foreground-emphasis">
              {p.divergence.toFixed(4)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function EvaluationDetail({
  evaluation,
  sourceCalls,
  currentCohortHash,
  targetIssuerId,
  className,
}: {
  evaluation: Evaluation;
  /** The run's §4.5 source-call manifest rows. */
  sourceCalls: readonly SourceCallRow[];
  /** The cohort hash the evaluation would run against now — a mismatch
   * with the stored series suppresses every series render. */
  currentCohortHash?: string;
  targetIssuerId?: string;
  className?: string;
}) {
  const mixedCohort =
    evaluation.cohortHash !== undefined &&
    currentCohortHash !== undefined &&
    evaluation.cohortHash !== currentCohortHash;

  return (
    <section className={className ?? "rounded-2xl border border-border-subtle bg-muted/40 p-4"}>
      <h2 className="font-display text-lg text-foreground-emphasis">
        Evaluation detail
      </h2>
      <div className="mt-4">
        <BaselineScore evaluation={evaluation} />
      </div>
      {mixedCohort ? (
        <div className="mt-4">
          <CohortRefreezeNotice
            storedCohortHash={evaluation.cohortHash!}
            currentCohortHash={currentCohortHash}
          />
        </div>
      ) : (
        <>
          {evaluation.pathPoints.length > 0 ? (
            <div className="mt-4">
              <h3 className="text-sm font-medium text-foreground-muted">
                Divergence vs peer median
              </h3>
              <DivergenceChart
                points={evaluation.pathPoints}
                targetIssuerId={targetIssuerId}
                className="mt-2 h-56 w-full"
              />
              <h3 className="mt-4 text-sm font-medium text-foreground-muted">
                Peer paths
              </h3>
              <div className="mt-2">
                <PeerPathTable points={evaluation.pathPoints} />
              </div>
            </div>
          ) : null}
          {evaluation.persistence.length > 0 ? (
            <div className="mt-4">
              <h3 className="text-sm font-medium text-foreground-muted">
                Persistence snapshots
              </h3>
              <PersistenceTracker snapshots={evaluation.persistence} className="mt-2" />
            </div>
          ) : null}
        </>
      )}
      {sourceCalls.length > 0 ? (
        <div className="mt-4">
          <h3 className="text-sm font-medium text-foreground-muted">
            Source calls
          </h3>
          <SourceCallTable calls={sourceCalls} className="mt-2" />
        </div>
      ) : null}
    </section>
  );
}
