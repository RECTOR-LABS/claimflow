import type { ReactNode } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ProvenanceTable } from "@/components/evidence/provenance-table";
import type { EvidenceBundlePayload } from "@/lib/api/contracts";
import { formatPct, formatRobustScore } from "@/lib/format";
import { MAD_SCALE } from "@/lib/formula/constants";
import { cn } from "@/lib/utils";

// The bundle tree (SPEC-FE §1.3, SPEC-BE §12): one Accordion over the
// bundle's sections — claim, cohort, buckets, computed, sourceCalls,
// quoteCheck, mintCheck, corporateAction, and revision when present — so a
// reader can walk every load-bearing input. Dark chart-forward register per
// design.md: Space Grotesk (`font-display`) section headings over body text,
// tabular-nums values in
// right-aligned rows, hashes monospace and unwrapped at full length. The
// claim and computed sections open by default; the accordion-down/up settle
// is the accordion's own motion-safe animation with the reduced-motion
// fallback in globals.css.

const SECTION_NAMES = [
  "claim",
  "cohort",
  "buckets",
  "computed",
  "sourceCalls",
  "quoteCheck",
  "mintCheck",
  "corporateAction",
] as const;

type SectionName = (typeof SECTION_NAMES)[number];

const DEFAULT_OPEN = ["claim", "computed"] as const;

const SECTION_LABEL: Record<SectionName | "revision", string> = {
  claim: "Claim",
  cohort: "Cohort",
  buckets: "Buckets",
  computed: "Computed",
  sourceCalls: "Source calls",
  quoteCheck: "Quote check",
  mintCheck: "Mint check",
  corporateAction: "Corporate action",
  revision: "Revision",
};

const HASH_CELL = "font-mono text-xs tabular-nums break-all";

function FieldRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1 not-last:border-b border-border-subtle">
      <dt className="text-sm text-foreground-subtle">{label}</dt>
      <dd className="min-w-0 text-right text-sm text-foreground">{children}</dd>
    </div>
  );
}

function FieldList({ children }: { children: ReactNode }) {
  return <dl className="mt-1">{children}</dl>;
}

function SectionLabel({ children }: { children: ReactNode }) {
  return <p className="mt-3 text-xs text-foreground-subtle">{children}</p>;
}

