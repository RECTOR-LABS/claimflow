import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, gte, inArray, isNull, lt, sql } from "drizzle-orm";
import { withColdStartRetry } from "../db";
import * as schema from "../db/schema";
import {
  assertStatusPair,
  assertWatchlistEntry,
  LEASE_MAX_WAIT_MS,
  LEASE_POLL_MS,
  LEASE_RENEW_DIVISOR,
  nowIso,
  SingleFlightBusyError,
  type CacheRepo,
  type ClaimRepo,
  type CohortRepo,
  type EditionRepo,
  type EvidenceRepo,
  type NeonDB,
  type PathPoint,
  type PathsRepo,
  type PublicationRepo,
  type Repos,
  type SourceCallRepo,
  type UsageRepo,
  type WatchlistEntry,
  type WatchlistRepo,
} from "./types";

// The Neon-backed repositories (drizzle over postgres-js). Every method is
// the contract twin of the memory implementation in memory.ts; watchlist
// writes pass the same fail-closed boundary, and `withLease` is a TTL lease
// row — never `pg_advisory_lock`, whose session-scoped unlock breaks under
// Neon's PgBouncer transaction pooling and whose session hold would keep a
// connection pinned across the evaluation's upstream HTTP calls.

const DAY_MS = 86_400_000;

function toWatchlistRow(row: {
  rwaId: string;
  slot: number;
  status: (typeof schema.watchlistEntries.$inferSelect)["status"];
  blockedReason: (typeof schema.watchlistEntries.$inferSelect)["blockedReason"];
  lastCycleAt: string | null;
  candidateZ: number | null;
}): WatchlistEntry {
  const entry: WatchlistEntry = {
    rwaId: row.rwaId,
    slot: row.slot as WatchlistEntry["slot"],
    status: row.status,
  };
  if (row.blockedReason !== null) entry.blockedReason = row.blockedReason;
  if (row.lastCycleAt !== null) entry.lastCycleAt = row.lastCycleAt;
  if (row.candidateZ !== null) entry.candidateZ = row.candidateZ;
  return entry;
}

