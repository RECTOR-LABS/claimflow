import Link from "next/link";
import { cn } from "@/lib/utils";

// The RWA selector (SPEC-FE §1, workspace island's static core): the
// canonical members from GET /api/rwas as links into each workspace, with
// the current member marked `aria-current` — never color-only selection.

export function RwaSelector({
  rwas,
  selectedId,
  className,
}: {
  rwas: ReadonlyArray<{
    id: string;
    symbol: string;
    name: string;
    assetType: string;
  }>;
  selectedId?: string;
  className?: string;
}) {
  return (
    <nav aria-label="RWA selector" className={className}>
      <ul className="flex flex-wrap gap-2">
        {rwas.map((rwa) => (
          <li key={rwa.id}>
            <Link
              href={`/rwa/${rwa.id}`}
              aria-current={rwa.id === selectedId ? "page" : undefined}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-sm transition-colors hover:bg-glass-bg-raised hover:ring-4 hover:ring-border-subtle focus-visible:border-border-emphasis focus-visible:glow-accent",
                rwa.id === selectedId
                  ? "border-border-emphasis bg-glass-bg-raised font-medium text-foreground-emphasis"
                  : "border-glass-border text-foreground",
              )}
            >
              <span className="font-display">{rwa.name}</span>{" "}
              <span className="text-foreground-subtle">{rwa.symbol}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
