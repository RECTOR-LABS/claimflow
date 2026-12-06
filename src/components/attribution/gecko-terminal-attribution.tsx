import { cn } from "@/lib/utils";

// GeckoTerminal attribution (SPEC-UIUX §9, SPEC-FE §7): official brand-kit
// symbol stored unmodified at public/brand/gecko-terminal-mark.svg, placed
// adjacent to on-chain datasets (pools/holders/trades panels).

export function GeckoTerminalAttribution({ className }: { className?: string }) {
  return (
    <a
      href="https://www.geckoterminal.com/"
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md text-xs text-foreground-subtle transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:text-foreground",
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- brand SVG served as-is, unmodified */}
      <img src="/brand/gecko-terminal-mark.svg" alt="GeckoTerminal" width={16} height={16} />
      <span>On-chain data powered by GeckoTerminal</span>
    </a>
  );
}