export function createDrizzleRepos(db: NeonDB): Repos {
  const watchlist: WatchlistRepo = {
    async upsert(entry) {
      assertWatchlistEntry(entry);
      await db
        .insert(schema.watchlistEntries)
        .values({
          rwaId: entry.rwaId,
          slot: entry.slot,
          status: entry.status,
          blockedReason: entry.blockedReason ?? null,
          cohortHash: entry.cohortHash ?? null,
          lastCycleAt: entry.lastCycleAt ?? null,
          candidateZ: entry.candidateZ ?? null,
          updatedAt: nowIso(),
        })
        .onConflictDoUpdate({
          target: schema.watchlistEntries.rwaId,
          set: {
            slot: sql`excluded.slot`,
            status: sql`excluded.status`,
            blockedReason: sql`excluded.blocked_reason`,
            cohortHash: sql`excluded.cohort_hash`,
            lastCycleAt: sql`excluded.last_cycle_at`,
            candidateZ: sql`excluded.candidate_z`,
            updatedAt: sql`excluded.updated_at`,
          },
        });
    },
    async all() {
      const rows = await db
        .select()
        .from(schema.watchlistEntries)
        .orderBy(asc(schema.watchlistEntries.slot));
      return rows.map(toWatchlistRow);
    },
    async setStatus(rwaId, status, blockedReason, at, candidateZ) {
      assertStatusPair(status, blockedReason);
      const updated = await db
        .update(schema.watchlistEntries)
        .set({
          status,
          blockedReason: blockedReason ?? null,
          candidateZ: candidateZ ?? null,
          ...(at !== undefined ? { lastCycleAt: at } : {}),
          updatedAt: nowIso(),
        })
        .where(eq(schema.watchlistEntries.rwaId, rwaId))
        .returning({ rwaId: schema.watchlistEntries.rwaId });
      if (updated.length === 0) {
        throw new Error(`no watchlist row for ${rwaId}`);
      }
    },
    async remove(rwaId) {
      await db
        .delete(schema.watchlistEntries)
        .where(eq(schema.watchlistEntries.rwaId, rwaId));
    },
  };

  const cohorts: CohortRepo = {
    async put(cohort) {
      await db
        .insert(schema.cohorts)
        .values(cohort)
        .onConflictDoUpdate({
          target: schema.cohorts.cohortHash,
          set: {
            canonicalId: sql`excluded.canonical_id`,
            issuerTokenIds: sql`excluded.issuer_token_ids`,
            baseHour: sql`excluded.base_hour`,
            formulaVersion: sql`excluded.formula_version`,
            createdAt: sql`excluded.created_at`,
            completeBucketCount: sql`excluded.complete_bucket_count`,
          },
        });
    },
    async byCohortHash(cohortHash) {
      const [row] = await db
        .select()
        .from(schema.cohorts)
        .where(eq(schema.cohorts.cohortHash, cohortHash))
        .limit(1);
      return row ?? null;
    },
    async latestByCanonicalId(canonicalId) {
      const [row] = await db
        .select()
        .from(schema.cohorts)
        .where(eq(schema.cohorts.canonicalId, canonicalId))
        .orderBy(desc(schema.cohorts.createdAt))
        .limit(1);
      return row ?? null;
    },
  };

  const claims: ClaimRepo = {
    async insert(candidate) {
      // First row wins: claimId is deterministic per (rwaId, cohortHash,
      // bucket), so a same-window rerun lands here with an existing PK —
      // ON CONFLICT DO NOTHING keeps the stored row (§9.3: a claim is
      // never silently rewritten) and the rerun stays a clean no-op.
      await db
        .insert(schema.claims)
        .values(candidate)
        .onConflictDoNothing({ target: schema.claims.claimId });
    },
    async byId(claimId) {
      const [row] = await db
        .select()
        .from(schema.claims)
        .where(eq(schema.claims.claimId, claimId))
        .limit(1);
      return row ?? null;
    },
    async recent(completedAfter) {
      return db
        .select()
        .from(schema.claims)
        .where(gte(schema.claims.completedAt, completedAfter))
        .orderBy(asc(schema.claims.completedAt), asc(schema.claims.claimId));
    },
  };

  const publications: PublicationRepo = {
    async insert(publication) {
      await db.insert(schema.publications).values(publication);
    },
    async latestByClaimId(claimId) {
      const [row] = await db
        .select()
        .from(schema.publications)
        .where(eq(schema.publications.claimId, claimId))
        .orderBy(desc(schema.publications.version))
        .limit(1);
      return row ?? null;
    },
  };

  const editions: EditionRepo = {
    async upsert(edition) {
      await db
        .insert(schema.editions)
        .values(edition)
        .onConflictDoUpdate({
          target: schema.editions.weekStart,
          set: {
            weekEnd: sql`excluded.week_end`,
            claim: sql`excluded.claim`,
            rejection: sql`excluded.rejection`,
            selectedFrom: sql`excluded.selected_from`,
            reviewedBy: sql`excluded.reviewed_by`,
            reviewedAt: sql`excluded.reviewed_at`,
            publishedAt: sql`excluded.published_at`,
            bodyMarkdown: sql`excluded.body_markdown`,
            canonicalUrl: sql`excluded.canonical_url`,
          },
        });
    },
    async byWeek(weekStart) {
      const [row] = await db
        .select()
        .from(schema.editions)
        .where(eq(schema.editions.weekStart, weekStart))
        .limit(1);
      return row ?? null;
    },
  };

  // Append-only: no update, no delete (SPEC-BE §7 AuditEvent).
  const audits: Repos["audits"] = {
    async append(event) {
      await db.insert(schema.auditEvents).values(event);
    },
  };

  const originality: Repos["originality"] = {
    async put(score) {
      await db
        .insert(schema.originalityScores)
        .values(score)
        .onConflictDoUpdate({
          target: schema.originalityScores.claimId,
          set: {
            answers: sql`excluded.answers`,
            total: sql`excluded.total`,
          },
        });
    },
    async byClaimId(claimId) {
      const [row] = await db
        .select()
        .from(schema.originalityScores)
        .where(eq(schema.originalityScores.claimId, claimId))
        .limit(1);
      return row ?? null;
    },
  };

  const cache: CacheRepo = {
    async get(key) {
      const [row] = await db
        .select()
        .from(schema.providerCache)
        .where(eq(schema.providerCache.key, key))
        .limit(1);
      return row ?? null;
    },
    async put(entry) {
      await db
        .insert(schema.providerCache)
        .values(entry)
        .onConflictDoUpdate({
          target: schema.providerCache.key,
          set: {
            payload: sql`excluded.payload`,
            fetchedAt: sql`excluded.fetched_at`,
            asOf: sql`excluded.as_of`,
            cacheStatus: sql`excluded.cache_status`,
            responseHash: sql`excluded.response_hash`,
          },
        });
    },
    async delete(key) {
      await db.delete(schema.providerCache).where(eq(schema.providerCache.key, key));
    },
  };

  const usage: UsageRepo = {
    async count(args) {
      await db.insert(schema.usageEvents).values({
        cycleId: args.cycleId,
        rwaId: args.rwaId ?? null,
        provider: args.provider,
        endpoint: args.endpoint,
        ok: args.ok,
        at: args.at ?? nowIso(),
      });
    },
    async since(cycleId) {
      return db
        .select()
        .from(schema.usageEvents)
        .where(eq(schema.usageEvents.cycleId, cycleId))
        .orderBy(asc(schema.usageEvents.at));
    },
  };

  const sourceCalls: SourceCallRepo = {
    async append(call) {
      await db.insert(schema.sourceCalls).values(call);
    },
    async nonPublicationOlderThan(days) {
      const cutoff = new Date(Date.now() - days * DAY_MS).toISOString();
      return db
        .select()
        .from(schema.sourceCalls)
        .where(
          and(
            isNull(schema.sourceCalls.claimId),
            lt(schema.sourceCalls.fetchedAt, cutoff),
          ),
        )
        .orderBy(asc(schema.sourceCalls.fetchedAt));
    },
    async deleteNonPublicationOlderThan(days) {
      const cutoff = new Date(Date.now() - days * DAY_MS).toISOString();
      const removed = await db
        .delete(schema.sourceCalls)
        .where(
          and(
            isNull(schema.sourceCalls.claimId),
            lt(schema.sourceCalls.fetchedAt, cutoff),
          ),
        )
        .returning({ id: schema.sourceCalls.id });
      return removed.length;
    },
    async byClaimId(claimId) {
      return db
        .select()
        .from(schema.sourceCalls)
        .where(eq(schema.sourceCalls.claimId, claimId))
        .orderBy(asc(schema.sourceCalls.fetchedAt));
    },
  };

  const evidence: EvidenceRepo = {
    async put(bundle) {
      await db.insert(schema.evidenceBundles).values(bundle);
    },
    async getByClaimId(claimId) {
      const [row] = await db
        .select()
        .from(schema.evidenceBundles)
        .where(eq(schema.evidenceBundles.claimId, claimId))
        .orderBy(desc(schema.evidenceBundles.createdAt))
        .limit(1);
      return row ?? null;
    },
  };

  const paths: PathsRepo = {
    async append(snapshot) {
      if (snapshot.points.length === 0) return;
      await db.insert(schema.pathPoints).values(
        snapshot.points.map((point) => ({
          cohortHash: snapshot.cohortHash,
          snapshotAt: snapshot.at,
          issuerId: point.issuerId,
          bucketMs: point.bucketMs,
          cumulativeReturn: point.cumulativeReturn,
          peerMedianReturn: point.peerMedianReturn,
          divergence: point.divergence,
        })),
      );
    },
    async last(n, cohortHash) {
      const rows = await db
        .select()
        .from(schema.pathPoints)
        .where(eq(schema.pathPoints.cohortHash, cohortHash))
        .orderBy(asc(schema.pathPoints.snapshotAt));
      // Group by snapshot instant (rows arrive ascending in snapshotAt);
      // the tail of the distinct instants is the most recent n snapshots.
      const grouped = new Map<string, { at: string; points: PathPoint[] }>();
      for (const row of rows) {
        const snapshot = grouped.get(row.snapshotAt) ?? {
          at: row.snapshotAt,
          points: [],
        };
        snapshot.points.push({
          issuerId: row.issuerId,
          bucketMs: row.bucketMs,
          cumulativeReturn: row.cumulativeReturn,
          peerMedianReturn: row.peerMedianReturn,
          divergence: row.divergence,
        });
        grouped.set(row.snapshotAt, snapshot);
      }
      return [...grouped.values()]
        .map((snapshot) => ({
          cohortHash,
          at: snapshot.at,
          points: snapshot.points,
        }))
        .slice(-n);
    },
  };

  const issuers: Repos["issuers"] = {
    async put(issuer) {
      await db
        .insert(schema.issuers)
        .values(issuer)
        .onConflictDoUpdate({
          target: schema.issuers.id,
          set: {
            name: sql`excluded.name`,
            termsUrl: sql`excluded.terms_url`,
            termsReviewedAt: sql`excluded.terms_reviewed_at`,
            termsReviewStatus: sql`excluded.terms_review_status`,
            reviewer: sql`excluded.reviewer`,
            brandColor: sql`excluded.brand_color`,
            darkBrandColor: sql`excluded.dark_brand_color`,
          },
        });
    },
    async byId(id) {
      const [row] = await db
        .select()
        .from(schema.issuers)
        .where(eq(schema.issuers.id, id))
        .limit(1);
      return row ?? null;
    },
    async putToken(token) {
      await db
        .insert(schema.issuerTokens)
        .values(token)
        .onConflictDoUpdate({
          target: schema.issuerTokens.coinId,
          set: {
            issuerId: sql`excluded.issuer_id`,
            networks: sql`excluded.networks`,
            decimals: sql`excluded.decimals`,
            priceUnitStatus: sql`excluded.price_unit_status`,
            gtVerified: sql`excluded.gt_verified`,
          },
        });
    },
    async tokensByCoinIds(coinIds) {
      if (coinIds.length === 0) return [];
      return db
        .select()
        .from(schema.issuerTokens)
        .where(inArray(schema.issuerTokens.coinId, [...coinIds]));
    },
  };

  const corporateActions: Repos["corporateActions"] = {
    async put(check) {
      await db.insert(schema.corporateActionChecks).values(check);
    },
    async latestByIssuerId(issuerId) {
      const [row] = await db
        .select()
        .from(schema.corporateActionChecks)
        .where(eq(schema.corporateActionChecks.issuerId, issuerId))
        .orderBy(desc(schema.corporateActionChecks.fetchedAt))
        .limit(1);
      return row ?? null;
    },
  };

  const claimEditions: Repos["claimEditions"] = {
    async put(row) {
      await db.insert(schema.claimEditions).values(row);
    },
    async byClaimId(claimId) {
      const rows = await claimEditionsByClaimIdQuery(db, claimId);
      return rows.map((row) => row.edition);
    },
  };

  return {
    watchlist,
    cohorts,
    claims,
    publications,
    editions,
    originality,
    audits,
    cache,
    usage,
    sourceCalls,
    evidence,
    paths,
    issuers,
    corporateActions,
    claimEditions,
  };
}

