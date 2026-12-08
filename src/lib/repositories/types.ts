import {
  STATUS_VALUES,
  type WatchlistRow,
  type WatchlistRowStatus,
} from "@/lib/status";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { getDb } from "../db";
import type * as schema from "../db/schema";
import { createDrizzleRepos } from "./drizzle";
import { createMemoryRepos } from "./memory";

// The repository contract (Plan Task 7). Every repository type is exported
// and spelled out here; `src/lib/repositories/memory.ts` and
// `…/drizzle.ts` implement the identical contract, so tests run the whole
// layer against `createRepos("memory")` while production serves it from
// Neon. Both implementations validate at the boundary: a watchlist row
// always carries its exact state (fail-closed, SPEC-BE §7), and every
// timestamp is an ISO-8601 UTC string generated app-side.

/** The drizzle instance every production repository serves from. */
export type NeonDB = PostgresJsDatabase<typeof schema>;

// ——— row types (mirrors of the §7 tables) ———

export type Claim = typeof schema.claims.$inferSelect;
export type ClaimInsert = typeof schema.claims.$inferInsert;
export type Publication = typeof schema.publications.$inferSelect;
export type PublicationInsert = typeof schema.publications.$inferInsert;
export type Edition = typeof schema.editions.$inferSelect;
export type EditionInsert = typeof schema.editions.$inferInsert;
/** The §11.2 originality rubric: five answers × 0–2 with the server-computed total. */
export type OriginalityScore = typeof schema.originalityScores.$inferSelect;
export type Cohort = typeof schema.cohorts.$inferSelect;
export type CohortInsert = typeof schema.cohorts.$inferInsert;
export type AuditEvent = typeof schema.auditEvents.$inferSelect;
export type AuditEventInsert = typeof schema.auditEvents.$inferInsert;
export type CacheEntry = typeof schema.providerCache.$inferSelect;
export type UsageRow = typeof schema.usageEvents.$inferSelect;
export type SourceCall = typeof schema.sourceCalls.$inferSelect;
export type SourceCallInsert = typeof schema.sourceCalls.$inferInsert;
export type EvidenceBundle = typeof schema.evidenceBundles.$inferSelect;
export type EvidenceBundleInsert = typeof schema.evidenceBundles.$inferInsert;
export type Issuer = typeof schema.issuers.$inferSelect;
export type IssuerInsert = typeof schema.issuers.$inferInsert;
export type IssuerToken = typeof schema.issuerTokens.$inferSelect;
export type IssuerTokenInsert = typeof schema.issuerTokens.$inferInsert;
export type CorporateActionCheck = typeof schema.corporateActionChecks.$inferSelect;
export type CorporateActionCheckInsert = typeof schema.corporateActionChecks.$inferInsert;
export type ClaimEdition = typeof schema.claimEditions.$inferSelect;
export type ClaimEditionInsert = typeof schema.claimEditions.$inferInsert;

/**
 * What a caller writes to the watchlist (SPEC-BE §7): a `WatchlistRow`
 * (exact state required) plus the cohort it is pinned to. `updatedAt` is
 * stamped by the repository at write time.
 */
export type WatchlistEntry = WatchlistRow & { cohortHash?: string };

/** One issuer's path values at one bucket (SPEC-BE §7 `PathPoint`). */
export type PathPoint = {
  issuerId: string;
  bucketMs: number;
  cumulativeReturn: number;
  peerMedianReturn: number;
  divergence: number;
};

/**
 * One persistence snapshot for a cohort: the divergence of the target
 * issuer against its peers at instant `at` (ISO-8601 UTC). Persistence
 * (SPEC-BE §9.2) needs ≥ 3 consecutive same-sign snapshots ≥ 5 min apart
 * on one cohortHash.
 */
export type PersistenceSnapshot = {
  cohortHash: string;
  at: string;
  points: PathPoint[];
};

export type UsageCountArgs = {
  cycleId: string;
  rwaId?: string;
  provider: string;
  endpoint: string;
  ok: boolean;
  /** Defaults to the current time when omitted. */
  at?: string;
};

// ——— repositories ———

