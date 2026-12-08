import { randomUUID } from "node:crypto";
import {
  assertStatusPair,
  assertWatchlistEntry,
  LEASE_MAX_WAIT_MS,
  LEASE_POLL_MS,
  LEASE_RENEW_DIVISOR,
  nowIso,
  SingleFlightBusyError,
  type AuditEvent,
  type AuditEventInsert,
  type CacheEntry,
  type Claim,
  type ClaimInsert,
  type Cohort,
  type CohortInsert,
  type CorporateActionCheck,
  type CorporateActionCheckInsert,
  type ClaimEdition,
  type ClaimEditionInsert,
  type Edition,
  type EditionInsert,
  type EvidenceBundle,
  type EvidenceBundleInsert,
  type Issuer,
  type IssuerInsert,
  type IssuerToken,
  type IssuerTokenInsert,
  type OriginalityScore,
  type PersistenceSnapshot,
  type Publication,
  type PublicationInsert,
  type Repos,
  type SourceCall,
  type SourceCallInsert,
  type UsageCountArgs,
  type UsageRow,
  type WatchlistEntry,
  type WatchlistRepo,
} from "./types";

// The in-process twin of the drizzle repositories: the identical contract
// over plain Maps, so the contract test suite (and every offline test in
// this repo) exercises the exact interface production serves from Neon.
// Rows are cloned at every boundary — a caller can never mutate stored
// state by holding a reference, matching the value semantics of a database.

function clone<T>(value: T): T {
  return structuredClone(value);
}

const DAY_MS = 86_400_000;

/** Stored watchlist state: the entry plus the write-time stamp. */
type StoredWatchlistRow = WatchlistEntry & { updatedAt: string };

/** The caller-facing shape: the row contract, without storage internals. */
function toWatchlistRow(stored: StoredWatchlistRow): WatchlistEntry {
  const row: WatchlistEntry = {
    rwaId: stored.rwaId,
    slot: stored.slot,
    status: stored.status,
  };
  if (stored.blockedReason !== undefined) {
    row.blockedReason = stored.blockedReason;
  }
  if (stored.lastCycleAt !== undefined) {
    row.lastCycleAt = stored.lastCycleAt;
  }
  if (stored.candidateZ !== undefined) {
    row.candidateZ = stored.candidateZ;
  }
  return row;
}

