import type { z } from "zod";
import type { EvaluationResponseSchema } from "@/lib/api/contracts";
import { cn } from "@/lib/utils";

// The persistence tracker (SPEC-UIUX §6): Tremor Tracker strip as
// micro-viz — one block per stored snapshot, its sign written out so the
// chain is never conveyed by color alone (ADR-013 §5).

type Snapshot = z.infer<
  (typeof EvaluationResponseSchema)["shape"]["persistence"]
>[number];

/** UTC clock time of an ISO snapshot: "10:05". */
function clockTime(iso: string): string {
  return iso.slice(11, 16);
}

export function PersistenceTracker({
  snapshots,
  className,
}: {
  snapshots: readonly Snapshot[];
  className?: string;
}) {
  const sameSign =
    snapshots.length > 0 &&
    snapshots.every((s) => s.sign === snapshots[0].sign);
  const chainSign = sameSign ? snapshots[0].sign : null;

  return (
    <div className={className} data-testid="persistence-tracker">
      <div className="flex w-full gap-1" role="img"
        aria-label={`Persistence: ${snapshots.map((s) => `${clockTime(s.snapshotAt)} ${s.sign}`).join(", ")}`}
      >
        {snapshots.map((s) => (
          <div
            key={s.snapshotAt}
            data-testid="persistence-block"
            data-sign={s.sign}
            title={`${s.snapshotAt} — divergence ${s.divergence.toFixed(4)} (${s.sign})`}
            className={cn(
              "flex-1 rounded-md border px-2 py-1.5 text-center text-xs",
              s.sign === "positive"
                ? "border-primary-subtle bg-primary-subtle/40"
                : "border-border-default bg-muted/60",
            )}
          >
            <span className="tabular-nums text-foreground-emphasis">
              {clockTime(s.snapshotAt)}
            </span>
            <span className="block text-foreground-muted">{s.sign}</span>
          </div>
        ))}
      </div>
      <p
        data-testid="persistence-chain"
        className="mt-2 text-xs text-foreground-muted"
      >
        {chainSign !== null
          ? `${snapshots.length} consecutive ${chainSign} snapshots`
          : "Signs differ — the persistence chain is broken"}
      </p>
    </div>
  );
}
