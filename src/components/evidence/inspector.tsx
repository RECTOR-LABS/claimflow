import Link from "next/link";

import reviewersRoster from "../../../evidence/day-1/g7-reviewers.json";
import { CoinGeckoAttribution } from "@/components/attribution/coingecko-attribution";
import { GeckoTerminalAttribution } from "@/components/attribution/gecko-terminal-attribution";
import { BundleTree } from "@/components/evidence/bundle-tree";
import { CopyBundleJsonButton } from "@/components/evidence/copy-bundle-json";
import { RecomputeGuide } from "@/components/evidence/recompute-guide";
import { StaleCacheNotice } from "@/components/evidence/provenance-table";
import { EmptyScreen } from "@/components/states/empty-screen";
import type { EvidenceBundlePayload } from "@/lib/api/contracts";
import { stableStringify } from "@/lib/evidence/stable-stringify";
import { cn } from "@/lib/utils";

// The evidence inspector (SPEC-UIUX §4, SPEC-FE §94): the pinned bundle as a
// readable document — publication head with the evidence hash and the G7
// review roster beside it, the bundle tree, per-field provenance, the JSON
// record with attribution adjacent, and the §12 recomputation guide. A
// missing bundle fails closed to a designed state, never a blank. The
// published bundle itself is immutable (one head per claim): this page
// renders it and never mutates it.

const HASH_CELL = "font-mono text-xs tabular-nums break-all";

const VALUE_CELL = "tabular-nums";

function PublicationHead({ bundle }: { bundle: EvidenceBundlePayload }) {
  return (
    <header
      data-testid="publication-head"
      className="rounded-2xl border border-border-subtle bg-muted/30 p-5"
    >
      <p className="text-xs text-foreground-subtle">
        Publication evidence · evidence-schema@{bundle.schemaVersion}
      </p>
      <dl className="mt-2">
        <div className="flex items-baseline justify-between gap-4 py-1 not-last:border-b border-border-subtle">
          <dt className="text-sm text-foreground-subtle">Evidence hash</dt>
          <dd
            className={cn(
              "min-w-0 text-right text-sm text-foreground",
              HASH_CELL,
            )}
          >
            {bundle.bundleHash}
          </dd>
        </div>
        {bundle.previousBundleHash ? (
          <div className="flex items-baseline justify-between gap-4 py-1 not-last:border-b border-border-subtle">
            <dt className="text-sm text-foreground-subtle">Previous bundle</dt>
            <dd
              className={cn(
                "min-w-0 text-right text-sm text-foreground",
                HASH_CELL,
              )}
            >
              {bundle.previousBundleHash}
            </dd>
          </div>
        ) : null}
        <div className="flex items-baseline justify-between gap-4 py-1 not-last:border-b border-border-subtle">
          <dt className="text-sm text-foreground-subtle">Cohort hash</dt>
          <dd
            className={cn(
              "min-w-0 text-right text-sm text-foreground",
              HASH_CELL,
            )}
          >
            {bundle.claim.cohortHash}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 py-1 not-last:border-b border-border-subtle">
          <dt className="text-sm text-foreground-subtle">Formula version</dt>
          <dd className={cn("min-w-0 text-right text-sm", VALUE_CELL)}>
            {bundle.claim.formulaVersion}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 py-1">
          <dt className="text-sm text-foreground-subtle">Completed</dt>
          <dd className={cn("min-w-0 text-right text-sm", VALUE_CELL)}>
            {bundle.claim.completedAt}
          </dd>
        </div>
      </dl>
      <div className="mt-3 border-t border-border-subtle pt-3">
        <h2 className="text-xs text-foreground-subtle">
          Independently reviewed
        </h2>
        <ul className="mt-1 space-y-0.5">
          {reviewersRoster.reviewers.map((reviewer) => (
            <li key={reviewer.role} className="text-sm text-foreground">
              <span className="text-foreground-emphasis">{reviewer.role}</span>
              {" · "}
              {reviewer.name}
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}

export function EvidenceInspector({
  claimId,
  bundle,
}: {
  claimId: string;
  bundle: EvidenceBundlePayload | null;
}) {
  if (bundle === null) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="font-display text-2xl text-foreground-emphasis">
          Evidence {claimId}
        </h1>
        <div className="mt-6">
          <EmptyScreen
            title="Evidence unavailable"
            body={`No evidence bundle exists for ${claimId}. ClaimFlow fails closed: rather than render partial evidence, this page stays down until the bundle responds.`}
            cta={
              <Link
                href="/methodology"
                className={cn(
                  "rounded-lg border border-border-subtle px-3 py-1.5 text-sm text-foreground transition-colors hover:border-border-emphasis hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                )}
              >
                Read the methodology
              </Link>
            }
          />
        </div>
      </main>
    );
  }

  const canonicalJson = stableStringify(bundle);
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-2xl text-foreground-emphasis">
        Evidence {bundle.claim.claimId}
      </h1>
      <p className="mt-1 text-sm text-foreground-subtle">
        The pinned recomputation record for the published claim: every
        load-bearing input, and nothing else.
      </p>

      {bundle.sourceCalls.some((call) => call.cacheStatus === "STALE_CACHE") ? (
        <div className="mt-6">
          <StaleCacheNotice
            calls={bundle.sourceCalls}
            completedAt={bundle.claim.completedAt}
          />
        </div>
      ) : null}

      <div className="mt-6">
        <PublicationHead bundle={bundle} />
      </div>

      <div className="mt-6">
        <BundleTree bundle={bundle} />
      </div>

      <section
        data-testid="bundle-json"
        aria-labelledby="bundle-json-heading"
        className="mt-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="bundle-json-heading"
            className="font-display text-xl text-foreground-emphasis"
          >
            Bundle JSON
          </h2>
          <div className="flex items-center gap-2">
            <CopyBundleJsonButton json={canonicalJson} />
            <a
              href={`/evidence/${claimId}.json`}
              download
              data-testid="bundle-download"
              className={cn(
                "rounded-lg border border-border-subtle px-3 py-1.5 text-sm text-foreground transition-colors hover:border-border-emphasis hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
              )}
            >
              Download the pinned bundle (.json)
            </a>
          </div>
        </div>
        <p className="mt-1 text-sm text-foreground-subtle">
          The canonical serialization below is the hash input: drop{" "}
          <code className="font-mono text-xs">bundleHash</code>, serialize the
          remaining fields canonically, take the SHA-256, and it equals the
          evidence hash above.
        </p>
        <pre
          data-testid="bundle-json-pre"
          className="mt-3 max-h-96 overflow-auto rounded-lg border border-border-subtle bg-muted/30 p-3 font-mono text-xs leading-relaxed"
        >
          <code>{JSON.stringify(bundle, null, 2)}</code>
        </pre>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <CoinGeckoAttribution />
          <GeckoTerminalAttribution />
        </div>
      </section>

      <div className="mt-8">
        <RecomputeGuide />
      </div>

      <footer className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border-subtle pt-4">
        <Link
          href={`/claims/${claimId}`}
          className={cn(
            "text-xs text-foreground-subtle underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
          )}
        >
          The claim
        </Link>
        <Link
          href="/methodology"
          className={cn(
            "text-xs text-foreground-subtle underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
          )}
        >
          Methodology
        </Link>
      </footer>
    </main>
  );
}