function SectionBody({
  name,
  bundle,
}: {
  name: SectionName;
  bundle: EvidenceBundlePayload;
}) {
  switch (name) {
    case "claim":
      return (
        <FieldList>
          <FieldRow label="Claim">{bundle.claim.claimId}</FieldRow>
          <FieldRow label="Formula version">
            {bundle.claim.formulaVersion}
          </FieldRow>
          <FieldRow label="Cohort hash">
            <span className={HASH_CELL}>{bundle.claim.cohortHash}</span>
          </FieldRow>
          <FieldRow label="Base hour">
            <span className="tabular-nums">
              {new Date(bundle.claim.baseHour).toISOString()} ({" "}
              {bundle.claim.baseHour} ms )
            </span>
          </FieldRow>
          <FieldRow label="As of">
            <span className="tabular-nums">{bundle.claim.asOf}</span>
          </FieldRow>
          <FieldRow label="Completed">
            <span className="tabular-nums">{bundle.claim.completedAt}</span>
          </FieldRow>
          <FieldRow label="Sign">{bundle.claim.sign}</FieldRow>
        </FieldList>
      );
    case "cohort":
      return (
        <div>
          <FieldList>
            <FieldRow label="Canonical id">
              {bundle.cohort.canonicalId}
            </FieldRow>
            <FieldRow label="Target issuer">
              {bundle.cohort.targetIssuerId}
            </FieldRow>
          </FieldList>
          <SectionLabel>Issuer tokens</SectionLabel>
          <ul className="mt-1 space-y-1">
            {bundle.cohort.issuerTokenIds.map((token) => (
              <li key={token.issuerId} className="text-sm tabular-nums">
                {token.issuerId} · {token.coinId}
                {token.solanaAddress ? (
                  <span className={cn("block", HASH_CELL)}>
                    {token.solanaAddress}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
          {bundle.cohort.exclusions.length > 0 ? (
            <>
              <SectionLabel>Exclusions</SectionLabel>
              <ul className="mt-1 space-y-1">
                {bundle.cohort.exclusions.map((exclusion) => (
                  <li key={exclusion.issuerId} className="text-sm">
                    {exclusion.issuerId} · {exclusion.reason}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
      );
    case "buckets": {
      const first = bundle.buckets.bucketMs.at(0);
      const last = bundle.buckets.bucketMs.at(-1);
      return (
        <div>
          <FieldList>
            <FieldRow label="Complete buckets">
              {bundle.buckets.bucketMs.length}
            </FieldRow>
            <FieldRow label="Window">
              {first !== undefined && last !== undefined ? (
                <span className="tabular-nums">
                  {new Date(first).toISOString()} →{" "}
                  {new Date(last).toISOString()}
                </span>
              ) : (
                "none"
              )}
            </FieldRow>
            <FieldRow label="Pinned base bucket">
              <span className="tabular-nums">
                {new Date(bundle.claim.baseHour).toISOString()}
              </span>
            </FieldRow>
          </FieldList>
          <SectionLabel>
            Per-issuer price series: complete buckets only, full precision; the
            series itself lives in the JSON below
          </SectionLabel>
          <ul className="mt-1 space-y-1">
            {Object.entries(bundle.buckets.prices).map(([issuerId, prices]) => (
              <li key={issuerId} className="text-sm tabular-nums">
                {issuerId} · {prices.length} prices (
                {prices.at(0)?.toString() ?? "none"} …{" "}
                {prices.at(-1)?.toString() ?? "none"})
              </li>
            ))}
          </ul>
        </div>
      );
    }
    case "computed":
      return (
        <FieldList>
          <FieldRow label="Current divergence">
            <span className="tabular-nums">
              {formatPct(bundle.computed.currentDivergence)}
            </span>
          </FieldRow>
          <FieldRow label="Peer median divergence">
            <span className="tabular-nums">
              {formatPct(bundle.computed.medianDivergence)}
            </span>
          </FieldRow>
          <FieldRow label="MAD">
            <span className="tabular-nums">
              {formatPct(bundle.computed.mad)}
            </span>
          </FieldRow>
          <FieldRow label="Robust score, not a probability">
            <span className="tabular-nums">
              {formatRobustScore(bundle.computed.robustScore)} = (d − m) / (
              {MAD_SCALE} × s + ε)
            </span>
          </FieldRow>
          <FieldRow label="Excess divergence">
            <span className="tabular-nums">
              {formatPct(bundle.computed.excessDivergence)}
            </span>
          </FieldRow>
          <FieldRow label="Persistence">
            {bundle.computed.persistence.length} same-sign snapshots
          </FieldRow>
        </FieldList>
      );
    case "sourceCalls":
      return (
        <div className="mt-2">
          <ProvenanceTable calls={bundle.sourceCalls} />
        </div>
      );
    case "quoteCheck":
      return (
        <FieldList>
          <FieldRow label="Tolerance">
            <span className="tabular-nums">
              {formatPct(bundle.quoteCheck.tolerance)}
            </span>
          </FieldRow>
          <FieldRow label="Difference">
            <span className="tabular-nums">
              {formatPct(bundle.quoteCheck.difference)}
            </span>
          </FieldRow>
          <FieldRow label="$100 quote out-value">
            <span className="tabular-nums">
              ${bundle.quoteCheck.outUsdValue}
            </span>
          </FieldRow>
          <FieldRow label="Price impact">
            <span className="tabular-nums">
              {bundle.quoteCheck.priceImpact}
            </span>
          </FieldRow>
          <FieldRow label="Fee">
            <span className="tabular-nums">{bundle.quoteCheck.feeBps} bps</span>
          </FieldRow>
          <FieldRow label="Route">
            {bundle.quoteCheck.routePlanSummary}
          </FieldRow>
          <FieldRow label="Quoted at">
            <span className="tabular-nums">
              {bundle.quoteCheck.quoteFetchedAt}
            </span>
          </FieldRow>
        </FieldList>
      );
    case "mintCheck":
      return (
        <FieldList>
          <FieldRow label="Mint">
            <span className={HASH_CELL}>{bundle.mintCheck.mint}</span>
          </FieldRow>
          <FieldRow label="Owner program">
            <span className={HASH_CELL}>
              {bundle.mintCheck.ownerProgram ?? "none"}
            </span>
          </FieldRow>
          <FieldRow label="Decimals">
            {bundle.mintCheck.decimals ?? "none"}
          </FieldRow>
          <FieldRow label="Supply (raw / ui)">
            <span className="tabular-nums">
              {bundle.mintCheck.supplyRaw ?? "none"} /{" "}
              {bundle.mintCheck.supplyUi ?? "none"}
            </span>
          </FieldRow>
          <FieldRow label="RPC slots (account / supply)">
            <span className="tabular-nums">
              {bundle.mintCheck.accountSlot ?? "none"} /{" "}
              {bundle.mintCheck.supplySlot ?? "none"}
            </span>
          </FieldRow>
          <FieldRow label="RPC label">{bundle.mintCheck.rpcUrlLabel}</FieldRow>
          <FieldRow label="Status">{bundle.mintCheck.status}</FieldRow>
        </FieldList>
      );
    case "corporateAction":
      return (
        <div className="space-y-4">
          {bundle.corporateAction.map((check) => (
            <FieldList key={check.issuerId}>
              <FieldRow label="Issuer">{check.issuerId}</FieldRow>
              <FieldRow label="Multiplier (current / pending)">
                <span className="tabular-nums">
                  {check.currentMultiplier ?? "none"} /{" "}
                  {check.pendingMultiplier ?? "none"}
                </span>
              </FieldRow>
              <FieldRow label="Activation">
                {check.activationDateTime ?? "none"}
              </FieldRow>
              <FieldRow label="Checked at">
                <span className="tabular-nums">{check.fetchedAt}</span>
              </FieldRow>
              <FieldRow label="Status">{check.status}</FieldRow>
              <FieldRow label="Notes">
                {check.notes === "" ? "none" : check.notes}
              </FieldRow>
            </FieldList>
          ))}
        </div>
      );
  }
}

function RevisionSectionContent({ bundle }: { bundle: EvidenceBundlePayload }) {
  const revision = bundle.revision;
  if (!revision) return null;
  return (
    <div data-testid="revision-panel">
      <p className="text-sm text-foreground-subtle">
        Reconciliation found changed inputs in the buckets below: the divergence
        could differ if recomputed on today&apos;s data. Prior versions are
        listed by their own hash; the path is never silently rebased.
      </p>
      <SectionLabel>Changed buckets</SectionLabel>
      <ul className="mt-1 space-y-1">
        {revision.revisionPossibleBucketMs.map((bucketMs) => (
          <li key={bucketMs} className="text-sm tabular-nums">
            {new Date(bucketMs).toISOString()} ({bucketMs} ms)
          </li>
        ))}
      </ul>
      {revision.priorVersions.length > 0 ? (
        <>
          <SectionLabel>Prior versions</SectionLabel>
          <ul className="mt-1 space-y-1">
            {revision.priorVersions.map((version) => (
              <li key={version.bundleHash} className="text-sm tabular-nums">
                v{version.version} · published {version.publishedAt}
                <span className={cn("block", HASH_CELL)}>
                  {version.bundleHash}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}

export function BundleTree({
  bundle,
  className,
}: {
  bundle: EvidenceBundlePayload;
  className?: string;
}) {
  const names: (SectionName | "revision")[] = bundle.revision
    ? [...SECTION_NAMES, "revision"]
    : [...SECTION_NAMES];
  return (
    <Accordion
      type="multiple"
      defaultValue={[...DEFAULT_OPEN]}
      className={className}
      data-testid="bundle-tree"
    >
      {names.map((name) => (
        <AccordionItem key={name} value={name}>
          <AccordionTrigger
            data-testid={`bundle-section-trigger-${name}`}
            className={cn(
              "font-display text-base text-foreground-emphasis hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
            )}
          >
            {SECTION_LABEL[name]}
          </AccordionTrigger>
          <AccordionContent data-testid={`bundle-section-${name}`}>
            {name === "revision" ? (
              <RevisionSectionContent bundle={bundle} />
            ) : (
              <SectionBody name={name} bundle={bundle} />
            )}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
