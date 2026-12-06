import { cn } from "@/lib/utils";

// Attribution primitives (SPEC-UIUX §9, SPEC-FE §7): official brand-kit
// assets stored unmodified under public/brand/, hyperlinked per the brand
// guides, placed adjacent to the data they credit. Never removed or obscured.

export function CoinGeckoAttribution({ className }: { className?: string }) {
  return (
    <a
      href="https://www.coingecko.com/en/api/"
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md text-xs text-foreground-subtle transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:text-foreground",
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- brand SVG served as-is, unmodified */}
      <img src="/brand/coingecko-mark.svg" alt="CoinGecko" width={16} height={16} />
      <span>Data powered by CoinGecko</span>
    </a>
  );
}

