import { createHash } from "node:crypto";
import { stableStringify } from "@/lib/cohort/freeze";
import type { Cached } from "@/lib/cg/cache-policy";
import type { CoinGeckoClient } from "@/lib/cg/client";
import type { MarketChart } from "@/lib/cg/schemas";
import { bucketOf } from "@/lib/formula/path";
import type { Claim, Repos } from "@/lib/repositories/types";
import { nowIso } from "@/lib/repositories/types";

// Revision reconciliation (SPEC-BE §9.4, plan Task 15): every 6 h, for each
// claim completed inside the 48 h REVISION_POSSIBLE window, refetch the
// cohort's charts and compare each response hash against the §4.5 manifest
// recorded with the claim. Unchanged hashes are a clean no-op — CoinGecko
// serves identical bodies and nothing is rewritten. A changed hash is a
// load-bearing input change: the job stores the REVISION_PENDING record
// (old/new hashes + the changed buckets), writes the old→new version link
// to the audit trail, and rebuilds the member's newest evaluation version
// from the revised inputs — an old claim is never silently rewritten.

/** REVISION_POSSIBLE buckets: chart data younger than 48 h (§9.4). */
export const REVISION_WINDOW_MS = 48 * 3_600_000;

/** The §9.4 label a changed hash puts on the old claim's record. */
export const REVISION_PENDING = "REVISION_PENDING";

/** One load-bearing input change found under reconciliation. */
export type RevisionFinding = {
  coinId: string;
  priorResponseHash: string;
  revisedResponseHash: string;
  /** The REVISION_POSSIBLE bucket timestamps the revised chart carries. */
  revisionPossibleBucketMs: number[];
};

export type RevisionOutcome =
  | { claimId: string; status: "UNCHANGED" }
  | {
      claimId: string;
      status: typeof REVISION_PENDING;
      /** The new evaluation version's claimId; null when not re-evaluated. */
      newClaimId: string | null;
      findings: RevisionFinding[];
    }
  | {
      /** §4.4 cycle-budget exhaustion: no claim — the whole run stops. */
      claimId: null;
      /** The named taxonomy stop (§9.2); the job boundary never throws. */
      status: "RATE_LIMITED";
    };

/** The durable §9.4 record stored under {@link revisionRecordKey}. */
export type RevisionRecord = {
  claimId: string;
  status: typeof REVISION_PENDING;
  newClaimId: string | null;
  findings: RevisionFinding[];
  at: string;
};

export type RevisionDeps = {
  repos: Repos;
  client: Pick<CoinGeckoClient, "marketChart">;
  now: () => Date;
  /**
   * Runs the §9.4 new evaluation version from the revised inputs (the
   * member pipeline); returns the new version's claimId when it produced
   * one. Injection keeps the job's orchestration testable and lets the
   * route wire the real `evaluateMember` with its own budget wiring.
   */
  evaluate: (claim: Claim) => Promise<{ claimId: string | null }>;
};

/** The cache-repo key holding a claim's reconciliation record. */
export function revisionRecordKey(claimId: string): string {
  return `cron:revision:${claimId}`;
}

/**
 * Read the claim's reconciliation record. Never fabricated: an absent or
 * malformed entry means no load-bearing change was recorded.
 */
export async function readRevisionRecord(
  claimId: string,
  repos: Repos,
): Promise<RevisionRecord | null> {
  const entry = await repos.cache.get(revisionRecordKey(claimId));
  if (entry === null) return null;
  const value = entry.payload as Record<string, unknown> | null;
  if (
    value !== null &&
    typeof value === "object" &&
    typeof value.claimId === "string" &&
    value.status === REVISION_PENDING &&
    Array.isArray(value.findings)
  ) {
    return value as unknown as RevisionRecord;
  }
  return null;
}

/**
 * Reconcile every REVISION_POSSIBLE claim: unchanged hashes are a no-op; a
 * changed hash records REVISION_PENDING, links the versions in the audit
 * trail, and rebuilds the member's newest evaluation from the revised
 * charts. The re-evaluation runs once per member — on the member's newest
 * claim in the window; older claims get the record and the link, since the
 * newest version supersedes them. A §4.4 budget crossing propagates: the
 * job boundary ({@link runRevisions}) catches it and stops with the named
 * taxonomy instead of rejecting.
 */
