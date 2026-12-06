import { cn } from "@/lib/utils";
import type { EditionRejection } from "@/lib/prose/no-claim";
import { statusMessage } from "@/lib/status";

// The "state of the evidence" aggregates (SPEC-UIUX §6/§11.5, plan Task
// 33): a Tremor-derived BarList as micro-viz over the stored cycle's
// rejection tallies — deterministic counts, insertion order over the stored
// JSON, nothing invented — so a no-claim week still delivers shareable
// insight. Never dashboard furniture: one bordered block per edition.
// Status is never color-only — every row names the §9.2 value in text.

export function StateOfEvidence({
  rejections,
  className,
}: {
  rejections: readonly EditionRejection[];
  className?: string;
}) {
  const tallies = new Map<EditionRejection["reason"], number>();
  for (const rejection of rejections) {
    tallies.set(rejection.reason, (tallies.get(rejection.reason) ?? 0) + 1);
  }
  const total = rejections.length;

  return (
    <section
      data-testid="state-of-evidence"
      aria-label="State of the evidence"
      className={cn(
        "rounded-2xl border border-border-subtle bg-muted/40 p-5 text-sm",
        className,
      )}
    >
      <h2 className="font-display text-base text-foreground-emphasis">
        State of the evidence
      </h2>
      <p className="mt-1 text-xs text-foreground-subtle">
        {total} member outcome{total === 1 ? "" : "s"} recorded; no claim met
        the evidence bar. The tallies are deterministic counts over the stored
        cycle JSON.
      </p>
      <ol className="mt-3 space-y-2">
        {[...tallies.entries()].map(([reason, count]) => (
          <li
            key={reason}
            className="relative overflow-hidden rounded-md border border-border-subtle bg-background"
          >
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-0 rounded-sm bg-emphasis"
              style={{ width: `${Math.round((count / total) * 100)}%` }}
            />
            <div className="relative flex items-baseline justify-between gap-4 px-3 py-2">
              <span className="min-w-0 truncate text-foreground" title={titleFor(reason)}>
                {reason}
              </span>
              <span className="shrink-0 tabular-nums text-foreground-subtle">
                {count} member outcome{count === 1 ? "" : "s"}
              </span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** The gallery voice behind each tally row's truncated label. */
function titleFor(reason: EditionRejection["reason"]): string {
  return reason === "CYCLE_BUDGET_REACHED"
    ? "Cycle budget (≤ 75 calls) reached: the member is skipped whole — never partially evaluated."
    : statusMessage(reason);
}
