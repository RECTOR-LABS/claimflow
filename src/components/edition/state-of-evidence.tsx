import {
  BUDGET_VOICE,
  type EditionRejection,
} from "@/lib/prose/no-claim";
import { statusMessage } from "@/lib/status";
import { cn } from "@/lib/utils";

// The "state of the evidence" aggregates (SPEC-UIUX §6/§11.5, plan Task
// 33): a Tremor-derived BarList as micro-viz over the stored cycle's
// rejection tallies — deterministic counts, insertion order over the stored
// JSON, nothing invented — so a no-claim week still delivers shareable
// insight. Never dashboard furniture: one glass panel per edition.
// Reader-first (plan Task 7): each row's visible label is the typed
// sentence, the count sits at the right, and the §9.2 enum code lives in
// the row's Technical detail disclosure — status is never color-only, and
// no hover title carries the meaning anymore.

/** The row's human voice: the §5 budget sentence for the row contract's
 * single extra value, the typed §9.2 message for every other reason. */
function rowVoice(reason: EditionRejection["reason"]): string {
  return reason === "CYCLE_BUDGET_REACHED"
    ? BUDGET_VOICE
    : statusMessage(reason);
}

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
      className={cn("glass-panel rounded-2xl p-5 text-sm", className)}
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
            className="relative overflow-hidden rounded-md border border-glass-border bg-glass-bg"
          >
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-0 rounded-sm bg-emphasis"
              style={{ width: `${Math.round((count / total) * 100)}%` }}
            />
            <div className="relative flex items-baseline justify-between gap-4 px-3 pt-2">
              <span className="min-w-0 text-foreground">{rowVoice(reason)}</span>
              <span className="shrink-0 tabular-nums text-foreground-subtle">
                {count} member outcome{count === 1 ? "" : "s"}
              </span>
            </div>
            <details className="relative px-3 pb-2">
              <summary className="cursor-pointer rounded-md px-1 py-0.5 text-xs text-foreground-subtle hover:text-foreground focus-visible:glow-accent">
                Technical detail
              </summary>
              <span className="mt-1 block font-mono text-xs text-foreground-muted">
                {reason}
              </span>
            </details>
          </li>
        ))}
      </ol>
    </section>
  );
}
