import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import {
  ClaimResponseSchema,
  EvidenceBundleResponseSchema,
  type ClaimPayload,
} from "@/lib/api/contracts";
import { apiFetch } from "@/lib/api/client";
import {
  CORPORATE_ACTION_BREAK_WINDOW_MS,
  CORPORATE_ACTION_PAUSE_MS,
  CORPORATE_ACTION_SUPPRESSION_MS,
} from "@/lib/formula/constants";
import { requireEditor } from "@/lib/session";
import { ClaimCard } from "@/components/claim-card/claim-card";
import { EditorNav } from "@/components/editor/editor-nav";
import { OriginalityRubric } from "@/components/editor/originality-rubric";
import { RejectDialog } from "@/components/editor/reject-dialog";
import { EmptyScreen } from "@/components/states/empty-screen";

// The claims review screen (SPEC-FE §6, plan Task 34): the canonical claim
// card above the publication decision — the originality rubric's publish
// control and the reason-code reject dialog (Task 33 components). The
// corporate-action row of the claim's evidence bundle is surfaced as a
// warning with the pipeline's own verdict semantics (§6, §9.2): a pending
// activation ≤ 24 h — or one inside the documented ±15-minute interaction
// pause — suppresses publication; a pending activation beyond 24 h is a
// timestamped warning; a multiplier change applied inside the 7-day window
// is a structural break. The page names these, it never re-decides them.

export const metadata: Metadata = { title: "Claims review · ClaimFlow" };

type CorporateActionEntry = {
  issuerId: string;
  pendingMultiplier: number | null;
  activationDateTime: string | null;
};

type CorporateActionWarning = { level: "suppressed" | "note"; text: string };

/**
 * The display-level twin of the pipeline's corporateActionVerdict (§6,
 * §9.2): what the editor must see before approving a publication.
 */
export function corporateActionWarnings(
  entries: readonly CorporateActionEntry[],
  nowMs: number,
): CorporateActionWarning[] {
  const warnings: CorporateActionWarning[] = [];
  for (const entry of entries) {
    const { issuerId, pendingMultiplier, activationDateTime } = entry;
    if (pendingMultiplier === null || activationDateTime === null) continue;
    const activationMs = Date.parse(activationDateTime);
    if (!Number.isFinite(activationMs)) {
      warnings.push({
        level: "suppressed",
        text: `${issuerId}: the recorded activation time is unparseable: clearance cannot be established, publication is suppressed.`,
      });
      continue;
    }
    const gap = activationMs - nowMs;
    if (Math.abs(gap) <= CORPORATE_ACTION_PAUSE_MS) {
      warnings.push({
        level: "suppressed",
        text: `${issuerId}: ${pendingMultiplier}× multiplier activation ${activationDateTime} is within the documented ±15-minute interaction pause: publication is suppressed.`,
      });
      continue;
    }
    if (gap > 0) {
      warnings.push(
        gap <= CORPORATE_ACTION_SUPPRESSION_MS
          ? {
              level: "suppressed",
              text: `${issuerId}: corporate action pending: a ${pendingMultiplier}× multiplier activates ${activationDateTime}, within 24 h; publication is suppressed until it clears.`,
            }
          : {
              level: "note",
              text: `${issuerId}: corporate action pending: a ${pendingMultiplier}× multiplier activates ${activationDateTime}, beyond the 24 h window; recorded as a warning with its timestamp.`,
            },
      );
      continue;
    }
    if (nowMs - activationMs <= CORPORATE_ACTION_BREAK_WINDOW_MS) {
      warnings.push({
        level: "suppressed",
        text: `${issuerId}: multiplier change activated ${activationDateTime} inside the 7-day window: pre/post units cannot be compared and history is never silently rebased.`,
      });
    }
  }
  return warnings;
}

export default async function EditorClaimReviewPage({
  params,
}: {
  params: Promise<{ claimId: string }>;
}) {
  const { claimId } = await params;
  const session = await requireEditor();
  if (session === null) {
    redirect("/editor/login");
  }

  const claim: ClaimPayload | null = await apiFetch(
    `/api/claims/${encodeURIComponent(claimId)}`,
    ClaimResponseSchema,
  ).catch(() => null);

  if (claim === null) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <p className="text-sm text-foreground-subtle">Editor</p>
        <h1 className="font-display text-2xl text-foreground-emphasis">
          Claims review
        </h1>
        <div className="mt-6">
          <EmptyScreen
            title="Claim unavailable"
            body={`No claim could be served for ${claimId}. Nothing is decidable on a claim that cannot be read; fail closed, then retry.`}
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
        <EditorNav />
      </main>
    );
  }

  const bundle = await apiFetch(
    `/api/evidence/${encodeURIComponent(claimId)}`,
    EvidenceBundleResponseSchema,
  ).catch(() => null);
  const warnings = corporateActionWarnings(
    bundle?.corporateAction ?? [],
    Date.now(),
  );

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <header>
        <p className="text-sm text-foreground-subtle">Editor</p>
        <h1 className="font-display text-2xl text-foreground-emphasis">
          Claims review
        </h1>
        <p className="mt-1 font-mono text-xs text-foreground-subtle">
          {claim.claimId} · {claim.status}
        </p>
        <p className="mt-2 max-w-prose text-sm text-foreground-subtle">
          The card below is the computed record: every value on it is
          server-owned and read-only. The decision is the rubric&apos;s
          publish gate and, where the week falls short, a reason-coded
          rejection; both are audited.
        </p>
      </header>

      {warnings.length > 0 ? (
        <section aria-label="Corporate action" className="mt-8">
          <h2 className="font-display text-base text-foreground-emphasis">
            Corporate action
          </h2>
          <ul className="mt-3 space-y-2">
            {warnings.map((warning) => (
              <li
                key={warning.text}
                className="max-w-prose rounded-lg border border-border-subtle bg-muted/40 p-3 text-sm text-foreground"
              >
                <span
                  className={`mr-2 inline-block rounded-md px-2 py-0.5 font-mono text-xs ${
                    warning.level === "suppressed"
                      ? "bg-emphasis text-foreground-emphasis"
                      : "bg-muted text-foreground-subtle"
                  }`}
                >
                  {warning.level === "suppressed"
                    ? "Publication is suppressed"
                    : "Pending beyond 24 h"}
                </span>
                {warning.text}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-label="Claim card" className="mt-8">
        <ClaimCard claim={claim} />
      </section>

      <section aria-label="Publication decision" className="mt-10">
        <h2 className="font-display text-base text-foreground-emphasis">
          Publication decision
        </h2>
        <OriginalityRubric claimId={claim.claimId} className="mt-3" />
        <RejectDialog claimId={claim.claimId} className="mt-6" />
      </section>

      <EditorNav />
    </main>
  );
}
