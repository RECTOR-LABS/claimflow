import type { z } from "zod";
import type { CohortResponseSchema } from "@/lib/api/contracts";
import { formatUsd } from "@/lib/format";

// The floor warnings block (SPEC-FE §5): every data-quality floor with its
// threshold and observed value inline — limits visible, never hidden. A
// floor with no recorded observation says so rather than rendering a bare
// dash.

type Floor = z.infer<typeof CohortResponseSchema>["floors"][number];

function thresholdDisplay(floor: Floor): string {
  const symbol = floor.key.startsWith("min") ? "≥" : "≤";
  if (floor.key === "minVolumeUsd") {
    return `${symbol} $${floor.threshold.toLocaleString("en-US")}`;
  }
  return `${symbol} ${floor.threshold}`;
}

function observedDisplay(floor: Floor, observed: number): string {
  if (floor.key.startsWith("minVolume")) return formatUsd(observed);
  if (floor.key.includes("Spread")) return `${observed.toFixed(2)}%`;
  if (floor.key.includes("Age")) return `${observed} min`;
  return String(observed);
}

export function FloorWarnings({
  floors,
  observed = {},
  className,
}: {
  floors: ReadonlyArray<Floor>;
  /** Observed values by floor key, when an evaluation recorded them. */
  observed?: Record<string, number>;
  className?: string;
}) {
  return (
    <section
      className={
        className ?? "rounded-2xl border border-border-subtle bg-muted/40 p-4"
      }
    >
      <h2 className="font-display text-base text-foreground-emphasis">
        Venue floors: limits and observations
      </h2>
      <ul className="mt-2 space-y-1 text-sm">
        {floors.map((floor) => {
          const value = observed[floor.key];
          return (
            <li key={floor.key} className="flex flex-wrap justify-between gap-x-4">
              <span className="text-foreground-subtle">{floor.label}</span>
              <span className="tabular-nums text-foreground">
                {thresholdDisplay(floor)}
              </span>
              <span className="tabular-nums text-foreground-subtle">
                {value !== undefined
                  ? `Observed ${observedDisplay(floor, value)}`
                  : "No observation recorded this cycle"}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
