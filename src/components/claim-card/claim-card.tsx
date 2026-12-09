import Link from "next/link";
import { TrendingDown, TrendingUp } from "lucide-react";

import type { ClaimPayload } from "@/lib/api/contracts";
import { formatBaseHour, formatPct, formatRobustScore } from "@/lib/format";
import { CoinGeckoAttribution } from "@/components/attribution/coingecko-attribution";
import { CounterargumentBlock } from "@/components/claim-card/counterargument";
import { FormulaBlock } from "@/components/claim-card/formula-block";
import { VerificationRow } from "@/components/claim-card/verification-row";
import { cn } from "@/lib/utils";

// The canonical claim card (SPEC-FE §4, SPEC-UIUX §11.1): a monochrome-first
// citation. Since the reader-first plan Task 8, the embed renders the plain
// headline and status line above this card's mirrored anatomy and turns the
// formula version, cohort hash, and RPC slots into a link-out to the
// evidence page, so the two surfaces are related but no longer identical.
// Computed values render through the shared formatters and are never
// editable here (PRD §11); status pairs appear solely on the verification
// row and the evidence grade.
//
// The §11.6 signature reveal: the card enters with the named fade-in-up,
// then formula block, verification strip, context row, and counterargument
// resolve staggered 80 ms. Every reveal class is motion-gated, so
// reduced-motion renders the end state immediately, and the claim sentence
// — the first content element — carries no animation and delays nothing.
// The embed route never uses this component (it renders the related
// anatomy as script-free server markup with its own headline/status
// prefix and link-out), so no animation can reach the embed.

export type ClaimCardRegion =
  | "card"
  | "claimSentence"
  | "verificationRow"
  | "counterargument"
  | "attribution";

/** The SPEC-FE §1.5 CustomClassNames escape hatch: named card regions an
 * embedder restyles without forking, merged last via cn(). */
export type ClaimCardClassNames = Partial<Record<ClaimCardRegion, string>>;

const REVEAL_CARD = "motion-safe:animate-fade-in-up";
// The §11.6 stagger stages are named reveal tokens whose shorthand carries
// its own delay (fade-in-up 600ms 80ms/160ms/240ms/320ms both), so the
// sequence cannot be reset by utility ordering in the built CSS.
const REVEAL_FORMULA = "motion-safe:animate-reveal-80";
const REVEAL_VERIFICATION = "motion-safe:animate-reveal-160";
const REVEAL_CONTEXT = "motion-safe:animate-reveal-240";
const REVEAL_COUNTERARGUMENT = "motion-safe:animate-reveal-320";

function Stat({ label, testid, children }: { label: string; testid: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-foreground-muted">{label}</dt>
      <dd data-testid={testid} className="mt-0.5 text-lg tabular-nums text-foreground-emphasis">
        {children}
      </dd>
    </div>
  );
}

function ContextCell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-foreground-muted">{label}</dt>
      <dd className="mt-0.5 text-sm tabular-nums text-foreground">{children}</dd>
    </div>
  );
}

