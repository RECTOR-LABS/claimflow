import Link from "next/link";

import { cn } from "@/lib/utils";
import { formatRobustScore, formatAge } from "@/lib/format";
import type { WatchlistRowStatus } from "@/lib/status";
import { StatusState, type StatusOrBudget, type ThresholdRow } from "@/components/states/status-state";

// The watchlist "state of the evidence" row (SPEC-BE §3.5, SPEC-UIUX §4):
// one of the K = 3 members, always naming its exact state. A blocked member
// renders its gallery state inline (failure isolation); no row is ever blank
// or generic.

export type WatchlistRowData = {
  rwaId: string;
  slot: 1 | 2 | 3;
  status: WatchlistRowStatus;
  blockedReason?: StatusOrBudget;
  lastCycleAt?: string;
  candidateZ?: number;
};

const STATE_TONES: Record<WatchlistRowStatus, string> = {
  monitoring: "bg-info-subtle text-info-emphasis",
  "no-claim": "bg-warning-subtle text-warning-emphasis",
  "claim-detected": "bg-success-subtle text-success-emphasis",
  blocked: "bg-warning-subtle text-warning-emphasis",
};

export function WatchlistRow({
  row,
  thresholds,
  className,
}: {
  row: WatchlistRowData;
  /** Gate thresholds rendered inside a blocked row's gallery state. */
  thresholds?: ThresholdRow[];
  className?: string;
}) {
  return (
    <li
      className={cn(
        "flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:gap-4",
        className,
      )}
    >
      <div className="sm:w-48 sm:shrink-0">
        {/* SPEC-FE §3: the front door links into each per-RWA workspace;
         * the member id is the link, so the row's name survives focus. */}
        <Link
          href={`/rwa/${row.rwaId}`}
          className="font-display text-base text-foreground-emphasis underline-offset-4 transition-colors hover:text-primary-emphasis hover:underline focus-visible:glow-accent"
        >
          {row.rwaId}
        </Link>
        <p className="mt-1 flex items-center gap-2 text-xs text-foreground-subtle">
          <span>Slot {row.slot}</span>
          <span
            className={cn(
              STATE_CHIP,
              STATE_TONES[row.status],
            )}
          >
            {row.status}
          </span>
        </p>
        {row.lastCycleAt ? (
          <p className="mt-1 text-xs tabular-nums text-foreground-muted">
            Last cycle {formatAge(row.lastCycleAt, new Date().toISOString())}
          </p>
        ) : null}
      </div>
      <div className="min-w-0 flex-1">{rowBody(row, thresholds)}</div>
    </li>
  );
}

/* Status chip (design.md §6): token-mapped wash + emphasis text, enum text
 * always present — status is never color-only. */
const STATE_CHIP =
  "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-glass-border";

function rowBody(row: WatchlistRowData, thresholds?: ThresholdRow[]) {
  switch (row.status) {
    case "monitoring":
      return (
        <p className="text-sm text-foreground-subtle">
          Evaluation in flight — the scheduled cycle is gathering this member&apos;s
          evidence (prices → cohort → evaluation → persistence). Nothing partial is
          published mid-run.
        </p>
      );
    case "no-claim":
      return <StatusState status="NO_CLAIM" />;
    case "claim-detected":
      return (
        <div>
          <p className="text-sm text-foreground">
            Candidate dislocation detected: the selection rule (strongest{" "}
            <span className="tabular-nums">|z|</span>, then cohort 24 h volume) names
            the published edition.
          </p>
          <p className="mt-1 text-sm text-foreground">
            <span className="text-foreground-subtle">Candidate </span>
            <span className="font-medium tabular-nums">|z| = {formatRobustScore(row.candidateZ ?? 0)}</span>
            <span className="text-foreground-subtle"> (robust score, not a probability)</span>
          </p>
        </div>
      );
    case "blocked":
      return (
        <StatusState
          status={row.blockedReason ?? "UPSTREAM_UNAVAILABLE"}
          member={row.rwaId}
          thresholds={thresholds}
        />
      );
  }
}
