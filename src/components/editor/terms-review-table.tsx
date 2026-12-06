"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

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

// The terms review table (SPEC-FE §6, plan Task 34): per issuer — the
// terms of reference link, the review state, the reviewer, and the review
// timestamp, each stamped server-side by `POST /api/editor/issuer/terms-review`
// with the named editorial reviewer (G7). An identity/terms review that
// cannot be established excludes the issuer before the cohort freeze
// (§7.1 step 4), so the state column is the pipeline's pre-freeze filter,
// rendered as text — never color-only.

/** The row the page composes: dossier identity joined with the stored
 * issuer record's review state (all null while no record exists). */
export type TermsReviewIssuer = {
  issuerId: string;
  name: string;
  termsUrl: string | null;
  termsReviewedAt: string | null;
  termsReviewStatus: string | null;
  reviewer: string | null;
};

/** The stored issuer row the route returns (src/lib/db/schema.ts issuers). */
type IssuerResponse = {
  id: string;
  name: string;
  termsUrl: string;
  termsReviewedAt: string | null;
  termsReviewStatus: string;
  reviewer: string;
};

function TermsState({ row }: { row: TermsReviewIssuer }) {
  const label =
    row.termsReviewStatus === "approved"
      ? "approved"
      : row.termsReviewStatus === "rejected"
        ? "rejected"
        : "not reviewed";
  return (
    <span
      data-testid={`terms-state-${row.issuerId}`}
      className="font-mono text-xs text-foreground"
    >
      {label}
    </span>
  );
}

export function TermsReviewTable({
  issuers,
  className,
}: {
  issuers: TermsReviewIssuer[];
  className?: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);
  // Server props are the source of truth. A just-recorded review is shown
  // from the route response until the next `router.refresh()` delivers
  // fresh server rows — the overlay retires the moment new props arrive,
  // so reviews recorded elsewhere are adopted instead of staying stale
  // until a full reload (T34 review Minor 3).
  const [stamps, setStamps] = useState<Map<string, IssuerResponse>>(new Map());
  const [stampedFor, setStampedFor] = useState(issuers);
  if (stampedFor !== issuers) {
    setStampedFor(issuers);
    setStamps(new Map());
  }
  const rows = issuers.map((row) => {
    const stamp = stamps.get(row.issuerId);
    return stamp === undefined
      ? row
      : {
          ...row,
          name: stamp.name,
          termsUrl: stamp.termsUrl,
          termsReviewedAt: stamp.termsReviewedAt,
          termsReviewStatus: stamp.termsReviewStatus,
          reviewer: stamp.reviewer,
        };
  });

  const review = (issuerId: string, decision: "approved" | "rejected") => {
    setStatus(null);
    const recording = editorFetch<{ issuer: IssuerResponse }>(
      "/api/editor/issuer/terms-review",
      { method: "POST", body: JSON.stringify({ issuerId, status: decision }) },
    );
    toast.promise(recording, {
      loading: "Recording terms review…",
      success: "Terms review recorded.",
      error: (error: Error) => error.message,
    });
    recording
      .then(({ issuer }) => {
        setStamps((previous) => {
          const next = new Map(previous);
          next.set(issuer.id, issuer);
          return next;
        });
        setStatus(
          `${issuer.name}: terms ${issuer.termsReviewStatus}, reviewer ${issuer.reviewer} at ${issuer.termsReviewedAt}.`,
        );
        router.refresh();
      })
      .catch((error: Error) => setStatus(error.message));
  };

  return (
    <section aria-label="Issuer terms review" className={className}>
      <Table>
        <caption className="sr-only">Issuer terms review</caption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Issuer</TableHead>
            <TableHead scope="col">Terms of reference</TableHead>
            <TableHead scope="col">State</TableHead>
            <TableHead scope="col">Reviewer</TableHead>
            <TableHead scope="col">Reviewed</TableHead>
            <TableHead scope="col">Decision</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.issuerId}>
              <TableCell>
                <span className="text-foreground">{row.name}</span>{" "}
                <span className="font-mono text-xs text-foreground-subtle">
                  {row.issuerId}
                </span>
              </TableCell>
              <TableCell>
                {row.termsUrl !== null ? (
                  <a
                    href={row.termsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-foreground underline underline-offset-4 transition-colors hover:text-foreground-emphasis focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    Terms of reference
                  </a>
                ) : (
                  <span className="text-sm text-foreground-subtle">
                    no terms URL on record
                  </span>
                )}
              </TableCell>
              <TableCell>
                <TermsState row={row} />
              </TableCell>
              <TableCell className="text-sm">
                {row.reviewer ?? (
                  <span className="text-foreground-subtle">none yet</span>
                )}
              </TableCell>
              <TableCell className="text-xs tabular-nums">
                {row.termsReviewedAt !== null ? (
                  <span className="font-mono">{row.termsReviewedAt}</span>
                ) : (
                  <span className="text-foreground-subtle">none yet</span>
                )}
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    data-testid={`approve-${row.issuerId}`}
                    aria-label={`Approve terms for ${row.name}`}
                    onClick={() => review(row.issuerId, "approved")}
                  >
                    Approve
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    data-testid={`reject-${row.issuerId}`}
                    aria-label={`Reject terms for ${row.name}`}
                    onClick={() => review(row.issuerId, "rejected")}
                  >
                    Reject
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p
        aria-live="polite"
        data-testid="terms-status"
        className="mt-3 text-sm text-foreground-subtle"
      >
        {status}
      </p>
    </section>
  );
}