export type WatchlistRepo = {
  /** Replace the row whole; the boundary rejects any stateless row. */
  upsert(entry: WatchlistEntry): Promise<void>;
  /** Every ratified row, in slot order. */
  all(): Promise<WatchlistRow[]>;
  /**
   * Set one row's exact state. `at`, when given, is recorded as the row's
   * `lastCycleAt`; a `blocked` state requires its `blockedReason`, and a
   * reason is only ever stored on a blocked row. `candidateZ` is written
   * when given and cleared otherwise — it surfaces only on a
   * `claim-detected` row.
   */
  setStatus(
    rwaId: string,
    status: WatchlistRowStatus,
    blockedReason?: WatchlistRow["blockedReason"],
    at?: string,
    candidateZ?: number,
  ): Promise<void>;
  /**
   * Drop one row outright. The reconcile (SPEC-BE §3.5) uses this to prune
   * rows whose `rwaId` is no longer in the ratified config — an orphaned
   * row must never outlive its slot. A no-op when the row is absent, so a
   * re-run is idempotent.
   */
  remove(rwaId: string): Promise<void>;
};

export type CohortRepo = {
  put(cohort: CohortInsert): Promise<void>;
  byCohortHash(cohortHash: string): Promise<Cohort | null>;
  latestByCanonicalId(canonicalId: string): Promise<Cohort | null>;
};

export type ClaimRepo = {
  insert(candidate: ClaimInsert): Promise<void>;
  byId(claimId: string): Promise<Claim | null>;
  /**
   * Claims completed at or after the cutoff instant (ISO-8601 UTC), oldest
   * first — the §9.4 revision scan's REVISION_POSSIBLE candidate set.
   */
  recent(completedAfter: string): Promise<Claim[]>;
};

export type PublicationRepo = {
  insert(publication: PublicationInsert): Promise<void>;
  latestByClaimId(claimId: string): Promise<Publication | null>;
};

export type EditionRepo = {
  upsert(edition: EditionInsert): Promise<void>;
  byWeek(weekStart: string): Promise<Edition | null>;
};

/** The §11.2 originality rubric, stored per claim (§7 `originality_scores`). */
export type OriginalityRepo = {
  /** Upsert the claim's score — the editor's latest assessment wins. */
  put(score: OriginalityScore): Promise<void>;
  byClaimId(claimId: string): Promise<OriginalityScore | null>;
};

/** Append-only: there is no update or delete, by design (§7 AuditEvent). */
export type AuditRepo = {
  append(event: AuditEventInsert): Promise<void>;
};

export type CacheRepo = {
  get(key: string): Promise<CacheEntry | null>;
  put(entry: CacheEntry): Promise<void>;
  /**
   * Drops one entry outright — the watchlist cycle's after-run `/key`
   * poll bypasses the 15-min TTL this way (§4.3: polled after each run).
   */
  delete(key: string): Promise<void>;
};

export type UsageRepo = {
  count(args: UsageCountArgs): Promise<void>;
  since(cycleId: string): Promise<UsageRow[]>;
};

export type SourceCallRepo = {
  append(call: SourceCallInsert): Promise<void>;
  /** Calls older than `days` not linked to a publication (retention). */
  nonPublicationOlderThan(days: number): Promise<SourceCall[]>;
  /**
   * Delete the calls {@link nonPublicationOlderThan} would return — the
   * retention job's only deletion path; publication-linked calls and audit
   * rows are never touched. Returns the number of rows deleted.
   */
  deleteNonPublicationOlderThan(days: number): Promise<number>;
  /** The §4.5 manifest of one run's claim (evidence bundles). */
  byClaimId(claimId: string): Promise<SourceCall[]>;
};

export type EvidenceRepo = {
  put(bundle: EvidenceBundleInsert): Promise<void>;
  /** The claim's latest bundle (the hash-chained head). */
  getByClaimId(claimId: string): Promise<EvidenceBundle | null>;
};

export type PathsRepo = {
  append(snapshot: PersistenceSnapshot): Promise<void>;
  /** The last `n` snapshots for a cohort, oldest first. */
  last(n: number, cohortHash: string): Promise<PersistenceSnapshot[]>;
};

/** Issuer reference data (§7): terms-review state read by the pipeline's
 * pre-freeze exclusion; written by the editor terms-review route. Token
 * rows carry the per-token networks the public cohort surface serves. */
export type IssuerRepo = {
  put(issuer: IssuerInsert): Promise<void>;
  byId(id: string): Promise<Issuer | null>;
  /** Store one issuer-token reference row (§7 `issuer_tokens`; upsert). */
  putToken(token: IssuerTokenInsert): Promise<void>;
  /** Token rows for these coin ids; a coin id with no row is absent. */
  tokensByCoinIds(coinIds: readonly string[]): Promise<IssuerToken[]>;
};

/** Corporate-action checks (§6, §7): the pipeline's suppression and
 * structural-break input; written by the discovery/multiplier probe. */
