import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { EvidenceSourceCall } from "@/lib/evidence/bundle";
import type { CacheStatus } from "@/lib/cg/cache-policy";
import { formatAge } from "@/lib/format";
import { cn } from "@/lib/utils";

// Per-field provenance (SPEC-FE §1.3, SPEC-BE §4.5): every load-bearing
// upstream call recorded in the bundle — endpoint, sanitized parameters,
// request id, hash, §4.3 cache status — the way a reader audits where each
// number came from. Value cells are tabular-nums and right-aligned; the
// cache status is always written out — never color-only.

const VALUE_CELL = "text-right tabular-nums";

const badgeTone: Record<CacheStatus, string> = {
  LIVE: "border-success-emphasis text-success-emphasis",
  CACHED: "border-border-emphasis text-foreground-emphasis",
  STALE_CACHE: "border-warning-emphasis text-warning-emphasis",
};

export function ProvenanceTable({
  calls,
  className,
}: {
  calls: readonly EvidenceSourceCall[];
  className?: string;
}) {
  return (
    <Table className={className} data-testid="provenance-table">
      <TableCaption>
        Source-call provenance: every load-bearing upstream call behind this
        bundle.
      </TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Endpoint</TableHead>
          <TableHead className={VALUE_CELL}>Fetched</TableHead>
          <TableHead className={VALUE_CELL}>HTTP</TableHead>
          <TableHead className="text-right">Response hash</TableHead>
          <TableHead className="text-right">Cache</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {calls.map((call) => (
          <TableRow
            key={`${call.provider}${call.endpoint}${call.fetchedAt}${call.responseHash}`}
          >
            <TableCell className="align-top">
              <span className="text-foreground">
                <span className="text-foreground-muted">{call.provider}</span>{" "}
                {call.endpoint}
              </span>
              <span className="mt-1 block font-mono text-xs break-all text-foreground-subtle">
                {call.requestId}
              </span>
              <span className="mt-0.5 block font-mono text-xs break-all text-foreground-subtle">
                {Object.entries(call.sanitizedParams)
                  .map(([key, value]) => `${key}=${String(value)}`)
                  .join(" · ")}
              </span>
            </TableCell>
            <TableCell
              className={cn(VALUE_CELL, "align-top")}
              data-testid="provenance-value"
            >
              {call.fetchedAt}
            </TableCell>
            <TableCell
              className={cn(VALUE_CELL, "align-top")}
              data-testid="provenance-value"
            >
              {call.httpStatus}
            </TableCell>
            <TableCell
              className={cn(VALUE_CELL, "align-top font-mono text-xs")}
              data-testid="provenance-value"
            >
              <span className="break-all">{call.responseHash}</span>
            </TableCell>
            <TableCell className="text-right align-top">
              <Badge variant="outline" className={badgeTone[call.cacheStatus]}>
                {call.cacheStatus}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

// The stale-cache state (SPEC-UIUX §4): a bundle whose calls answered from
// cache past their freshness window shows the ages visibly, with the honest
// copy — a stale cache cannot create a new live claim.

export function StaleCacheNotice({
  calls,
  completedAt,
  className,
}: {
  calls: readonly EvidenceSourceCall[];
  completedAt: string;
  className?: string;
}) {
  const stale = calls.filter((call) => call.cacheStatus === "STALE_CACHE");
  if (stale.length === 0) return null;
  return (
    <Alert
      className={cn("border-border-emphasis", className)}
      data-testid="stale-cache-notice"
    >
      <AlertTitle>
        Stale cache: ages shown against the run&apos;s completion
      </AlertTitle>
      <AlertDescription>
        <p>
          The calls below answered from cache past their freshness window. A
          stale cache cannot create a new live claim; the ages are part of the
          record so every reader can judge freshness.
        </p>
        <ul className="mt-2 space-y-1">
          {stale.map((call) => (
            <li
              key={`${call.provider}${call.endpoint}${call.fetchedAt}`}
              className="tabular-nums"
            >
              <span className="text-foreground-muted">{call.provider}</span>{" "}
              {call.endpoint} · {call.fetchedAt} ({" "}
              {formatAge(call.fetchedAt, completedAt)} )
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  );
}
