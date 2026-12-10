import type { z } from "zod";

import type {
  EvidenceBundleResponseSchema,
  KeyUsageResponseSchema,
} from "@/lib/api/contracts";

// The live telemetry strip (server-rendered, presentational — the page
// fetches and passes the payloads): the pinned publication metadata
// (formula version, cohort hash, as-of) from the stored seed bundle, plus
// the real CoinGecko key budget from /api/key-usage. Real data only — if
// an endpoint failed, its slot renders its named degraded state instead;
// nothing is ever fabricated.

type BundlePayload = z.infer<typeof EvidenceBundleResponseSchema>;
type KeyUsagePayload = z.infer<typeof KeyUsageResponseSchema>;

function StripChip({ label, value }: { label: string; value: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-subtle px-2 py-1 text-xs">
      <span className="text-foreground-muted">{label}</span>
      <span className="font-mono tabular-nums text-foreground">{value}</span>
    </span>
  );
}

function DegradedChip({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-subtle px-2 py-1 text-xs text-foreground-muted">
      {label}: unavailable — the live value is withheld, not estimated
    </span>
  );
}

export function TelemetryStrip({
  bundle,
  keyUsage,
}: {
  bundle: BundlePayload | null;
  keyUsage: KeyUsagePayload | null;
}) {
  const budget =
    keyUsage === null
      ? null
      : keyUsage.remaining === null
        ? "first poll pending"
        : `${keyUsage.remaining.toLocaleString("en-US")} calls left this month`;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {bundle === null ? (
        <DegradedChip label="Pinned bundle" />
      ) : (
        <>
          <StripChip
            label="seed claim"
            value="seed-demo-001 · synthetic"
          />
          <StripChip label="seed formula" value={bundle.claim.formulaVersion} />
          <StripChip
            label="seed cohort"
            value={`${bundle.claim.cohortHash.slice(0, 12)}…`}
          />
          <StripChip label="seed as of" value={`${bundle.claim.asOf.slice(0, 16)} UTC`} />
        </>
      )}
      {budget === null ? (
        <DegradedChip label="API budget" />
      ) : (
        <StripChip label="CoinGecko budget" value={budget} />
      )}
    </div>
  );
}
