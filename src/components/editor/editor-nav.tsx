import Link from "next/link";

// The editor console's shared footer nav (plan Task 34): the editor
// workflow as text links with the dub vocabulary's kbd chips — the same
// route chips the ⌘K command palette answers to. Claims review is reached
// per claim, so it is not listed here.

const EDITOR_ROUTES = [
  { href: "/editor/watchlist", label: "Watchlist ratification", chip: "R" },
  { href: "/editor/cohort", label: "Cohort ratification", chip: "C" },
  { href: "/editor/issuers", label: "Terms review", chip: "T" },
  { href: "/editor/editions", label: "Edition approval", chip: "E" },
];

export function EditorNav({ current }: { current?: string }) {
  return (
    <nav
      aria-label="Editor console"
      className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border-subtle pt-4"
    >
      {EDITOR_ROUTES.map((route) => (
        <Link
          key={route.href}
          href={route.href}
          aria-current={current === route.href ? "page" : undefined}
          className="inline-flex items-center gap-1.5 text-xs text-foreground-subtle underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {route.label}
          <kbd className="rounded-sm border border-border-subtle bg-muted px-1 py-0.5 font-mono text-xs text-foreground-subtle">
            {`⌥${route.chip}`}
          </kbd>
        </Link>
      ))}
    </nav>
  );
}
