import { Badge } from "@/components/ui/badge";
import { EmptyScreen } from "@/components/states/empty-screen";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { z } from "zod";
import type { CohortResponseSchema } from "@/lib/api/contracts";
import { STATUS_VALUES, statusMessage, type Status } from "@/lib/status";

// The frozen cohort review table (SPEC-FE §2, workspace) — the pinned
// columns: issuer, networks with the Solana-deployment marker, the
// data-quality floors inline with their thresholds, and membership status
// with exclusion reason codes as badges. Limits are visible, never hidden.

type Cohort = z.infer<typeof CohortResponseSchema>;

const DAY_ONE_GATES: ReadonlyArray<{ id: string; requirement: string }> = [
  { id: "G1", requirement: "Analyst key access confirmed; receipt recorded" },
  { id: "G2", requirement: "Live endpoint schema capture on the Analyst key" },
  { id: "G3", requirement: "K = 3 watchlist set ratified by RECTOR, each member Solana-deployed" },
  { id: "G4", requirement: "≥ 100 complete hourly buckets on real data" },
  { id: "G5", requirement: "Venue, multiplier and corporate-action feasibility per issuer" },
  { id: "G6", requirement: "Quote and RPC evidence obtainable (Jupiter order, getAccountInfo, getTokenSupply)" },
  { id: "G7", requirement: "Independent reviewer named (arithmetic, Solana, editorial)" },
  { id: "G8", requirement: "14-day budget projection < 60,000 calls" },
];

/** The pre-ratification workspace state (SPEC-FE §5): the Day-1 gate
 * checklist, never a broken-looking blank. */
export function DayOneGateStatus({ className }: { className?: string } = {}) {
  return (
    <div className={className}>
      <EmptyScreen
        title="No ratified cohort yet"
        body="This workspace has no frozen cohort: the Day-1 gates below have not all cleared, so there is nothing to evaluate. No evidence is presented before ratification."
      />
      <div className="mt-4 rounded-2xl border border-border-subtle bg-muted/40 p-4">
        <h3 className="font-display text-base text-foreground-emphasis">
          Day-1 gate checklist
        </h3>
        <ul className="mt-2 space-y-1 text-sm">
          {DAY_ONE_GATES.map((gate) => (
            <li key={gate.id} className="flex gap-3">
              <span className="w-8 shrink-0 font-mono text-foreground-subtle">
                {gate.id}
              </span>
              <span className="text-foreground-subtle">{gate.requirement}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** The insufficient-cohort notice (SPEC-FE §5): N found, four required, and
 * every exclusion reason named — never a bare count. */
export function InsufficientCohortNotice({
  issuers,
  exclusions,
  className,
}: {
  issuers: ReadonlyArray<string>;
  exclusions: Cohort["exclusions"];
  className?: string;
}) {
  return (
    <section
      className={
        className ?? "rounded-2xl border border-border-subtle bg-muted/40 p-4"
      }
    >
      <h3 className="font-display text-base text-foreground-emphasis">
        Insufficient peer cohort: {issuers.length} issuers found; four required.
      </h3>
      {exclusions.length > 0 ? (
        <ul className="mt-2 space-y-1 text-sm">
          {exclusions.map((exclusion) => (
            <li key={exclusion.issuerId} className="flex flex-wrap items-center gap-2">
              <span className="text-foreground-subtle">{exclusion.issuerId}</span>
              <Badge variant="outline">{exclusion.reason}</Badge>
              {(STATUS_VALUES as readonly string[]).includes(exclusion.reason) ? (
                <span className="text-foreground-subtle">
                  {statusMessage(exclusion.reason as Status)}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-foreground-subtle">
          The selection procedure found too few eligible issuers; re-select from
          the canonical list before evaluation resumes.
        </p>
      )}
    </section>
  );
}

function thresholdDisplay(floor: Cohort["floors"][number]): string {
  if (floor.key.startsWith("min")) {
    return `≥ ${floor.key === "minVolumeUsd" ? `$${floor.threshold.toLocaleString("en-US")}` : floor.threshold}`;
  }
  return `≤ ${floor.threshold}`;
}

export function CohortTable({
  cohort,
  className,
}: {
  cohort: Cohort;
  className?: string;
}) {
  const networksByIssuer = new Map(cohort.networks?.map((n) => [n.coinId, n.networks]));
  const exclusionByIssuer = new Map(cohort.exclusions.map((e) => [e.issuerId, e.reason]));

  return (
    <div className={className}>
      <Table>
        <caption className="mt-2 text-left text-xs text-foreground-subtle">
          Frozen cohort {cohort.cohortHash.slice(0, 12)} with {cohort.issuers.length}{" "}
          issuers, base hour {cohort.baseHour}:00 UTC, formula version{" "}
          {cohort.formulaVersion}. Membership is pinned before any calculation.
        </caption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Issuer</TableHead>
            <TableHead scope="col">Solana token</TableHead>
            <TableHead scope="col">Networks</TableHead>
            <TableHead scope="col">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {cohort.issuers.map((issuer) => {
            const networks = networksByIssuer.get(issuer);
            const solana = networks?.find((n) => n.network === "solana");
            const exclusion = exclusionByIssuer.get(issuer);
            return (
              <TableRow key={issuer}>
                <TableCell className="font-display text-foreground-emphasis">
                  {issuer}
                </TableCell>
                <TableCell className="font-mono text-xs text-foreground-subtle">
                  {solana !== undefined ? (
                    <span title={solana.address}>
                      {solana.address.slice(0, 6)}…{solana.address.slice(-4)}
                    </span>
                  ) : (
                    "No Solana deployment"
                  )}
                </TableCell>
                <TableCell className="text-foreground-subtle">
                  {networks === undefined
                    ? "No stored network rows"
                    : networks.map((n) => n.network).join(", ")}
                  {solana !== undefined ? (
                    <Badge variant="secondary" className="ml-2">
                      Solana deployed
                    </Badge>
                  ) : null}
                </TableCell>
                <TableCell>
                  {exclusion !== undefined ? (
                    <Badge variant="outline">{exclusion}</Badge>
                  ) : (
                    <Badge variant="secondary">Member</Badge>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <p className="mt-2 text-sm tabular-nums text-foreground-subtle">
        {cohort.floors.map((floor) => (
          <span key={floor.key} className="mr-3 whitespace-nowrap">
            {floor.label}: <span>{thresholdDisplay(floor)}</span>
          </span>
        ))}
      </p>
      <p className="mt-2 text-sm text-foreground-subtle">
        {cohort.completeBucketCount} complete hourly buckets accumulated. A bucket
        is complete only when every issuer has a valid price; missing buckets are
        never interpolated.
      </p>
    </div>
  );
}
