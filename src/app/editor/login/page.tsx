import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { requireEditor } from "@/lib/session";
import { LoginForm } from "@/components/editor/login-form";

// The editor sign-in screen (SPEC-FE §6, plan Task 34): the single-editor
// password form. An unauthenticated editor lands here from every editor
// page's server-side gate (Task 35 owns the middleware); an already
// authenticated editor goes straight to the console.

export const metadata: Metadata = { title: "Editor sign-in · ClaimFlow" };

export default async function EditorLoginPage() {
  const session = await requireEditor();
  if (session !== null) {
    redirect("/editor/watchlist");
  }

  return (
    <main className="mx-auto w-full max-w-md px-4 py-16 sm:px-6">
      <header>
        <p className="text-sm text-foreground-subtle">Editor</p>
        <h1 className="font-display text-2xl text-foreground-emphasis">
          Editor sign-in
        </h1>
        <p className="mt-2 max-w-prose text-sm text-foreground-subtle">
          ClaimFlow&apos;s console is one editor&apos;s desk: the watchlist
          ratification, cohort freezes, terms reviews, and the weekly
          edition approval all live behind this password.
        </p>
      </header>
      <LoginForm className="mt-8" />
      <footer className="mt-10 border-t border-border-subtle pt-4">
        <Link
          href="/"
          className="text-xs text-foreground-subtle underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Back to the watchlist
        </Link>
      </footer>
    </main>
  );
}