export async function reconcileRevisions(
  deps: RevisionDeps,
): Promise<RevisionOutcome[]> {
  const cutoff = new Date(deps.now().getTime() - REVISION_WINDOW_MS).toISOString();
  const claims = await deps.repos.claims.recent(cutoff);
  const newestPerMember = new Map<string, Claim>();
  for (const claim of claims) {
    const incumbent = newestPerMember.get(claim.canonicalId);
    if (incumbent === undefined || claim.completedAt >= incumbent.completedAt) {
      newestPerMember.set(claim.canonicalId, claim);
    }
  }

  // One fresh chart read per coin across the whole run: claims sharing a
  // cohort (the same member) compare against the same revised response.
  const revised = new Map<string, Cached<MarketChart>>();

  const outcomes: RevisionOutcome[] = [];
  for (const claim of claims) {
    const cohort = await deps.repos.cohorts.byCohortHash(claim.cohortHash);
    if (cohort === null) {
      // No frozen cohort to map claim → coins against; never invented.
      outcomes.push({ claimId: claim.claimId, status: "UNCHANGED" });
      continue;
    }

    const priorByCoin = await recordedChartHashes(claim.claimId, deps.repos);
    const findings: RevisionFinding[] = [];
    for (const coinId of cohort.issuerTokenIds) {
      const prior = priorByCoin.get(coinId);
      if (prior === undefined) continue; // no recorded original — nothing to compare
      let chart = revised.get(coinId);
      if (chart === undefined) {
        chart = await deps.client.marketChart(coinId);
        revised.set(coinId, chart);
      }
      if (chart.meta.responseHash === prior) continue;
      findings.push({
        coinId,
        priorResponseHash: prior,
        revisedResponseHash: chart.meta.responseHash,
        revisionPossibleBucketMs: revisionPossibleBuckets(chart.data.prices, deps.now().getTime()),
      });
    }
    if (findings.length === 0) {
      outcomes.push({ claimId: claim.claimId, status: "UNCHANGED" });
      continue;
    }

    // §9.4: a change already recorded with the same revised hashes is the
    // same load-bearing event — keep the durable record, and the old→new
    // version link inside it, untouched; never re-audit or re-evaluate.
    // The job re-fires every 6 h across the 48 h window, so the repeat is
    // the normal case, not an anomaly.
    const existing = await readRevisionRecord(claim.claimId, deps.repos);
    const unchangedSinceLastRun =
      existing !== null &&
      existing.findings.length === findings.length &&
      existing.findings.every(
        (finding, index) =>
          finding.coinId === findings[index]?.coinId &&
          finding.revisedResponseHash === findings[index]?.revisedResponseHash,
      );
    if (unchangedSinceLastRun) {
      outcomes.push({
        claimId: claim.claimId,
        status: REVISION_PENDING,
        newClaimId: existing.newClaimId,
        findings,
      });
      continue;
    }

    const isNewest = newestPerMember.get(claim.canonicalId)?.claimId === claim.claimId;
    const evaluation = isNewest ? await deps.evaluate(claim) : null;
    const at = nowIso();
    const record: RevisionRecord = {
      claimId: claim.claimId,
      status: REVISION_PENDING,
      newClaimId: evaluation?.claimId ?? null,
      findings,
      at,
    };
    await deps.repos.cache.put({
      key: revisionRecordKey(claim.claimId),
      payload: record,
      fetchedAt: at,
      asOf: at,
      cacheStatus: "LIVE",
      responseHash: createHash("sha256")
        .update(stableStringify(record))
        .digest("hex"),
    });
    await deps.repos.audits.append({
      actor: "claimflow-cron",
      action: "claim.revision_pending",
      entityType: "claim",
      entityId: claim.claimId,
      at,
      beforeHash: claim.claimId,
      afterHash: evaluation?.claimId ?? null,
    });
    outcomes.push({
      claimId: claim.claimId,
      status: REVISION_PENDING,
      newClaimId: record.newClaimId,
      findings,
    });
  }
  return outcomes;
}

/** The recorded market_chart response hashes of one claim's §4.5 manifest. */
async function recordedChartHashes(
  claimId: string,
  repos: Repos,
): Promise<Map<string, string>> {
  const manifest = await repos.sourceCalls.byClaimId(claimId);
  const byCoin = new Map<string, string>();
  for (const call of manifest) {
    if (call.endpoint !== "/coins/{id}/market_chart") continue;
    const coinId = call.sanitizedParams["coinId"];
    if (typeof coinId === "string") byCoin.set(coinId, call.responseHash);
  }
  return byCoin;
}

/** Distinct bucket timestamps of the revised chart inside the 48 h window. */
function revisionPossibleBuckets(
  prices: [number, number][],
  nowMs: number,
): number[] {
  const cutoff = nowMs - REVISION_WINDOW_MS;
  return [...new Set(prices.filter(([ts]) => ts >= cutoff).map(([ts]) => bucketOf(ts)))].sort(
    (a, b) => a - b,
  );
}