/**
 * The `claimEditions.byClaimId` read: the claim's composition rows,
 * oldest first (§7 contract) — ordered by the LINKED publication's
 * `createdAt`, then its `version`.
 *
 * Cast of record: `publications.id` is a uuid column and
 * `claim_editions.publication_id` is text, and Postgres has no
 * `text = uuid` operator — the join therefore casts the uuid side to text
 * (`"publications"."id"::text`) so the comparison is homogeneous
 * `text = text`. Drizzle's TypeScript types accept either spelling, so
 * the generated SQL is pinned by the offline unit test on this builder
 * (tests/unit/publication.test.ts); a live-DB boundary check rides the
 * next boundary gate per the offline-test constraint.
 */
export function claimEditionsByClaimIdQuery(db: NeonDB, claimId: string) {
  return db
    .select({ edition: schema.claimEditions })
    .from(schema.claimEditions)
    .innerJoin(
      schema.publications,
      eq(schema.claimEditions.publicationId, sql`${schema.publications.id}::text`),
    )
    .where(eq(schema.claimEditions.claimId, claimId))
    .orderBy(asc(schema.publications.createdAt), asc(schema.publications.version));
}

function sleep(ms: number): Promise<void> {
  const { promise, resolve } = Promise.withResolvers<void>();
  setTimeout(resolve, ms);
  return promise;
}

