import { cn } from "@/lib/utils";

// The counterargument block (SPEC-FE §4 item 5): the evidence against the
// candidate, always present, never optional — an empty evaluation record
// renders its own honest line rather than a missing block.
export function CounterargumentBlock({
  counterarguments,
  className,
}: {
  counterarguments: readonly string[];
  className?: string;
}) {
  return (
    <section
      data-testid="counterargument"
      aria-label="Counterarguments"
      className={cn("border-t border-border-subtle pt-4", className)}
    >
      <h2 className="min-w-0 break-words font-display text-sm text-foreground-emphasis">
        Counterargument
      </h2>
      {counterarguments.length > 0 ? (
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-foreground-subtle">
          {counterarguments.map((entry) => (
            <li key={entry}>{entry}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-foreground-subtle">
          Evaluation recorded no excluded venue or onchain counterargument for
          this cohort.
        </p>
      )}
    </section>
  );
}
