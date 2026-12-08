"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SearchIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";

// The ⌘K command palette (SPEC-FE §2, dub vocabulary, plan Task 33): one
// dialog over the flat route map — watchlist, workspace, methodology, and
// the editor workflow — with Kbd chips per entry. ⌘K/Ctrl+K toggles it
// anywhere; Alt+<chip key> inside the dialog jumps without touching the
// filter. Wired into the root layout, so navigation is one keystroke on
// every screen.

type PaletteRoute = {
  group: "Public" | "Editor";
  label: string;
  href: string;
  /** The Alt+<key> jump chip shown on the item. */
  chip: string;
};

const ROUTES: PaletteRoute[] = [
  { group: "Public", label: "Watchlist: state of the evidence", href: "/", chip: "W" },
  { group: "Public", label: "Workspace: Gold", href: "/rwa/gold", chip: "G" },
  { group: "Public", label: "Methodology", href: "/methodology", chip: "M" },
  { group: "Editor", label: "Editor: sign in", href: "/editor/login", chip: "L" },
  { group: "Editor", label: "Editor: watchlist ratification", href: "/editor/watchlist", chip: "R" },
  { group: "Editor", label: "Editor: cohort ratification", href: "/editor/cohort", chip: "C" },
  { group: "Editor", label: "Editor: terms review", href: "/editor/issuers", chip: "T" },
  { group: "Editor", label: "Editor: claims review", href: "/editor/claims", chip: "P" },
  { group: "Editor", label: "Editor: edition approval", href: "/editor/editions", chip: "E" },
];

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="rounded-sm border border-border-subtle bg-muted px-1 py-0.5 font-mono text-xs text-foreground-subtle">
      {children}
    </kbd>
  );
}

export function CommandPalette({
  editorConfigured,
}: {
  /**
   * Public posture flag from the server (`@/lib/env`): when the editor env
   * is absent, the Editor group degrades away instead of linking to a
   * sign-in that can never succeed. No secret value crosses this boundary.
   */
  editorConfigured: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const routes = editorConfigured
    ? ROUTES
    : ROUTES.filter((route) => route.group === "Public");

  const navigate = useCallback(
    (href: string) => {
      setOpen(false);
      router.push(href);
    },
    [router],
  );

  useEffect(() => {
    const onKeydown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((previous) => !previous);
      }
    };
    document.addEventListener("keydown", onKeydown);
    return () => document.removeEventListener("keydown", onKeydown);
  }, []);

  // Alt+<chip> inside the open dialog jumps without typing into the filter:
  // the keydown is intercepted before the input can insert the character.
  useEffect(() => {
    if (!open) return;
    const onJump = (event: KeyboardEvent) => {
      if (!event.altKey || event.metaKey || event.ctrlKey) return;
      const route = routes.find(
        (candidate) => candidate.chip.toLowerCase() === event.key.toLowerCase(),
      );
      if (route === undefined) return;
      event.preventDefault();
      navigate(route.href);
    };
    document.addEventListener("keydown", onJump);
    return () => document.removeEventListener("keydown", onJump);
  }, [open, navigate, routes]);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        data-testid="command-palette-trigger"
        aria-keyshortcuts="Meta+K"
        onClick={() => setOpen(true)}
        className="fixed bottom-4 left-4 z-40 rounded-lg bg-background shadow-md"
      >
        <SearchIcon aria-hidden="true" data-icon="inline-start" />
        Search
        <Kbd>⌘K</Kbd>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
      >
        <Command shouldFilter={true}>
          <CommandInput placeholder="Search pages…" />
          <CommandList>
            <CommandEmpty>No page matches.</CommandEmpty>
            {[...new Set(routes.map((route) => route.group))].map((group) => (
              <CommandGroup key={group} heading={group}>
                {routes.filter((route) => route.group === group).map(
                  (route) => (
                    <CommandItem
                      key={route.href}
                      value={route.label}
                      onSelect={() => navigate(route.href)}
                    >
                      {route.label}
                      <CommandShortcut>
                        <Kbd>{`⌥${route.chip}`}</Kbd>
                      </CommandShortcut>
                    </CommandItem>
                  ),
                )}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
