import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { WatchlistResponseSchema } from "@/lib/api/contracts";
import { apiFetch } from "@/lib/api/client";
import { formatUsd } from "@/lib/format";
import { requireEditor } from "@/lib/session";
import { dossierRecord, ratifiedDossiers } from "@/lib/editor/dossier-record";
import { DossierReview } from "@/components/editor/dossier-review";
import { EditorNav } from "@/components/editor/editor-nav";
import { EmptyScreen } from "@/components/states/empty-screen";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// The watchlist ratification console (SPEC-FE §6, plan Task 34): the §3.4
// dossier of record rendered as the citation RECTOR ratified at Day-1, the
// ratify control that re-records the set in-app, and the watchlist rows the
// record produced. The session gate redirects server-side (Task 35 owns the
// middleware); no upstream call happens on this page — upstream data belongs
// to the cron pipeline.

export const metadata: Metadata = { title: "Watchlist ratification · ClaimFlow" };

export default async function EditorWatchlistPage() {
  const session = await requireEditor();
  if (session === null) {
    redirect("/editor/login");
  }

  const record = dossierRecord();
  const dossiers = ratifiedDossiers();
  const rows = await apiFetch("/api/watchlist", WatchlistResponseSchema)
    .then((response) => response.rows)
    .catch(() => null);

  if (record === null || dossiers.length === 0) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <p className="text-sm text-foreground-subtle">Editor</p>
        <h1 className="font-display text-2xl text-foreground-emphasis">
          Watchlist ratification
        </h1>
        <div className="mt-6">
          <EmptyScreen
            title="Dossier of record unavailable"
            body="The committed Day-1 dossier does not parse against its contract, so there is no ranking to ratify. Fail closed: nothing is recorded from a citation that cannot be read."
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
        <EditorNav current="/editor/watchlist" />
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <header>
        <p className="text-sm text-foreground-subtle">Editor</p>
        <h1 className="font-display text-2xl text-foreground-emphasis">
          Watchlist ratification
        </h1>
        <p className="mt-2 max-w-prose text-sm text-foreground-subtle">
          Dossier of record: ratified {record.ratifiedAt} by {record.ratifier};
          dossier hash{" "}
          <span className="font-mono text-xs">
            {record.dossierHash.slice(0, 12)}…
          </span>
          ; judge-path member {record.judgePathRwa}.
        </p>
      </header>

      <DossierReview dossiers={dossiers} className="mt-8" />

      <section aria-label="Recorded watchlist rows" className="mt-10">
        <h2 className="font-display text-base text-foreground-emphasis">
          Recorded rows
        </h2>
        <div data-testid="recorded-rows" className="mt-3">
          {rows === null ? (
            <p className="text-sm text-foreground-subtle">
              The watchlist API could not be served just now: the recorded
              rows are unread, not missing. Retry shortly.
            </p>
          ) : rows.length === 0 ? (
            <EmptyScreen
              title="Nothing is recorded yet"
              body="Ratifying the dossier above writes the three members to the watchlist as monitoring rows: the state the pipeline's scheduler and the public watchlist read."
            />
          ) : (
            <Table>
              <caption className="sr-only">Recorded watchlist rows</caption>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Slot</TableHead>
                  <TableHead scope="col">RWA</TableHead>
                  <TableHead scope="col">State</TableHead>
                  <TableHead scope="col" className="text-right">
                    Candidate |z|
                  </TableHead>
                  <TableHead scope="col">Blocked reason</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.rwaId}>
                    <TableCell className="tabular-nums">{row.slot}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {row.rwaId}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {row.status}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {row.candidateZ !== undefined
                        ? row.candidateZ.toFixed(1)
                        : "none"}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {row.blockedReason ?? "none"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </section>

      <p className="mt-6 max-w-prose text-sm text-foreground-subtle">
        The three members&apos; aggregate qualified volumes of record:{" "}
        {dossiers
          .map((dossier) => `${dossier.rwaId} ${formatUsd(dossier.aggregateQualifiedVolumeUsd)}`)
          .join(" · ")}
        .
      </p>

      <EditorNav current="/editor/watchlist" />
    </main>
  );
}
