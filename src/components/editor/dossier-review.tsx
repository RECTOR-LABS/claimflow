"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import type { CandidateDossier } from "@/lib/cohort/select";
import { formatUsd } from "@/lib/format";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { editorFetch } from "@/components/editor/client-api";

// The watchlist ratification surface (SPEC-FE §6, plan Task 34): the §3.4
// ranked dossier of record rendered as the citation it is — a serif-headed
// document listing issuers, venue floors, Solana deployments, and aggregate
// qualified volume — with a single ratify control that re-records the
// ratified K = 3 set in-app through `POST /api/editor/watchlist/ratify`.
// Every dossier value is computed; the editor approves the set, never
// authors a number.

type RatifyResponse = {
  rows: { rwaId: string; slot: number; status: string }[];
};

function SolanaMarker({ address }: { address: string | null }) {
  if (address === null) {
    return <span className="text-foreground-subtle">no Solana deployment</span>;
  }
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="text-xs text-foreground">Solana</span>
      <span
        title={address}
        className="font-mono text-xs text-foreground-subtle"
      >
        {address.slice(0, 8)}…
      </span>
    </span>
  );
}

function DossierArticle({ dossier, rank }: { dossier: CandidateDossier; rank: number }) {
  return (
    <article data-testid={`dossier-${dossier.rwaId}`} className="mt-8">
      <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span
          data-testid="dossier-rank"
          className="text-xs text-foreground-subtle"
        >
          Rank {rank}
        </span>
        <h3 className="font-display text-lg text-foreground-emphasis">
          {dossier.name}{" "}
          <span className="font-mono text-sm text-foreground-subtle">
            {dossier.symbol} · {dossier.rwaId}
          </span>
        </h3>
      </header>
      {dossier.eligible ? null : (
        <p className="mt-2 max-w-prose text-sm text-foreground">
          Ineligible: <span className="font-mono text-xs">{dossier.reason}</span>
        </p>
      )}
      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-foreground-muted">Aggregate qualified volume</dt>
          <dd className="mt-0.5 tabular-nums text-foreground-emphasis">
            {formatUsd(dossier.aggregateQualifiedVolumeUsd)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-foreground-muted">Issuers</dt>
          <dd className="mt-0.5 tabular-nums text-foreground-emphasis">
            {dossier.issuerCount}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-foreground-muted">Solana-deployed</dt>
          <dd className="mt-0.5 tabular-nums text-foreground-emphasis">
            {dossier.solanaIssuerCount}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-foreground-muted">Target issuer</dt>
          <dd
            data-testid="dossier-target"
            className="mt-0.5 font-mono text-xs text-foreground-emphasis"
          >
            {dossier.targetIssuerId ?? "none"}
          </dd>
        </div>
      </dl>
      <Table className="mt-4">
        <caption className="sr-only">
          Selection dossier issuers: {dossier.name}
        </caption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Issuer</TableHead>
            <TableHead scope="col">Token</TableHead>
            <TableHead scope="col" className="text-right">
              Qualified volume (24 h)
            </TableHead>
            <TableHead scope="col">Venue floors</TableHead>
            <TableHead scope="col">Solana</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {dossier.issuers.map((issuer) => (
            <TableRow key={issuer.issuerId}>
              <TableCell>
                <span className="text-foreground">{issuer.name}</span>{" "}
                <span className="font-mono text-xs text-foreground-subtle">
                  {issuer.issuerId}
                </span>
              </TableCell>
              <TableCell className="font-mono text-xs">{issuer.coinId}</TableCell>
              <TableCell className="text-right tabular-nums">
                {formatUsd(issuer.qualifiedVolumeUsd)}
              </TableCell>
              <TableCell className="text-sm">
                {issuer.floorsPassed ? "pass" : "below floor"}
              </TableCell>
              <TableCell>
                <SolanaMarker address={issuer.solanaAddress} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </article>
  );
}

export function DossierReview({
  dossiers,
  className,
}: {
  /** The ratified members' dossiers of record, already in §3.4 rank order. */
  dossiers: CandidateDossier[];
  className?: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);

  const ratify = () => {
    setStatus(null);
    const rwaIds = dossiers.map((dossier) => dossier.rwaId);
    const recording = editorFetch<RatifyResponse>(
      "/api/editor/watchlist/ratify",
      { method: "POST", body: JSON.stringify({ rwaIds }) },
    );
    toast.promise(recording, {
      loading: "Recording ratification…",
      success: "Watchlist recorded.",
      error: (error: Error) => error.message,
    });
    recording
      .then(({ rows }) => {
        setStatus(
          `Recorded: slots 1–3 now monitor ${rows.map((row) => row.rwaId).join(", ")}.`,
        );
        router.refresh();
      })
      .catch((error: Error) => setStatus(error.message));
  };

  return (
    <section
      data-testid="dossier-review"
      aria-label="Watchlist dossier"
      className={className}
    >
      <p className="max-w-prose text-sm text-foreground-subtle">
        The dossier below is the §3.4 ranking of record: issuers grouped per
        candidate, one token per issuer, venue floors and Solana deployments
        marked per issuer. Ratifying writes the three members to the watchlist
        as monitoring rows; every value shown is computed and read-only.
      </p>
      {dossiers.map((dossier, index) => (
        <DossierArticle key={dossier.rwaId} dossier={dossier} rank={index + 1} />
      ))}
      <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-border-subtle pt-4">
        <Button
          type="button"
          data-testid="ratify-watchlist"
          onClick={ratify}
          disabled={dossiers.length !== 3}
        >
          Ratify watchlist
        </Button>
        <p
          aria-live="polite"
          data-testid="ratify-status"
          className="text-sm text-foreground-subtle"
        >
          {status}
        </p>
      </div>
    </section>
  );
}
