import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { apiDeps } from "@/lib/api/runtime";
import { requireEditor } from "@/lib/session";
import { dossierRecord, ratifiedDossiers } from "@/lib/editor/dossier-record";
import { EditorNav } from "@/components/editor/editor-nav";
import {
  TermsReviewTable,
  type TermsReviewIssuer,
} from "@/components/editor/terms-review-table";
import { EmptyScreen } from "@/components/states/empty-screen";

// The terms review console (SPEC-FE §6, plan Task 34): the dossier of
// record's issuers joined with their stored review state, one decision per
// row through `POST /api/editor/issuer/terms-review`. The route stamps the
// named editorial reviewer (G7) and the timestamp server-side; the row's
// state is the pipeline's pre-freeze filter (§7.1 step 4: a review that
// cannot be established excludes the issuer before the freeze). Issuer
// records are read through the repository boundary — there is no public
// issuer read API by design, and the page is editor-gated.

export const metadata: Metadata = { title: "Terms review · ClaimFlow" };

export default async function EditorIssuersPage() {
  const session = await requireEditor();
  if (session === null) {
    redirect("/editor/login");
  }

  const dossiers = ratifiedDossiers();
  if (dossierRecord() === null || dossiers.length === 0) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <p className="text-sm text-foreground-subtle">Editor</p>
        <h1 className="font-display text-2xl text-foreground-emphasis">
          Terms review
        </h1>
        <div className="mt-6">
          <EmptyScreen
            title="Dossier of record unavailable"
            body="The committed Day-1 dossier does not parse against its contract, so the reviewable issuers cannot be listed. Fail closed rather than review a partial roster."
            cta={
              <Link
                href="/editor/watchlist"
                className="rounded-lg border border-border-subtle px-3 py-1.5 text-sm text-foreground transition-colors hover:border-border-emphasis hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Back to the watchlist
              </Link>
            }
          />
        </div>
        <EditorNav current="/editor/issuers" />
      </main>
    );
  }

  // The union of the ratified members' dossier issuers, deduplicated by
  // issuer id (a member can share an issuer), joined with the stored
  // issuer rows where they exist.
  const dossierIssuer = new Map<string, string>();
  for (const dossier of dossiers) {
    for (const issuer of dossier.issuers) {
      dossierIssuer.set(issuer.issuerId, issuer.name);
    }
  }
  const repos = apiDeps().repos;
  const stored = await Promise.all(
    [...dossierIssuer.keys()].map((issuerId) => repos.issuers.byId(issuerId)),
  );
  const rows: TermsReviewIssuer[] = [...dossierIssuer.keys()]
    .map((issuerId, index) => {
      const record = stored[index];
      return {
        issuerId,
        name: record?.name ?? dossierIssuer.get(issuerId) ?? issuerId,
        termsUrl: record?.termsUrl ?? null,
        termsReviewedAt: record?.termsReviewedAt ?? null,
        termsReviewStatus: record?.termsReviewStatus ?? null,
        reviewer: record?.reviewer ?? null,
      };
    })
    .sort((a, b) => (a.issuerId < b.issuerId ? -1 : 1));

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      <header>
        <p className="text-sm text-foreground-subtle">Editor</p>
        <h1 className="font-display text-2xl text-foreground-emphasis">
          Terms review
        </h1>
        <p className="mt-2 max-w-prose text-sm text-foreground-subtle">
          Every issuer in the ratified members&apos; dossiers of record. An
          identity/terms review that cannot be established excludes the issuer
          before the cohort freeze; only approved issuers enter a pinned
          cohort. The reviewer and timestamp are stamped server-side and
          audited: this table reports them, it never authors them.
        </p>
      </header>

      <TermsReviewTable issuers={rows} className="mt-8" />

      <EditorNav current="/editor/issuers" />
    </main>
  );
}
