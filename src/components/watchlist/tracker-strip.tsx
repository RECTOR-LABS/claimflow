import { cn } from "@/lib/utils";

// Tremor-derived Tracker strip as micro-viz (SPEC-UIUX §11.1/§11.8): a
// single-row proportional strip used for budget composition, never as
// dashboard furniture.

export type TrackerSegment = {
  label: string;
  /** Relative share of the strip (e.g. a call count against a cap). */
  value: number;
  tone?: "default" | "muted";
};

export function TrackerStrip({
  segments,
  className,
}: {
  segments: TrackerSegment[];
  className?: string;
}) {
  return (
    <div
      role="img"
      aria-label={segments.map((s) => `${s.label}: ${s.value}`).join(", ")}
      className={cn("flex h-2 w-full gap-0.5 overflow-hidden rounded-md", className)}
    >
      {segments.map((s) => (
        <div
          key={s.label}
          title={`${s.label}: ${s.value}`}
          className={cn(
            "h-full rounded-sm",
            (s.tone ?? "default") === "default" ? "bg-primary" : "bg-emphasis",
          )}
          style={{ flexGrow: Math.max(s.value, 0) }}
        />
      ))}
    </div>
  );
}
