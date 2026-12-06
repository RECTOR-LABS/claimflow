import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { EditionResponseSchema } from "@/lib/api/contracts";
import { apiFetch } from "@/lib/api/client";
import { requireEditor } from "@/lib/session";
import { EmptyScreen } from "@/components/states/empty-screen";
import { EditionApprove, ProseForm } from "@/components/editor/prose-form";
import { renderNoClaimEdition } from "@/lib/prose/no-claim";
import { renderWeeklyNote } from "@/lib/prose/templates";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel } from "@/components/ui/field";

// The editor's edition screen (SPEC-FE §6, §2 IA, plan Task 33): prose-only
// approval for the weekly edition. Computed fields render disabled —
// immutable twice over, rejected server-side and disabled here — the prose
// field is the only editable surface, seeded with the tool-generated note
// while nothing is stored, and the approval stamps the publication. The
// session gate redirects server-side (Task 35 owns the middleware).

export async function generateMetadata({
  params,
}: {
  params: Promise<{ week: string }>;
}): Promise<Metadata> {
  const { week } = await params;
  return { title: `Edit edition ${week} · ClaimFlow` };
}

/** A computed field: disabled at the control, server-owned everywhere. */
function ComputedField({
  id,
  label,
  value,
}: {
  id: string;
  label: string;
  value: string;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} value={value} readOnly disabled />
    </Field>
  );
}

export default async function EditorEditionPage({
  params,
}: {
  params: Promise<{ week: string }>;
}) {
  const { week } = await params;
  const session = await requireEditor();
  if (session === null) {
    redirect("/editor/login");
  }

  const edition = await apiFetch(
    `/api/editions/${encodeURIComponent(week)}`,
    EditionResponseSchema,
  ).catch(() => null);

  // The stored draft's own schema guard validates the cycle JSON; a claim
  // edition that lost its claim candidate is malformed the same way. Both
  // editor and public surfaces treat that payload identically: the
  // designed unavailable state, never half an edition.
  if (edition === null || (edition.kind === "claim" && edition.draft.claim == null)) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="font-display text-2xl text-foreground-emphasis">
          Edition {week}
        </h1>
        <div className="mt-6">
          <EmptyScreen
            title="Edition unavailable"
            body={`No edition could be served for the week of ${week}. Nothing is editable on a draft that cannot be read; fail closed, then retry.`}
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
      </main>
    );
  }

  const draft = edition.draft;
  const claim = draft.claim;
  // While nothing is stored the editor sees the tool-generated note — the
  // Monday job produced it, and the demo shows the tool generating it.
  const initialProse =
    edition.bodyMarkdown.length > 0
      ? edition.bodyMarkdown
      : edition.kind === "claim" && claim !== null && claim !== undefined
        ? renderWeeklyNote({
            weekStart: edition.weekStart,
            kind: draft.kind,
            claim,
          })
        : renderNoClaimEdition({
            cycleId: draft.cycleId,
            weekStart: edition.weekStart,
            kind: draft.kind,
            claim: claim ?? undefined,
            rejections: draft.rejections,
          });

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <header>
        <p className="text-sm text-foreground-subtle">Editor</p>
        <h1 className="font-display text-2xl text-foreground-emphasis">
          Edition {edition.weekStart}
        </h1>
        <p className="mt-1 max-w-prose text-sm text-foreground-subtle">
          The editor approves, never authors numbers (PRD §11): the prose
          field is editable, every computed field stays read-only, and the
          approval is audited.
        </p>
      </header>

      <section aria-label="Computed fields" className="mt-8">
        <h2 className="font-display text-base text-foreground-emphasis">
          Computed fields: read-only
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <ComputedField id="cf-week-start" label="Week start" value={edition.weekStart} />
          <ComputedField id="cf-week-end" label="Week end" value={edition.weekEnd} />
          <ComputedField id="cf-kind" label="Edition kind" value={edition.kind} />
          <ComputedField id="cf-cycle" label="Cycle" value={draft.cycleId} />
          {claim !== null && claim !== undefined ? (
            <>
              <ComputedField id="cf-claim-id" label="Claim" value={claim.claimId} />
              <ComputedField id="cf-as-of" label="As of" value={claim.asOf} />
              <ComputedField id="cf-cohort-hash" label="Cohort hash" value={claim.cohortHash} />
              <ComputedField
                id="cf-robust-score"
                label="Robust score, not a probability"
                value={String(claim.robustScore)}
              />
              <ComputedField
                id="cf-evidence-grade"
                label="Evidence grade"
                value={claim.evidenceGrade}
              />
            </>
          ) : null}
        </div>
      </section>

      <section aria-label="Prose and approval" className="mt-8">
        <h2 className="font-display text-base text-foreground-emphasis">
          Prose: the only editable surface
        </h2>
        <ProseForm week={edition.weekStart} initialProse={initialProse} className="mt-3" />
        <EditionApprove
          week={edition.weekStart}
          publishedAt={edition.publishedAt}
          canonicalUrl={edition.canonicalUrl}
          className="mt-8"
        />
      </section>

      <footer className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border-subtle pt-4">
        <Link
          href={`/editions/${edition.weekStart}`}
          className="text-xs text-foreground-subtle underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          View the public edition
        </Link>
      </footer>
    </main>
  );
}
