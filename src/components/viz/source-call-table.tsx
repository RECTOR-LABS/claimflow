import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { CacheStatus } from "@/lib/cg/cache-policy";
import { cn } from "@/lib/utils";

// The source-call manifest table (SPEC-UIUX §6, SPEC-BE §4.5): every
// load-bearing upstream call with its hash and §4.3 cache status, the way
// a reader audits where each number came from. Numeric values are
// tabular-nums and right-aligned; the cache status is always written out —
// never color-only.

/** The display projection of a `SourceCall` row (storage or evidence bundle). */
export type SourceCallRow = {
  provider: string;
  endpoint: string;
  fetchedAt: string;
  httpStatus: number;
  responseHash: string;
  cacheStatus: CacheStatus;
};

const VALUE_CELL = "text-right tabular-nums";

const badgeTone: Record<CacheStatus, string> = {
  LIVE: "border-success-emphasis text-success-emphasis",
  CACHED: "border-border-emphasis text-foreground-emphasis",
  STALE_CACHE: "border-warning-emphasis text-warning-emphasis",
};

export function SourceCallTable({
  calls,
  className,
}: {
  calls: readonly SourceCallRow[];
  className?: string;
}) {
  return (
    <Table className={className} data-testid="source-call-table">
      <TableHeader>
        <TableRow>
          <TableHead>Endpoint</TableHead>
          <TableHead className={VALUE_CELL}>Fetched</TableHead>
          <TableHead className={VALUE_CELL}>HTTP</TableHead>
          <TableHead className={VALUE_CELL}>Response hash</TableHead>
          <TableHead className="text-right">Cache</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {calls.map((call) => (
          <TableRow
            key={`${call.provider}${call.endpoint}${call.fetchedAt}${call.responseHash}`}
          >
            <TableCell className="text-foreground">
              <span className="text-foreground-muted">{call.provider}</span>{" "}
              {call.endpoint}
            </TableCell>
            <TableCell className={VALUE_CELL} data-testid="source-call-value">
              {call.fetchedAt}
            </TableCell>
            <TableCell className={VALUE_CELL} data-testid="source-call-value">
              {call.httpStatus}
            </TableCell>
            <TableCell className={cn(VALUE_CELL, "font-mono text-xs")} data-testid="source-call-value">
              {call.responseHash.slice(0, 12)}
            </TableCell>
            <TableCell className="text-right">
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
