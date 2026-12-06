import { KeyUsageResponseSchema } from "@/lib/api/contracts";
import { apiFetch } from "@/lib/api/client";
import { TrackerStrip } from "@/components/watchlist/tracker-strip";

// The workspace budget widget (SPEC-FE §3.5, SPEC-UIUX §4): renders the call
// ledger from GET /api/key-usage — per-endpoint tracker (micro-viz), monthly
// remaining, and the gate G8 14-day projection — against the ≤ 25-per-member
// / ≤ 75-per-cycle budget. Degradation is labeled and honest, never a
// spinner-forever.

const PER_MEMBER_CAP = 25;
const PER_CYCLE_CAP = 75;

export async function BudgetWidget({
  className,
}: {
  className?: string;
} = {}) {
  const usage = await apiFetch("/api/key-usage", KeyUsageResponseSchema).catch(
    () => null,
  );

  if (usage === null) {
    return (
      <section
        className={
          className ??
          "rounded-2xl border border-border-subtle bg-muted/40 p-4 text-sm text-foreground-subtle"
        }
      >
        <h2 className="font-display text-base text-foreground-emphasis">Budget</h2>
        <p className="mt-2">
          Budget unavailable — the usage ledger is not reachable right now. The
          limits still hold: ≤ {PER_MEMBER_CAP} external calls per member per
          evaluation, ≤ {PER_CYCLE_CAP} per cycle; a member that would exceed is
          skipped whole.
        </p>
      </section>
    );
  }

  const totalCalls = usage.calls.reduce((sum, c) => sum + c.count, 0);
  const segments =
    usage.calls.length > 0
      ? usage.calls.map((c) => ({ label: `${c.provider} ${c.endpoint}`, value: c.count }))
      : [{ label: "No calls recorded yet", value: 1, tone: "muted" as const }];

  return (
    <section
      className={
        className ?? "rounded-2xl border border-border-subtle bg-muted/40 p-4 text-sm"
      }
    >
      <h2 className="font-display text-base text-foreground-emphasis">Budget</h2>
      <div className="mt-3">
        <TrackerStrip segments={segments} />
      </div>
      <dl className="mt-3 space-y-1">
        <div className="flex justify-between gap-4">
          <dt className="text-foreground-muted">Calls recorded (by endpoint)</dt>
          <dd className="tabular-nums text-foreground">{totalCalls}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-foreground-muted">Monthly calls remaining</dt>
          <dd className="tabular-nums text-foreground">
            {usage.remaining === null ? "First poll pending" : usage.remaining.toLocaleString("en-US")}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-foreground-muted">Projected per cycle</dt>
          <dd className="tabular-nums text-foreground">{usage.projection.perCycle.toLocaleString("en-US")}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-foreground-muted">14-day projection (with contingency)</dt>
          <dd className="tabular-nums text-foreground">
            {usage.projection.withContingency.toLocaleString("en-US")}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-foreground-muted">Cycle cap</dt>
          <dd className="tabular-nums text-foreground-subtle">
            ≤ {PER_CYCLE_CAP} per cycle · ≤ {PER_MEMBER_CAP} per member
          </dd>
        </div>
      </dl>
    </section>
  );
}