/**
 * Run `fn` under a TTL lease named `key` in `singleflight_leases` — a lease
 * row, not `pg_advisory_lock`: session-scoped advisory locks break under
 * Neon's PgBouncer transaction pooling (the unlock can land on a different
 * session) and would hold a connection open across the evaluation's HTTP
 * calls. Every statement here is single-shot and parameter-bound, so it
 * runs fine in transaction pooling.
 *
 * The claim is an atomic `INSERT … ON CONFLICT (key) DO UPDATE … WHERE the
 * existing lease has expired RETURNING`: no row returned means a live lease
 * exists, and the caller polls every `pollMs` up to `maxWaitMs`, then fails
 * with {@link SingleFlightBusyError}. On completion or failure the holder
 * deletes only its own row, and while `fn` runs the holder renews the lease
 * every `ttlMs / LEASE_RENEW_DIVISOR`, so a worst-case retry schedule
 * (long Retry-After backoffs) cannot outlive the TTL. A crashed holder's
 * lease self-heals at expiry. Timestamps are the app's ISO-8601 UTC strings
 * (see schema.ts) — fixed-width, so lexicographic comparison in the WHERE
 * clause is chronological. `now` is injectable so tests drive expiry
 * without real time.
 */
export async function withLease<T>(
  db: NeonDB,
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
    const claimed = await db.execute(sql`
      INSERT INTO "singleflight_leases" ("key", "holder", "expires_at")
      VALUES (${key}, ${holder}, ${new Date(now() + ttlMs).toISOString()})
      ON CONFLICT ("key") DO UPDATE
      SET "holder" = ${holder}, "expires_at" = ${new Date(now() + ttlMs).toISOString()}
      WHERE "singleflight_leases"."expires_at" < ${new Date(now()).toISOString()}
      RETURNING "holder"
    `);
    if (claimed.length > 0) break;
    if (now() >= deadline) throw new SingleFlightBusyError(key);
    await sleep(pollMs);
  }
  const renewTimer = setInterval(
    () => {
      void withColdStartRetry(() =>
        db.execute(
          sql`
        UPDATE "singleflight_leases"
        SET "expires_at" = ${new Date(now() + ttlMs).toISOString()}
        WHERE "key" = ${key} AND "holder" = ${holder}
      `,
        ),
      )
        .then((renewed) => {
          // Row gone or taken over: the lease is provably lost — stop renewing.
          if (renewed.count === 0) {
            clearInterval(renewTimer);
          }
        })
        // A transient failure must not kill renewal: stopping here would let
        // the lease expire under a still-running fn and let another worker
        // into the critical section. The next TTL/2 tick retries; a lease we
        // genuinely cannot renew expires and self-heals for the next claimant.
        .catch(() => {});
    },
    Math.max(1, Math.floor(ttlMs / LEASE_RENEW_DIVISOR)),
  );
  try {
    return await fn();
  } finally {
    clearInterval(renewTimer);
    // Best-effort release: a failed delete self-heals at expiry, and the
    // holder-scoped WHERE means it can never drop another holder's lease.
    // fn's outcome must not be lost to a cleanup blip.
    await db
      .execute(
        sql`
        DELETE FROM "singleflight_leases"
        WHERE "key" = ${key} AND "holder" = ${holder}
      `,
      )
      .catch(() => {});
  }
}
