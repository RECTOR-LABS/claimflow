import { formatAge, formatPct } from "@/lib/format";
import type { ClaimVerification } from "@/lib/api/contracts";
import { cn } from "@/lib/utils";

// The verification row (SPEC-FE §4 item 4): the independent-check evidence —
// quote difference vs tolerance, the recorded RPC slots, the decimals
// agreement, and the venue-data freshness at completion. This row and the
// evidence grade carry the card's only status pairs (SPEC-UIUX §11.1); every
// state is named in text, never color-only.

const DECIMALS_TONE = {
  agree: "bg-success-subtle text-success-emphasis",
  disagree: "bg-warning-subtle text-warning-emphasis",
} as const;

function Cell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-foreground-muted">{label}</dt>
      <dd className="mt-0.5 text-sm tabular-nums text-foreground">{children}</dd>
    </div>
  );
}

export function VerificationRow({
  verification,
  completedAt,
  className,
}: {
  verification: ClaimVerification | undefined;
  completedAt: string;
  className?: string;
}) {
  return (
    <section
      data-testid="verification-row"
      aria-label="Independent verification"
      className={cn("border-t border-border-subtle pt-4", className)}
    >
      {verification === undefined ? (
        <p className="text-sm text-foreground-subtle">
          Independent verification unavailable: the pinned evidence bundle for
          this claim carries no recorded quote or mint check.
        </p>
      ) : (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
          <Cell label="Quote difference">
            {formatPct(verification.quoteDifference)} vs tolerance{" "}
            {formatPct(verification.quoteTolerance)}
          </Cell>
          <Cell label="RPC slots">{verification.rpcSlots.join(" · ")}</Cell>
          <Cell label="Decimals">
            <span
              className={cn(
                "inline-flex rounded-md px-2 py-0.5 text-xs font-medium",
                DECIMALS_TONE[verification.decimalsAgree ? "agree" : "disagree"],
              )}
            >
              {verification.decimalsAgree ? "agree" : "disagree"}
            </span>
          </Cell>
          <Cell label="Venue freshness">
            {formatAge(verification.venueDataAsOf, completedAt)}
          </Cell>
        </dl>
      )}
    </section>
  );
}