export function createMemoryRepos(): Repos {
  const watchlist = new Map<string, StoredWatchlistRow>();
  const cohortsByHash = new Map<string, CohortInsert>();
  const claimsById = new Map<string, Claim>();
  const publicationsById = new Map<string, Publication>();
  const editionsByWeek = new Map<string, EditionInsert>();
  const audits: AuditEvent[] = [];
  const cacheEntries = new Map<string, CacheEntry>();
  const usage: UsageRow[] = [];
  const sourceCallRows: SourceCall[] = [];
  const bundles: EvidenceBundle[] = [];
  const pathsByCohort = new Map<string, PersistenceSnapshot[]>();
  const issuersById = new Map<string, IssuerInsert>();
  const issuerTokensByCoinId = new Map<string, IssuerTokenInsert>();
  const actionChecksByIssuer = new Map<string, CorporateActionCheck[]>();
  const claimEditionsByClaimId = new Map<string, ClaimEdition[]>();

  const watchlistRepo: WatchlistRepo = {
    async upsert(entry) {
      assertWatchlistEntry(entry);
      watchlist.set(entry.rwaId, { ...clone(entry), updatedAt: nowIso() });
    },
    async all() {
      const rows = [...watchlist.values()].sort((a, b) => a.slot - b.slot);
      return rows.map(toWatchlistRow);
    },
    async setStatus(rwaId, status, blockedReason, at, candidateZ) {
      assertStatusPair(status, blockedReason);
      const existing = watchlist.get(rwaId);
      if (existing === undefined) {
        throw new Error(`no watchlist row for ${rwaId}`);
      }
      existing.status = status;
      existing.blockedReason = blockedReason;
      if (at !== undefined) existing.lastCycleAt = at;
      if (candidateZ === undefined) delete existing.candidateZ;
      else existing.candidateZ = candidateZ;
      existing.updatedAt = nowIso();
    },
    async remove(rwaId) {
      watchlist.delete(rwaId);
    },
  };

  const cohortsRepo = {
    async put(cohort: CohortInsert) {
      cohortsByHash.set(cohort.cohortHash, clone(cohort));
    },
    async byCohortHash(cohortHash: string) {
      const row = cohortsByHash.get(cohortHash);
      return row === undefined ? null : (clone(row) as Cohort);
    },
    async latestByCanonicalId(canonicalId: string) {
      let latest: CohortInsert | undefined;
      for (const row of cohortsByHash.values()) {
        if (
          row.canonicalId === canonicalId &&
          (latest === undefined || row.createdAt > latest.createdAt)
        ) {
          latest = row;
        }
      }
      return latest === undefined ? null : (clone(latest) as Cohort);
    },
  } satisfies Repos["cohorts"];

  const claimsRepo = {
    async insert(candidate: ClaimInsert) {
      // Mirrors the drizzle twin's ON CONFLICT DO NOTHING on the claimId
      // PK: first row wins, so offline tests exercise the production
      // semantics — a same-window rerun never rewrites the stored row.
      if (!claimsById.has(candidate.claimId)) {
        claimsById.set(candidate.claimId, clone(candidate as Claim));
      }
    },
    async byId(claimId: string) {
      const row = claimsById.get(claimId);
      return row === undefined ? null : clone(row);
    },
    async recent(completedAfter: string) {
      return [...claimsById.values()]
        .filter((row) => row.completedAt >= completedAfter)
        .sort(
          (a, b) =>
            a.completedAt.localeCompare(b.completedAt) ||
            a.claimId.localeCompare(b.claimId),
        )
        .map(clone);
    },
  } satisfies Repos["claims"];

  const publicationsRepo = {
    async insert(publication: PublicationInsert) {
      const { id, ...rest } = publication;
      const row: Publication = { ...rest, id: id ?? randomUUID() };
      publicationsById.set(row.id, clone(row));
    },
    async latestByClaimId(claimId: string) {
      let latest: Publication | undefined;
      for (const row of publicationsById.values()) {
        if (
          row.claimId === claimId &&
          (latest === undefined || row.version > latest.version)
        ) {
          latest = row;
        }
      }
      return latest === undefined ? null : clone(latest);
    },
  } satisfies Repos["publications"];

  const editionsRepo = {
    async upsert(edition: EditionInsert) {
      editionsByWeek.set(edition.weekStart, clone(edition));
    },
    async byWeek(weekStart: string) {
      const row = editionsByWeek.get(weekStart);
      return row === undefined ? null : (clone(row) as Edition);
    },
  } satisfies Repos["editions"];

  const auditsRepo = {
    async append(event: AuditEventInsert) {
      const { id, ...rest } = event;
      audits.push(
        clone({
          ...rest,
          beforeHash: rest.beforeHash ?? null,
          afterHash: rest.afterHash ?? null,
          id: id ?? randomUUID(),
        }),
      );
    },
  } satisfies Repos["audits"];

  const originalityByClaimId = new Map<string, OriginalityScore>();
  const originalityRepo = {
    async put(score: OriginalityScore) {
      originalityByClaimId.set(score.claimId, clone(score));
    },
    async byClaimId(claimId: string) {
      const row = originalityByClaimId.get(claimId);
      return row === undefined ? null : clone(row);
    },
  } satisfies Repos["originality"];

  const cacheRepo = {
    async get(key: string) {
      const entry = cacheEntries.get(key);
      return entry === undefined ? null : clone(entry);
    },
    async put(entry: CacheEntry) {
      cacheEntries.set(entry.key, clone(entry));
    },
    async delete(key: string) {
      cacheEntries.delete(key);
    },
  } satisfies Repos["cache"];

  const usageRepo = {
    async count(args: UsageCountArgs) {
      usage.push({
        id: randomUUID(),
        cycleId: args.cycleId,
        rwaId: args.rwaId ?? null,
        provider: args.provider,
        endpoint: args.endpoint,
        ok: args.ok,
        at: args.at ?? nowIso(),
      });
    },
    async since(cycleId: string) {
      return usage
        .filter((row) => row.cycleId === cycleId)
        .sort((a, b) => a.at.localeCompare(b.at))
        .map(clone);
    },
  } satisfies Repos["usage"];

  const sourceCallsRepo = {
    async append(call: SourceCallInsert) {
      const { id, ...rest } = call;
      sourceCallRows.push(
        clone({
          ...rest,
          rateHeaders: rest.rateHeaders ?? null,
          claimId: rest.claimId ?? null,
          id: id ?? randomUUID(),
        }),
      );
    },
    async nonPublicationOlderThan(days: number) {
      const cutoff = new Date(Date.now() - days * DAY_MS).toISOString();
      return sourceCallRows
        .filter((row) => row.claimId === null && row.fetchedAt < cutoff)
        .map(clone);
    },
    async deleteNonPublicationOlderThan(days: number) {
      const cutoff = new Date(Date.now() - days * DAY_MS).toISOString();
      let deleted = 0;
      for (let index = sourceCallRows.length - 1; index >= 0; index--) {
        const row = sourceCallRows[index]!;
        if (row.claimId !== null || row.fetchedAt >= cutoff) continue;
        sourceCallRows.splice(index, 1);
        deleted += 1;
      }
      return deleted;
    },
    async byClaimId(claimId: string) {
      return sourceCallRows.filter((row) => row.claimId === claimId).map(clone);
    },
  } satisfies Repos["sourceCalls"];

  const evidenceRepo = {
    async put(bundle: EvidenceBundleInsert) {
      const { id, ...rest } = bundle;
      bundles.push(
        clone({
          ...rest,
          previousBundleHash: rest.previousBundleHash ?? null,
          id: id ?? randomUUID(),
        }),
      );
    },
    async getByClaimId(claimId: string) {
      // The latest bundle by createdAt — the hash chain's head.
      let latest: EvidenceBundle | undefined;
      for (const row of bundles) {
        if (
          row.claimId === claimId &&
          (latest === undefined || row.createdAt > latest.createdAt)
        ) {
          latest = row;
        }
      }
      return latest === undefined ? null : clone(latest);
    },
  } satisfies Repos["evidence"];

  const pathsRepo = {
    async append(snapshot: PersistenceSnapshot) {
      const list = pathsByCohort.get(snapshot.cohortHash) ?? [];
      list.push(clone(snapshot));
      pathsByCohort.set(snapshot.cohortHash, list);
    },
    async last(n: number, cohortHash: string) {
      const list = pathsByCohort.get(cohortHash) ?? [];
      const ordered = [...list].sort((a, b) => a.at.localeCompare(b.at));
      return clone(ordered.slice(-n));
    },
  } satisfies Repos["paths"];

  const issuersRepo = {
    async put(issuer: IssuerInsert) {
      issuersById.set(issuer.id, clone(issuer));
    },
    async byId(id: string) {
      const row = issuersById.get(id);
      return row === undefined ? null : (clone(row) as Issuer);
    },
    async putToken(token: IssuerTokenInsert) {
      issuerTokensByCoinId.set(token.coinId, clone(token));
    },
    async tokensByCoinIds(coinIds: readonly string[]) {
      const rows: IssuerToken[] = [];
      for (const coinId of coinIds) {
        const row = issuerTokensByCoinId.get(coinId);
        if (row !== undefined) rows.push(clone(row) as IssuerToken);
      }
      return rows;
    },
  } satisfies Repos["issuers"];

  const corporateActionsRepo = {
    async put(check: CorporateActionCheckInsert) {
      const { id, ...rest } = check;
      const list = actionChecksByIssuer.get(check.issuerId) ?? [];
      list.push(
        clone({
          ...rest,
          currentMultiplier: rest.currentMultiplier ?? null,
          pendingMultiplier: rest.pendingMultiplier ?? null,
          activationDateTime: rest.activationDateTime ?? null,
          id: id ?? randomUUID(),
        }),
      );
      actionChecksByIssuer.set(check.issuerId, list);
    },
    async latestByIssuerId(issuerId: string) {
      const list = actionChecksByIssuer.get(issuerId) ?? [];
      let latest: CorporateActionCheck | undefined;
      for (const row of list) {
        if (latest === undefined || row.fetchedAt > latest.fetchedAt) latest = row;
      }
      return latest === undefined ? null : clone(latest);
    },
  } satisfies Repos["corporateActions"];

  const claimEditionsRepo = {
    async put(row: ClaimEditionInsert) {
      const { id, ...rest } = row;
      const list = claimEditionsByClaimId.get(row.claimId) ?? [];
      list.push(
        clone({
          ...rest,
          id: id ?? randomUUID(),
        }),
      );
      claimEditionsByClaimId.set(row.claimId, list);
    },
    async byClaimId(claimId: string) {
      // Oldest first (§7 contract, same key as the drizzle backend): the
      // linked publication's createdAt, then its version — insertion order
      // is not trusted.
      const list = claimEditionsByClaimId.get(claimId) ?? [];
      const ordered = [...list].sort((a, b) => {
        const pa = publicationsById.get(a.publicationId);
        const pb = publicationsById.get(b.publicationId);
        const byCreatedAt = (pa?.createdAt ?? "").localeCompare(pb?.createdAt ?? "");
        return byCreatedAt !== 0 ? byCreatedAt : (pa?.version ?? 0) - (pb?.version ?? 0);
      });
      return clone(ordered);
    },
  } satisfies Repos["claimEditions"];

  return {
    watchlist: watchlistRepo,
    cohorts: cohortsRepo,
    claims: claimsRepo,
    publications: publicationsRepo,
    editions: editionsRepo,
    originality: originalityRepo,
    audits: auditsRepo,
    cache: cacheRepo,
    usage: usageRepo,
    sourceCalls: sourceCallsRepo,
    evidence: evidenceRepo,
    paths: pathsRepo,
    issuers: issuersRepo,
    corporateActions: corporateActionsRepo,
    claimEditions: claimEditionsRepo,
  };
}

