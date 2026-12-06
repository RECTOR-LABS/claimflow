import Link from "next/link";

import type { EditionPayload } from "@/lib/api/contracts";
import { CoinGeckoAttribution } from "@/components/attribution/coingecko-attribution";
import { StateOfEvidence } from "@/components/edition/state-of-evidence";
import { renderNoClaimEdition } from "@/lib/prose/no-claim";
import { renderEditionHtml } from "@/lib/prose/html";
import { editionTitle, renderWeeklyNote } from "@/lib/prose/templates";
import { cn } from "@/lib/utils";

// The edition body (SPEC-FE §2, plan Task 33): the weekly note — stored
// editor prose, or the prose module's tool-generated note while the stored
// body is empty — rendered as typography-prose. Markdown parses and
// sanitizes server-side (SPEC-BE §14); the claim week's `#` heading inside
// the note is the page's single h1, the no-claim week supplies its own.
// No-claim weeks also render the "state of the evidence" BarList, and every
// edition closes with the editorial checklist: review stamps, evidence
// link, attribution — the gates a published edition cleared, honestly
// labeled when they are still pending.

/**
 * The typography-prose treatment over the sanitized note HTML: the pinned
 * skeleton's headings, paragraphs, links, and code spans mapped onto the
 * register tokens (serif display headings over Inter body, citation-cadence
 * underlined links, prose measure).
 */
const PROSE_CLASSES =
  "max-w-prose [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 " +
  "[&_a:hover]:text-foreground-emphasis [&_a:focus-visible]:outline-2 " +
  "[&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-primary " +
  "[&_code]:rounded-sm [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 " +
  "[&_code]:font-mono [&_code]:text-xs [&_h1]:mt-0 [&_h1]:font-display " +
  "[&_h1]:text-2xl [&_h1]:leading-snug [&_h1]:text-foreground-emphasis " +
  "[&_h2]:mb-2 [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-lg " +
  "[&_h2]:text-foreground-emphasis [&_li]:mt-1 [&_li]:text-foreground " +
  "[&_p]:mt-4 [&_p]:leading-relaxed [&_p]:text-foreground " +
  "[&_strong]:font-semibold [&_strong]:text-foreground-emphasis " +
  "[&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-5";

function EditionChecklist({ edition }: { edition: EditionPayload }) {
  const claim = edition.draft.claim;
  return (
    <aside
      data-testid="editor-checklist"
      aria-label="Editorial checklist"
      className="mt-8 max-w-prose rounded-2xl border border-border-subtle bg-muted/40 p-5 text-sm"
    >
      <h2 className="font-display text-base text-foreground-emphasis">
        Editorial checklist
      </h2>
      <dl className="mt-3 space-y-2">
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
          <dt className="text-foreground-muted">Editorial review</dt>
          <dd className="text-right text-foreground">
            {edition.reviewedBy !== null
              ? `Reviewed by ${edition.reviewedBy}`
              : "Pending editorial review"}
            {edition.reviewedAt !== null ? (
              <span className="block tabular-nums text-xs text-foreground-subtle">
                <time dateTime={edition.reviewedAt}>{edition.reviewedAt}</time>
              </span>
            ) : null}
          </dd>
        </div>
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
          <dt className="text-foreground-muted">Publication</dt>
          <dd className="text-right text-foreground">
            {edition.publishedAt !== null
              ? "Published"
              : "Draft: not yet published"}
            {edition.publishedAt !== null ? (
              <span className="block tabular-nums text-xs text-foreground-subtle">
                <time dateTime={edition.publishedAt}>{edition.publishedAt}</time>
              </span>
            ) : null}
          </dd>
        </div>
        {edition.canonicalUrl !== null ? (
          <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
            <dt className="text-foreground-muted">Canonical URL</dt>
            <dd className="text-right">
              <a
                href={edition.canonicalUrl}
                className="text-foreground underline underline-offset-4 transition-colors hover:text-foreground-emphasis focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {edition.canonicalUrl}
              </a>
            </dd>
          </div>
        ) : null}
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
          <dt className="text-foreground-muted">Evidence</dt>
          <dd className="text-right">
            {claim !== null && claim !== undefined ? (
              <Link
                href={`/evidence/${claim.claimId}`}
                className="rounded-lg border border-border-subtle px-3 py-1.5 text-foreground transition-colors hover:border-border-emphasis hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Evidence bundle
              </Link>
            ) : (
              <span className="text-foreground">
                No claim this week; nothing to inspect
              </span>
            )}
          </dd>
        </div>
      </dl>
      <div className="mt-4 border-t border-border-subtle pt-3">
        <CoinGeckoAttribution />
      </div>
    </aside>
  );
}

export function EditionBody({
  edition,
  className,
}: {
  edition: EditionPayload;
  className?: string;
}) {
  const draft = edition.draft;
  const note =
    edition.bodyMarkdown.length > 0
      ? edition.bodyMarkdown
      : edition.kind === "claim"
        ? renderWeeklyNote({
            weekStart: edition.weekStart,
            kind: draft.kind,
            claim: draft.claim,
          })
        : renderNoClaimEdition({
            cycleId: draft.cycleId,
            weekStart: edition.weekStart,
            kind: draft.kind,
            claim: draft.claim,
            rejections: draft.rejections,
          });
  const html = renderEditionHtml(note);

  return (
    <article
      data-testid="edition-body"
      className={cn("min-w-0 break-words", className)}
    >
      {/* A claim week's note opens with its own `#` heading — the page's h1.
       * The no-claim note deliberately starts at the evidence-bar statement,
       * so this page supplies the h1 it omits. */}
      {edition.kind === "no-claim" ? (
        <h1 className="font-display text-2xl text-foreground-emphasis">
          {editionTitle(edition.weekStart)}
        </h1>
      ) : null}
      <div
        data-testid="edition-prose"
        className={PROSE_CLASSES}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {edition.kind === "no-claim" ? (
        <StateOfEvidence rejections={draft.rejections} className="mt-8" />
      ) : null}
      <EditionChecklist edition={edition} />
    </article>
  );
}
