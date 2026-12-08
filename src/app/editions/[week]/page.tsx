import type { Metadata } from "next";
import Link from "next/link";

import { EditionResponseSchema } from "@/lib/api/contracts";
import { apiFetch } from "@/lib/api/client";
import { EmptyScreen } from "@/components/states/empty-screen";
import { EditionBody } from "@/components/edition/edition-body";

// The canonical weekly edition (SPEC-UIUX §4, SPEC-FE §2, plan Task 33):
// the week's note at prose measure — claim or honest no-claim — with the
// editorial checklist, methodology, and attribution. Fail closed to the
// designed unavailable state: an unreachable or malformed edition never
// renders half-structured (SPEC-BE §9.2 posture), and a claim-kind draft
// that lost its claim is the same unavailable state, never a partial
// edition.

export async function generateMetadata({
  params,
}: {
  params: Promise<{ week: string }>;
}): Promise<Metadata> {
  const { week } = await params;
  // SPEC-FE §2 (plan Task 42): the page carries the canonical social-sharing
  // URL of the one publication — same value the publish pipeline pins as
  // the edition's canonicalUrl.
  return {
    title: `Edition ${week} · ClaimFlow`,
    alternates: { canonical: `/editions/${week}` },
    openGraph: { url: `/editions/${week}` },
  };
}

export default async function EditionPage({
  params,
}: {
  params: Promise<{ week: string }>;
}) {
  const { week } = await params;
  const edition = await apiFetch(
    `/api/editions/${encodeURIComponent(week)}`,
    EditionResponseSchema,
  ).catch(() => null);
  // The stored draft's own schema guard validates the cycle JSON; a claim
  // edition that lost its claim candidate is malformed the same way.
  const usable =
    edition !== null &&
    !(edition.kind === "claim" && edition.draft.claim == null);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      {usable && edition !== null ? (
        <EditionBody edition={edition} />
      ) : (
        <>
          <h1 className="font-display text-2xl text-foreground-emphasis">
            Edition {week}
          </h1>
          <div className="mt-6">
            <EmptyScreen
              title="Edition unavailable"
              body={`No edition could be served for the week of ${week}. ClaimFlow fails closed: rather than render a partial edition, this page stays down until the edition responds — an all-K no-claim week still renders, with every member's rejection reason.`}
              cta={
                <Link
                  href="/"
                  className="rounded-lg border border-border-subtle px-3 py-1.5 text-sm text-foreground transition-colors hover:border-border-emphasis hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Back to the watchlist
                </Link>
              }
            />
          </div>
        </>
      )}

      <footer className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border-subtle pt-4">
        <Link
          href="/methodology"
          className="text-xs text-foreground-subtle underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Methodology
        </Link>
      </footer>
    </main>
  );
}