// ——— in-process single-flight lease ———

type LeaseEntry = { holder: string; expiresAt: number };

/**
 * One process-wide lease table: every memory repository set in this process
 * shares it, the way every drizzle repository set shares the Neon lease
 * table. Claim, takeover-after-expiry, renewal, and release semantics match
 * `withLease` in drizzle.ts exactly.
 */
const leases = new Map<string, LeaseEntry>();

function sleep(ms: number): Promise<void> {
  const { promise, resolve } = Promise.withResolvers<void>();
  setTimeout(resolve, ms);
  return promise;
}

/**
 * Run `fn` under a TTL lease named `key`. Concurrent callers wait up to
 * `maxWaitMs` (polling every `pollMs`) for the lease to be released or to
 * expire, then fail with {@link SingleFlightBusyError}. While `fn` runs,
 * the holder renews the lease every `ttlMs / LEASE_RENEW_DIVISOR`; a holder
 * that dies (or loses the lease to an expired takeover) stops renewing, and
 * release only ever removes the holder's own lease. `now` is injectable so
 * tests drive expiry without real time.
 */
export async function withLease<T>(
  key: string,
  ttlMs: number,
  fn: () => Promise<T>,
  opts: {
    maxWaitMs?: number;
    pollMs?: number;
    now?: () => number;
  } = {},
): Promise<T> {
  const now = opts.now ?? Date.now;
  const maxWaitMs = opts.maxWaitMs ?? LEASE_MAX_WAIT_MS;
  const pollMs = opts.pollMs ?? LEASE_POLL_MS;
  const holder = randomUUID();
  const deadline = now() + maxWaitMs;
  for (;;) {
    const entry = leases.get(key);
    // Check-and-set is synchronous: within one process, the claim is atomic.
    if (entry === undefined || entry.expiresAt <= now()) {
      leases.set(key, { holder, expiresAt: now() + ttlMs });
      break;
    }
    if (now() >= deadline) throw new SingleFlightBusyError(key);
    await sleep(pollMs);
  }
  const renewTimer = setInterval(
    () => {
      const entry = leases.get(key);
      if (entry?.holder !== holder) {
        // Lease lost (taken over after expiry): stop renewing.
        clearInterval(renewTimer);
        return;
      }
      entry.expiresAt = now() + ttlMs;
    },
    Math.max(1, Math.floor(ttlMs / LEASE_RENEW_DIVISOR)),
  );
  try {
    return await fn();
  } finally {
    clearInterval(renewTimer);
    const entry = leases.get(key);
    // A holder never deletes another holder's lease.
    if (entry !== undefined && entry.holder === holder) leases.delete(key);
  }
}
