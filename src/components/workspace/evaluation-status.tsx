import type { z } from "zod";
import type { EvaluationResponseSchema } from "@/lib/api/contracts";
import { formatAge, formatRobustScore } from "@/lib/format";
import { EXCESS_GATE } from "@/lib/formula/constants";
import { PERSISTENCE_SNAPSHOTS } from "@/lib/formula/score";
import { StatusState } from "@/components/states/status-state";

// The workspace evaluation status (SPEC-FE §2/§3): the closed §9.2 status
// rendered as its designed gallery state, `asOf` with its visible age, the
// persistence chain, and the score always labeled "robust score, not a
// probability". No number is ever re-derived here.

type Evaluation = z.infer<typeof EvaluationResponseSchema>;

export function EvaluationStatus({
  evaluation,
  now,
  className,
}: {
  evaluation: Evaluation;
  /** ISO instant the visible age is computed against (defaults to the call time). */
  now?: string;
  className?: string;
}) {
  const asOfAge =
    evaluation.asOf === undefined
      ? null
      : formatAge(evaluation.asOf, now ?? new Date().toISOString());

  return (
    <section
      className={
        className ?? "rounded-2xl border border-border-subtle bg-muted/40 p-4"
      }
    >
      <h2 className="font-display text-lg text-foreground-emphasis">
        Evaluation status
      </h2>
      {asOfAge !== null ? (
        <p className="mt-1 text-xs tabular-nums text-foreground-muted">
          As of {evaluation.asOf} ({asOfAge})
        </p>
      ) : null}
      <div className="mt-3">
        <StatusState status={evaluation.status} />
      </div>
      <dl className="mt-3 space-y-1 text-sm">
        {evaluation.cohortHash !== undefined ? (
          <div className="flex justify-between gap-4">
            <dt className="text-foreground-muted">Cohort</dt>
            <dd className="tabular-nums text-foreground">
              {evaluation.cohortHash.slice(0, 12)}
            </dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-4">
          <dt className="text-foreground-muted">Persistence chain</dt>
          <dd className="tabular-nums text-foreground">
            {evaluation.persistenceStatus.count} of {PERSISTENCE_SNAPSHOTS}{" "}
            same-sign snapshots
            {evaluation.persistenceStatus.ok
              ? ": chain established"
              : evaluation.persistenceStatus.resetReason !== undefined
                ? `: reset (${evaluation.persistenceStatus.resetReason})`
                : ": accumulating"}
          </dd>
        </div>
        {evaluation.score !== undefined ? (
          <div className="flex justify-between gap-4">
            <dt className="text-foreground-muted">Score (robust score, not a probability)</dt>
            <dd className="tabular-nums text-foreground">
              |z| = {formatRobustScore(evaluation.score.robustScore)} · excess{" "}
              {(evaluation.score.excessDivergence * 100).toFixed(2)}% (
              {Math.round(EXCESS_GATE * 10_000)} bp gate)
            </dd>
          </div>
        ) : null}
        {evaluation.gate !== undefined ? (
          <div className="flex justify-between gap-4">
            <dt className="text-foreground-muted">Gate outcome</dt>
            <dd className="text-foreground">
              {evaluation.gate.status}
              {evaluation.gate.failedGate !== undefined
                ? `: failed gate ${evaluation.gate.failedGate}`
                : ""}
            </dd>
          </div>
        ) : null}
      </dl>
    </section>
  );
}
