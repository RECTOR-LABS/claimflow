import { formatPct, formatRobustScore } from "@/lib/format";
import { EPSILON, MAD_SCALE } from "@/lib/formula/constants";
import type { ClaimPayload } from "@/lib/api/contracts";
import { cn } from "@/lib/utils";

// The formula block (SPEC-FE §1.3, SPEC-UIUX §11.6): the robust score shown
// as the inspectable computation it is — symbolic formula above, the claim's
// own computed values substituted below through the shared formatters, so
// every number string-matches the claim JSON. Monospace and tabular, never
// prose.
export function FormulaBlock({
  claim,
  className,
}: {
  claim: ClaimPayload;
  className?: string;
}) {
  const substituted =
    `(${formatPct(claim.currentDivergence)} − ${formatPct(claim.medianDivergence)}) / ` +
    `(${MAD_SCALE} × ${formatPct(claim.mad)} + ${formatPct(EPSILON)}) = ` +
    formatRobustScore(claim.robustScore);
  return (
    <section
      data-testid="formula-block"
      aria-label="Robust score formula"
      className={cn(
        "font-mono text-xs leading-relaxed tabular-nums text-foreground-subtle",
        className,
      )}
    >
      <p>z = (d − m) / ({MAD_SCALE} × s + ε)</p>
      <p>{substituted}</p>
    </section>
  );
}
