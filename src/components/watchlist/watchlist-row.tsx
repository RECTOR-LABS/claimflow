import Link from "next/link";
import { CircleDashed, CircleSlash, ShieldAlert, TrendingUp } from "lucide-react";

import { cn } from "@/lib/utils";
import { formatRobustScore } from "@/lib/format";
import { checkedLine, MEMBER_COUNT, plainRowLabel } from "@/lib/reader";
import { statusMessage, type WatchlistRowStatus } from "@/lib/status";
import { StatusState, budgetMemberSentence, type StatusOrBudget, type ThresholdRow } from "@/components/states/status-state";

// The watchlist "state of the evidence" row (SPEC-UIUX §4, reader-first
// plan): two layers. Layer 1 is the reading surface — the plain editorial
// chip, the membership line, the human sentence, and the freshness line.
// Layer 2 is the native <details> disclosure holding the technical gallery
// state. A blocked thing says "Blocked"; no row is ever blank or generic.
// Script-free: the disclosure is native markup, no client JS.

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

const STATE_ICONS: Record<WatchlistRowStatus, typeof CircleDashed> = {
  monitoring: CircleDashed,
  "no-claim": CircleSlash,
  "claim-detected": TrendingUp,
  blocked: ShieldAlert,
};

export function WatchlistRow({
  row,
  thresholds,
  className,
}: {
  row: WatchlistRowData;
  /** Gate thresholds rendered inside a blocked row's disclosure state. */
  thresholds?: ThresholdRow[];
  className?: string;
}) {
  const Icon = STATE_ICONS[row.status];
  return (
    <li
      data-testid="reader-row"
      className={cn(
        "flex flex-col gap-3 px-5 py-3 sm:px-6 md:flex-row md:items-start md:justify-between",
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        {/* SPEC-FE §3: the front door links into each per-RWA workspace;
         * the member id is the link, so the row's name survives focus. */}
        <p className="flex flex-wrap items-center gap-2">
          <Link
            href={`/rwa/${row.rwaId}`}
            className="font-display text-base font-medium text-foreground-emphasis underline-offset-4 transition-colors hover:text-primary-emphasis hover:underline focus-visible:glow-accent"
          >
            {row.rwaId}
          </Link>
          <span
            className={cn(
              STATE_CHIP,
              STATE_TONES[row.status],
            )}
          >
            <Icon className="size-3.5" aria-hidden="true" />
            {plainRowLabel(row.status)}
          </span>
        </p>
        <p className="mt-1 text-xs text-foreground-muted">
          Member {row.slot} of {MEMBER_COUNT}
        </p>
        {layerOne(row)}
        <p className="mt-1 text-xs tabular-nums text-foreground-muted">
          {checkedLine(row.lastCycleAt, new Date().toISOString())}
        </p>
      </div>
      <details className="shrink-0 md:w-56 md:border-l md:border-glass-border md:pl-5 lg:w-64">
        <summary className="w-fit cursor-pointer rounded-md px-1 py-0.5 text-xs text-foreground-subtle transition-colors hover:text-foreground focus-visible:glow-accent">
          Technical detail
        </summary>
        <div className="mt-3 text-sm">{disclosure(row, thresholds)}</div>
      </details>
    </li>
  );
}

/* Status chip (design.md §6): token-mapped wash + emphasis text, plain
 * editorial label always present — status is never color-only. */
const STATE_CHIP =
  "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-glass-border";

/** Layer-1 reading surface: the human sentence for this row's state. */
function layerOne(row: WatchlistRowData) {
  switch (row.status) {
    case "monitoring":
      return null;
    case "no-claim":
      return (
        <p className="mt-2 text-sm text-foreground">{statusMessage("NO_CLAIM")}</p>
      );
    case "claim-detected":
      return (
        <div className="mt-2">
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
        <p className="mt-2 text-sm text-foreground">
          {row.blockedReason === "CYCLE_BUDGET_REACHED"
            ? budgetMemberSentence(row.rwaId)
            : statusMessage(row.blockedReason ?? "UPSTREAM_UNAVAILABLE")}
        </p>
      );
  }
}

/** Layer-2 disclosure content: the designed gallery state per row status. */
function disclosure(row: WatchlistRowData, thresholds?: ThresholdRow[]) {
  switch (row.status) {
    case "monitoring":
      return (
        <div>
          <p className="text-sm text-foreground-subtle">
            Evaluation in flight — the scheduled cycle is gathering this member&apos;s
            evidence (prices → cohort → evaluation → persistence). Nothing partial is
            published mid-run.
          </p>
          <p className="mt-2">
            <span className="rounded-md bg-muted/60 px-2 py-0.5 font-mono text-xs text-foreground-subtle">
              {row.status}
            </span>
          </p>
        </div>
      );
    case "no-claim":
      return <StatusState status="NO_CLAIM" />;
    case "claim-detected":
      return <StatusState status="VERIFIED" />;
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
