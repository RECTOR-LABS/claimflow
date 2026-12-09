import { cn } from "@/lib/utils";
import {
  publicationBehavior,
  statusMessage,
  type Status,
} from "@/lib/status";

// The failure gallery (SPEC-UIUX §5, SPEC-FE §5): one designed state per
// closed §9.2 value, plus the single watchlist-row budget value. Each state
// names the status (enum text, never color-only), explains what failed with
// the exact datum, states the publication consequence, and names the next
// action. Threshold-honest copy only — consequences, not apologies.

export type StatusOrBudget = Status | "CYCLE_BUDGET_REACHED";

export type ThresholdRow = { label: string; observed: string; limit: string };

const TONES = {
  info: "bg-info-subtle text-info-emphasis",
  success: "bg-success-subtle text-success-emphasis",
  warning: "bg-warning-subtle text-warning-emphasis",
  destructive: "bg-destructive-subtle text-destructive-emphasis",
} as const;

function toneFor(status: StatusOrBudget): keyof typeof TONES {
  if (status === "CYCLE_BUDGET_REACHED") return "warning";
  if (publicationBehavior(status) === "stop-all") return "destructive";
  if (status === "VERIFIED") return "success";
  return "warning";
}

function explanationFor(status: StatusOrBudget, detail?: string): string {
  if (status === "CYCLE_BUDGET_REACHED") {
    return (
      "Cycle budget reached: the member is skipped whole — never partially evaluated." +
      (detail ? ` ${detail}` : "")
    );
  }
  return statusMessage(status) + (detail ? ` ${detail}` : "");
}

/**
 * The member-named budget skip sentence, shared by the row's layer-1
 * paragraph and StatusState's disclosure rendering — one template, one
 * voice (Task 7 owns the long-form BUDGET_VOICE in prose/no-claim.ts).
 */
export function budgetMemberSentence(member: string): string {
  return (
    `${member} was skipped this cycle — the watchlist's call budget ran ` +
    "out, and members are skipped whole, never partially evaluated."
  );
}

function consequenceFor(status: StatusOrBudget): string {
  if (status === "CYCLE_BUDGET_REACHED") {
    return "Publication is skipped for this member this cycle; the other members are unaffected.";
  }
  switch (publicationBehavior(status)) {
    case "publish":
      return "A candidate claim is eligible for publication.";
    case "stop-all":
      return "Evaluation and publication are paused across the entire watchlist — nothing partial is published.";
    case "suppress":
      return "Publication is blocked for this member and this cohort version.";
  }
}

function nextActionFor(status: StatusOrBudget): string {
  switch (status) {
    case "VERIFIED":
      return "Review the candidate claim and publish the edition.";
    case "SOLANA_TARGET_REQUIRED":
      return "Select a Solana-deployed target in the workspace.";
    case "INSUFFICIENT_DATA":
      return "Wait for more hourly buckets to accumulate — missing buckets are never interpolated.";
    case "INSUFFICIENT_QUOTE_AMOUNT":
      return "Nothing to do — the check size is never rounded up.";
    case "STALE":
      return "Wait for a fresh snapshot; persistence re-enters only on a new cohortHash.";
    case "STALE_CACHE":
      return "Inspect the stale bundle, or wait for the next live fetch.";
    case "LOW_LIQUIDITY":
    case "WIDE_SPREAD":
      return "Re-evaluate once a qualified venue passes the floors shown below.";
    case "STRUCTURAL_BREAK":
      return "Recompute as a new cohort version — the path is never silently rebased.";
    case "CORPORATE_ACTION_PENDING":
      return "Re-evaluate after the activation window clears.";
    case "UNIT_UNVERIFIED":
      return "Re-run on-chain decimals verification before any independent-quote approval.";
    case "NO_ROUTE":
    case "CROSS_CHECK_FAILED":
      return "Re-evaluate with a fresh quote; no fallback to an older quote is ever used.";
    case "RATE_LIMITED":
      return "Wait for the budget window to reset — the /key poll refreshes after each run.";
    case "UPSTREAM_UNAVAILABLE":
      return "Wait for the provider to recover; the next scheduled cycle retries within the budget.";
    case "SCHEMA_DRIFT":
      return "Re-pin the endpoint schema before evaluation resumes watchlist-wide.";
    case "COINGECKO_REQUIRED":
      return "Restore CoinGecko access — evaluation resumes only with the key active.";
    case "NO_CLAIM":
      return "No action — the honest negative is the outcome this cycle, stated with its reason.";
    case "CYCLE_BUDGET_REACHED":
      return "The next cycle evaluates this member afresh within the call budget.";
  }
}

export function StatusState({
  status,
  detail,
  thresholds,
  member,
  className,
}: {
  status: StatusOrBudget;
  detail?: string;
  thresholds?: ThresholdRow[];
  /** Member name for the cycle-budget template ("{member} skipped this cycle"). */
  member?: string;
  className?: string;
}) {
  const isBudget = status === "CYCLE_BUDGET_REACHED";
  const isHardStop = status === "COINGECKO_REQUIRED" || status === "SCHEMA_DRIFT";
  const explanation =
    isBudget && member
      ? budgetMemberSentence(member)
      : explanationFor(status, detail);

  return (
    <article
      className={cn(
        "rounded-2xl border p-4",
        isHardStop
          ? "border-destructive-emphasis/40 bg-destructive-subtle/30"
          : "border-border-subtle bg-muted/40",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        {isHardStop ? (
          <span
            className={cn(
              "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium",
              TONES.destructive,
            )}
          >
            Hard stop
          </span>
        ) : null}
        <span
          className={cn(
            "inline-flex items-center rounded-md px-2 py-0.5 font-mono text-xs font-medium",
            TONES[toneFor(status)],
          )}
        >
          {status}
        </span>
      </div>
      <p className="mt-2 text-sm text-foreground">{explanation}</p>
      {thresholds !== undefined && thresholds.length > 0 ? (
        <table className="mt-3 w-full text-sm">
          <caption className="sr-only">Gate thresholds and observed values</caption>
          <tbody>
            {thresholds.map((t) => (
              <tr key={t.label} className="border-t border-border-subtle">
                <th scope="row" className="py-1 pr-3 text-left font-normal text-foreground-subtle">
                  {t.label}
                </th>
                <td className="py-1 pr-3 text-right tabular-nums text-foreground">{t.observed}</td>
                <td className="py-1 text-right tabular-nums text-foreground-subtle">{t.limit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      <dl className="mt-3 space-y-1 text-sm">
        <div className="flex gap-2">
          <dt className="shrink-0 text-foreground-muted">Consequence:</dt>
          <dd className="text-foreground-subtle">{consequenceFor(status)}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="shrink-0 text-foreground-muted">Next action:</dt>
          <dd className="text-foreground-subtle">{nextActionFor(status)}</dd>
        </div>
      </dl>
    </article>
  );
}