export function ClaimCard({
  claim,
  classNames,
}: {
  claim: ClaimPayload;
  classNames?: ClaimCardClassNames;
}) {
  return (
    <article
      data-testid="claim-card"
      className={cn(
        "glass-panel max-w-full rounded-2xl p-6 break-words sm:p-8",
        REVEAL_CARD,
        classNames?.card,
      )}
    >
      {/* (1) claim sentence — first content element, h1-priority */}
      <h1
        data-testid="claim-sentence"
        className={cn(
          "font-display text-2xl leading-snug text-foreground-emphasis",
          classNames?.claimSentence,
        )}
      >
        {claim.claimSentence}
      </h1>

      {/* (2) sign + numbers */}
      <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
        <div className="min-w-0">
          <dt className="text-xs text-foreground-muted">Sign</dt>
          <dd data-testid="claim-sign" className="mt-0.5 text-lg text-foreground-emphasis">
            {claim.sign === "positive" ? (
              <TrendingUp className="mr-1 inline size-4 align-[-2px]" aria-hidden="true" />
            ) : (
              <TrendingDown className="mr-1 inline size-4 align-[-2px]" aria-hidden="true" />
            )}
            {claim.sign}
          </dd>
        </div>
        <Stat label="Path divergence" testid="stat-divergence">
          {formatPct(claim.currentDivergence)}
        </Stat>
        <Stat label="Excess divergence" testid="stat-excess">
          {formatPct(claim.excessDivergence)}
        </Stat>
        <Stat label="Robust score, not a probability" testid="stat-robust-score">
          {formatRobustScore(claim.robustScore)}
        </Stat>
        <Stat label="Cohort peers" testid="stat-peers">
          {claim.peerCount}
        </Stat>
        <Stat label="Persistence snapshots" testid="stat-persistence">
          {claim.persistenceCount}
        </Stat>
      </dl>

      {/* The inspectable formula behind the robust score (§11.6 first block). */}
      <div className="mt-4">
        <FormulaBlock claim={claim} className={REVEAL_FORMULA} />
      </div>

      {/* (3) context row */}
      <dl
        data-testid="context-row"
        aria-label="Claim context"
        className={cn(
          "mt-6 grid grid-cols-1 gap-x-4 gap-y-3 border-t border-border-subtle pt-4 sm:grid-cols-3",
          REVEAL_CONTEXT,
        )}
      >
        <ContextCell label="As of">
          <time dateTime={claim.asOf}>{claim.asOf}</time>
        </ContextCell>
        <ContextCell label="Completed">
          <time dateTime={claim.completedAt}>{claim.completedAt}</time>
        </ContextCell>
        <ContextCell label="Base hour">{formatBaseHour(claim.baseHour)}</ContextCell>
        <div className="min-w-0">
          <dt className="text-xs text-foreground-muted">Evidence</dt>
          <dd className="mt-0.5">
            <span
              data-testid="evidence-grade"
              className="inline-flex rounded-md bg-info-subtle px-2 py-0.5 text-xs font-medium text-info-emphasis"
            >
              Evidence grade {claim.evidenceGrade}
            </span>
          </dd>
        </div>
      </dl>

      {/* (4) verification row */}
      <div className="mt-4">
        <VerificationRow
          verification={claim.verification}
          completedAt={claim.completedAt}
          className={cn(REVEAL_VERIFICATION, classNames?.verificationRow)}
        />
      </div>

      <p
        data-testid="technical-line"
        className="mt-3 text-xs text-foreground-muted"
      >
        Technical detail: formula{" "}
        <span className="font-mono">{claim.formulaVersion}</span>
        {" · "}cohort{" "}
        <span className="font-mono break-all">{claim.cohortHash}</span>
        {claim.verification && (
          <>
            {" · "}RPC slots{" "}
            <span className="font-mono tabular-nums">
              {claim.verification.rpcSlots.join(" · ")}
            </span>
          </>
        )}
        {" · "}
        <Link
          href={`/evidence/${claim.claimId}`}
          className="underline underline-offset-4 hover:text-foreground focus-visible:glow-accent"
        >
          full evidence
        </Link>
      </p>

      {/* (5) counterargument block — always present */}
      <div className="mt-4">
        <CounterargumentBlock
          counterarguments={claim.counterarguments}
          className={cn(REVEAL_COUNTERARGUMENT, classNames?.counterargument)}
        />
      </div>

      {/* (6) evidence link + attribution */}
      <footer
        data-testid="claim-attribution"
        className={cn(
          "mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border-subtle pt-4",
          classNames?.attribution,
        )}
      >
        <Link
          href={`/evidence/${claim.claimId}`}
          className="rounded-lg border border-border-subtle px-3 py-1.5 text-sm text-foreground transition-colors hover:border-border-emphasis hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Evidence bundle
        </Link>
        <CoinGeckoAttribution />
      </footer>
    </article>
  );
}
