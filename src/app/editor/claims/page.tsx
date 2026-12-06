import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { claimsIndexRows } from "@/lib/editor/claims-index";
import { requireEditor } from "@/lib/session";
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

// The claims-review index (T34 review Minor 1 carry, plan Task 35): the
// pending claims list the ⌘K palette's claims-review chip resolves to —
// recent pipeline claims with the §9.2 status they carry, the VERIFIED
// ones linking into the per-claim review screen. A VERIFIED claim is a
// publication candidate awaiting the editor's decision (§9.3); every other
// status is recorded state, named as text, never a decision waiting to
// happen. The read fails closed to designed states — an unread table is
// unavailable, never missing.

export const metadata: Metadata = { title: "Claims review · ClaimFlow" };

export default async function EditorClaimsIndexPage() {
  const session = await requireEditor();
  if (session === null) {
    redirect("/editor/login");
  }

  const rows = await claimsIndexRows().catch(() => null);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <p className="text-sm text-foreground-subtle">Editor</p>
      <h1 className="font-display text-2xl text-foreground-emphasis">
        Claims review
      </h1>
      <p className="mt-2 max-w-prose text-sm text-foreground-subtle">
        Claims the pipeline completed in the last 30 days, with the §9.2
        status each carries. A verified claim is a publication candidate:
        its review screen decides it through the rubric&apos;s publish gate
        and, where the week falls short, a reason-coded rejection.
      </p>

      <div data-testid="claims-index" className="mt-8">
        {rows === null ? (
          <EmptyScreen
            title="Claims unavailable"
            body="The claims table could not be read just now: the recorded claims are unread, not missing. Fail closed, then retry."
          />
        ) : rows.length === 0 ? (
          <EmptyScreen
            title="No claims on record"
            body="No pipeline claim was completed in the last 30 days. Claims appear here as the cycle evaluation mints them."
          />
        ) : (
          <Table>
            <caption className="sr-only">Recent claims</caption>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Claim</TableHead>
                <TableHead scope="col">Status</TableHead>
                <TableHead scope="col">Completed</TableHead>
                <TableHead scope="col">Review</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.claimId}>
                  <TableCell className="font-mono text-xs">
                    {row.claimId}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {row.status}
                  </TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">
                    {row.completedAt}
                  </TableCell>
                  <TableCell>
                    {row.status === "VERIFIED" ? (
                      <Link
                        href={`/editor/claims/${encodeURIComponent(row.claimId)}`}
                        data-testid={`review-${row.claimId}`}
                        className="text-sm text-foreground underline underline-offset-4 transition-colors hover:text-foreground-emphasis focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        Review claim
                      </Link>
                    ) : (
                      <span className="text-xs text-foreground-subtle">
                        not a candidate
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
      <EditorNav />
    </main>
  );
}