export type CorporateActionRepo = {
  put(check: CorporateActionCheckInsert): Promise<void>;
  latestByIssuerId(issuerId: string): Promise<CorporateActionCheck | null>;
};

/** The §7 `claim_editions` composition row: claim + publication + edition
 * + evidence bundle, the single judge-path output. Written by the
 * publication service; rows are never deleted or rewritten (a superseded
 * publication keeps its row — the link, not a tombstone). */
export type ClaimEditionsRepo = {
  put(row: ClaimEditionInsert): Promise<void>;
  /**
   * The claim's composition rows, oldest first — ordered by the linked
   * publication's `createdAt`, then its version (the composition row
   * carries no timestamp of its own, and row ids are random uuids).
   */
  byClaimId(claimId: string): Promise<ClaimEdition[]>;
};

export type Repos = {
  watchlist: WatchlistRepo;
  cohorts: CohortRepo;
  claims: ClaimRepo;
  publications: PublicationRepo;
  editions: EditionRepo;
  originality: OriginalityRepo;
  audits: AuditRepo;
  cache: CacheRepo;
  usage: UsageRepo;
  sourceCalls: SourceCallRepo;
  evidence: EvidenceRepo;
  paths: PathsRepo;
  issuers: IssuerRepo;
  corporateActions: CorporateActionRepo;
  claimEditions: ClaimEditionsRepo;
};

/**
 * Build the repository set for one backend. `"drizzle"` without a `db`
 * binds the shared runtime instance (`getDb()` over the pooled
 * `DATABASE_URL`).
 */
export function createRepos(kind: "memory" | "drizzle", db?: NeonDB): Repos {
  if (kind === "memory") return createMemoryRepos();
  return createDrizzleRepos(db ?? getDb());
}

// ——— single-flight lease contract ———

/** A waiter gives up after this long (Plan Task 7: maxWaitMs). */
export const LEASE_MAX_WAIT_MS = 60_000;

/** Poll interval while a live lease blocks the claim (drizzle: 2 s). */
export const LEASE_POLL_MS = 2_000;

/** The holder renews its lease every ttlMs / LEASE_RENEW_DIVISOR while fn runs. */
export const LEASE_RENEW_DIVISOR = 2;

/** Thrown when no lease could be claimed within the max wait. */
export class SingleFlightBusyError extends Error {
  readonly key: string;
  constructor(key: string) {
    super(`Single-flight lease busy after max wait: ${key}`);
    this.name = "SingleFlightBusyError";
    this.key = key;
  }
}

// ——— shared boundary helpers ———

/** The current time as an ISO-8601 UTC string (the storage timestamp format). */
export function nowIso(): string {
  return new Date().toISOString();
}

const BLOCKED_REASONS: readonly string[] = [
  ...STATUS_VALUES,
  "CYCLE_BUDGET_REACHED",
];

/**
 * The fail-closed state pair (SPEC-BE §3.5): a `blocked` state names its
 * reason, and a reason exists only on a `blocked` row.
 */
export function assertStatusPair(
  status: WatchlistRowStatus,
  blockedReason?: WatchlistRow["blockedReason"],
): void {
  if (blockedReason !== undefined) {
    if (status !== "blocked") {
      throw new TypeError(
        "blockedReason is stored only on a blocked watchlist row",
      );
    }
    if (!BLOCKED_REASONS.includes(blockedReason)) {
      throw new TypeError(
        `blockedReason must be a §9.2 status or CYCLE_BUDGET_REACHED, got ${JSON.stringify(blockedReason)}`,
      );
    }
  } else if (status === "blocked") {
    throw new TypeError(
      "a blocked watchlist row must name its blockedReason (fail-closed)",
    );
  }
}

/**
 * A row always names its exact state: no row is written without one, and
 * no state outside the four-value row enum passes the boundary.
 */
export function assertWatchlistEntry(entry: WatchlistEntry): void {
  if (entry.rwaId.length === 0) {
    throw new TypeError("watchlist row requires rwaId");
  }
  if (entry.slot !== 1 && entry.slot !== 2 && entry.slot !== 3) {
    throw new TypeError(
      `watchlist slot must be 1, 2, or 3, got ${JSON.stringify(entry.slot)}`,
    );
  }
  if (
    entry.status !== "monitoring" &&
    entry.status !== "no-claim" &&
    entry.status !== "claim-detected" &&
    entry.status !== "blocked"
  ) {
    throw new TypeError(
      `watchlist row status must be an exact state (monitoring | no-claim | claim-detected | blocked), got ${JSON.stringify(entry.status)}`,
    );
  }
  assertStatusPair(entry.status, entry.blockedReason);
}
