import {
  bigint,
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { STATUS_VALUES, type WatchlistRowStatus } from "../status";

// The ClaimFlow data model (SPEC-BE §7). All timestamps are ISO-8601 UTC
// strings in `text` columns: every timestamp in the spec (fetchedAt, asOf,
// completedAt, …) is generated app-side as `toISOString()`, whose fixed
// format compares correctly lexicographically, and storing the string keeps
// round-trips byte-exact for the prose-template invariant (ADR-003).
//
// Referential integrity is enforced by the repositories, not by foreign-key
// constraints: the memory repositories (which back every test) have no
// constraint engine, and the two backends must uphold the identical
// contract. All float columns are double precision so values round-trip
// through Postgres without decimal-string conversion.

/** The §9.2 status values, closed and ordered (src/lib/status.ts). */
export const statusEnum = pgEnum("status", STATUS_VALUES);

/** The watchlist row's own four-value state (SPEC-BE §3.5). */
export const WATCHLIST_ROW_STATUSES = [
  "monitoring",
  "no-claim",
  "claim-detected",
  "blocked",
] as const satisfies readonly WatchlistRowStatus[];

export const watchlistRowStatusEnum = pgEnum(
  "watchlist_row_status",
  WATCHLIST_ROW_STATUSES,
);

/** The row's blockedReason: a §9.2 value or the single cycle-budget value. */
export const BLOCKED_REASONS = [
  ...STATUS_VALUES,
  "CYCLE_BUDGET_REACHED",
] as const;

export const blockedReasonEnum = pgEnum("blocked_reason", BLOCKED_REASONS);

export const cacheStatusEnum = pgEnum("cache_status", [
  "LIVE",
  "CACHED",
  "STALE_CACHE",
]);

export const claimSignEnum = pgEnum("claim_sign", ["positive", "negative"]);

export const evidenceGradeEnum = pgEnum("evidence_grade", ["A", "B"]);

export const canonicalRwas = pgTable("canonical_rwas", {
  id: text("id").primaryKey(),
  symbol: text("symbol").notNull(),
  name: text("name").notNull(),
  assetType: text("asset_type").notNull(),
});

export const watchlistEntries = pgTable("watchlist_entries", {
  rwaId: text("rwa_id").primaryKey(),
  slot: integer("slot").notNull(),
  cohortHash: text("cohort_hash"),
  status: watchlistRowStatusEnum("status").notNull(),
  blockedReason: blockedReasonEnum("blocked_reason"),
  lastCycleAt: text("last_cycle_at"),
  candidateZ: doublePrecision("candidate_z"),
  updatedAt: text("updated_at").notNull(),
});

export const issuers = pgTable("issuers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  termsUrl: text("terms_url").notNull(),
  termsReviewedAt: text("terms_reviewed_at"),
  termsReviewStatus: text("terms_review_status").notNull(),
  reviewer: text("reviewer").notNull(),
  brandColor: text("brand_color"),
  darkBrandColor: text("dark_brand_color"),
});

export const issuerTokens = pgTable("issuer_tokens", {
  coinId: text("coin_id").primaryKey(),
  issuerId: text("issuer_id").notNull(),
  networks: jsonb("networks")
    .$type<{ network: string; address: string }[]>()
    .notNull(),
  decimals: integer("decimals").notNull(),
  priceUnitStatus: text("price_unit_status").notNull(),
  gtVerified: boolean("gt_verified").notNull(),
});

export const corporateActionChecks = pgTable("corporate_action_checks", {
  id: uuid("id").defaultRandom().primaryKey(),
  issuerId: text("issuer_id").notNull(),
  currentMultiplier: doublePrecision("current_multiplier"),
  pendingMultiplier: doublePrecision("pending_multiplier"),
  activationDateTime: text("activation_date_time"),
  sourceUrl: text("source_url").notNull(),
  fetchedAt: text("fetched_at").notNull(),
  status: text("status").notNull(),
  notes: text("notes").notNull(),
});

export const cohorts = pgTable("cohorts", {
  cohortHash: text("cohort_hash").primaryKey(),
  canonicalId: text("canonical_id").notNull(),
  issuerTokenIds: jsonb("issuer_token_ids").$type<string[]>().notNull(),
  // The frozen §7.2 base hour in full epoch-ms precision (int4 overflows):
  // `mode: "number"` maps postgres's int8 string back to the JS number the
  // BucketSeries anchor requires (`bucketMs === baseHour`, path.ts/median.ts)
  // and the cohortHash recomputation reads (drift check, revisions scan).
  baseHour: bigint("base_hour", { mode: "number" }).notNull(),
  formulaVersion: text("formula_version").notNull(),
  createdAt: text("created_at").notNull(),
  completeBucketCount: integer("complete_bucket_count").notNull(),
});

export const sourceCalls = pgTable("source_calls", {
  id: uuid("id").defaultRandom().primaryKey(),
  provider: text("provider").notNull(),
  endpoint: text("endpoint").notNull(),
  sanitizedParams: jsonb("sanitized_params")
    .$type<Record<string, unknown>>()
    .notNull(),
  requestId: text("request_id").notNull(),
  fetchedAt: text("fetched_at").notNull(),
  httpStatus: integer("http_status").notNull(),
  responseHash: text("response_hash").notNull(),
  cacheStatus: cacheStatusEnum("cache_status").notNull(),
  rateHeaders: jsonb("rate_headers").$type<Record<string, string>>(),
  /** Set when the call feeds a published claim; retention spares those rows. */
  claimId: text("claim_id"),
});

export const pricePoints = pgTable(
  "price_points",
  {
    coinId: text("coin_id").notNull(),
    bucketMs: bigint("bucket_ms", { mode: "number" }).notNull(),
    priceUsd: doublePrecision("price_usd").notNull(),
    sourceHash: text("source_hash").notNull(),
  },
  (t) => [primaryKey({ columns: [t.coinId, t.bucketMs] })],
);

export const pathPoints = pgTable("path_points", {
  id: uuid("id").defaultRandom().primaryKey(),
  cohortHash: text("cohort_hash").notNull(),
  /** Snapshot timestamp (ISO-8601); persistence needs ≥ 5 min spacing. */
  snapshotAt: text("snapshot_at").notNull(),
  issuerId: text("issuer_id").notNull(),
  bucketMs: bigint("bucket_ms", { mode: "number" }).notNull(),
  cumulativeReturn: doublePrecision("cumulative_return").notNull(),
  peerMedianReturn: doublePrecision("peer_median_return").notNull(),
  divergence: doublePrecision("divergence").notNull(),
});

export const quoteChecks = pgTable("quote_checks", {
  id: uuid("id").defaultRandom().primaryKey(),
  inputMint: text("input_mint").notNull(),
  outputMint: text("output_mint").notNull(),
  /** Raw integer units as delivered by Jupiter — kept string-exact. */
  inAmount: text("in_amount").notNull(),
  outUsdValue: doublePrecision("out_usd_value").notNull(),
  priceImpact: doublePrecision("price_impact"),
  feeBps: integer("fee_bps"),
  routePlanSummary: text("route_plan_summary").notNull(),
  quoteFetchedAt: text("quote_fetched_at").notNull(),
  tolerance: doublePrecision("tolerance").notNull(),
  difference: doublePrecision("difference").notNull(),
  status: statusEnum("status").notNull(),
});

export const mintChecks = pgTable("mint_checks", {
  id: uuid("id").defaultRandom().primaryKey(),
  mint: text("mint").notNull(),
  ownerProgram: text("owner_program"),
  decimals: integer("decimals"),
  /** Raw u64 supply as a decimal string — exact beyond double precision. */
  supplyRaw: text("supply_raw"),
  supplyUi: doublePrecision("supply_ui"),
  rpcSlot: bigint("rpc_slot", { mode: "number" }).notNull(),
  rpcUrlLabel: text("rpc_url_label").notNull(),
  fetchedAt: text("fetched_at").notNull(),
  status: statusEnum("status").notNull(),
});

export const claims = pgTable("claims", {
  claimId: text("claim_id").primaryKey(),
  canonicalId: text("canonical_id").notNull(),
  issuerId: text("issuer_id").notNull(),
  formulaVersion: text("formula_version").notNull(),
  cohortHash: text("cohort_hash").notNull(),
  // Same epoch-ms bigint convention as cohorts.base_hour above: the claim's
  // pinned base hour must stay a JS number for the bundle anchor
  // (`bucketMs === baseHour`) to recompute.
  baseHour: bigint("base_hour", { mode: "number" }).notNull(),
  asOf: text("as_of").notNull(),
  completedAt: text("completed_at").notNull(),
  sign: claimSignEnum("sign").notNull(),
  currentDivergence: doublePrecision("current_divergence").notNull(),
  medianDivergence: doublePrecision("median_divergence").notNull(),
  mad: doublePrecision("mad").notNull(),
  robustScore: doublePrecision("robust_score").notNull(),
  persistenceCount: integer("persistence_count").notNull(),
  evidenceGrade: evidenceGradeEnum("evidence_grade").notNull(),
  status: statusEnum("status").notNull(),
  counterarguments: jsonb("counterarguments").$type<string[]>().notNull(),
});

export const publications = pgTable(
  "publications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    claimId: text("claim_id").notNull(),
    version: integer("version").notNull(),
    createdAt: text("created_at").notNull(),
    createdBy: text("created_by").notNull(),
    reviewStatus: text("review_status").notNull(),
    canonicalHtml: text("canonical_html").notNull(),
    evidenceBundleHash: text("evidence_bundle_hash").notNull(),
    embedKind: text("embed_kind").notNull(),
  },
  (t) => [unique("publications_claim_version_key").on(t.claimId, t.version)],
);

export const editions = pgTable("editions", {
  weekStart: text("week_start").primaryKey(),
  weekEnd: text("week_end").notNull(),
  claim: jsonb("claim"),
  rejection: jsonb("rejection"),
  selectedFrom: jsonb("selected_from")
    .$type<Record<string, unknown>[]>()
    .notNull(),
  reviewedBy: text("reviewed_by"),
  reviewedAt: text("reviewed_at"),
  publishedAt: text("published_at"),
  bodyMarkdown: text("body_markdown").notNull(),
  canonicalUrl: text("canonical_url"),
});

export const claimEditions = pgTable("claim_editions", {
  id: uuid("id").defaultRandom().primaryKey(),
  claimId: text("claim_id").notNull(),
  publicationId: text("publication_id").notNull(),
  editionId: text("edition_id").notNull(),
  evidenceBundleHash: text("evidence_bundle_hash").notNull(),
  canonicalUrl: text("canonical_url").notNull(),
});

/** Append-only: no repository method ever updates or deletes a row. */
export const auditEvents = pgTable("audit_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  actor: text("actor").notNull(),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  at: text("at").notNull(),
  beforeHash: text("before_hash"),
  afterHash: text("after_hash"),
});

export const providerCache = pgTable("provider_cache", {
  key: text("key").primaryKey(),
  payload: jsonb("payload").notNull(),
  fetchedAt: text("fetched_at").notNull(),
  asOf: text("as_of").notNull(),
  cacheStatus: cacheStatusEnum("cache_status").notNull(),
  responseHash: text("response_hash").notNull(),
});

export const usageEvents = pgTable("usage_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  cycleId: text("cycle_id").notNull(),
  rwaId: text("rwa_id"),
  provider: text("provider").notNull(),
  endpoint: text("endpoint").notNull(),
  ok: boolean("ok").notNull(),
  at: text("at").notNull(),
});

/** Five questions × 0–2; publish requires total ≥ 8 with no zero (§11.2). */
export const originalityScores = pgTable("originality_scores", {
  claimId: text("claim_id").primaryKey(),
  answers: jsonb("answers")
    .$type<[number, number, number, number, number]>()
    .notNull(),
  total: integer("total").notNull(),
});

export const evidenceBundles = pgTable("evidence_bundles", {
  id: uuid("id").defaultRandom().primaryKey(),
  claimId: text("claim_id").notNull(),
  bundleJson: jsonb("bundle_json").notNull(),
  bundleHash: text("bundle_hash").notNull(),
  previousBundleHash: text("previous_bundle_hash"),
  createdAt: text("created_at").notNull(),
});

/** TTL lease for single-flight (never pg_advisory_lock: PgBouncer pooling). */
export const singleflightLeases = pgTable("singleflight_leases", {
  key: text("key").primaryKey(),
  holder: uuid("holder").notNull(),
  expiresAt: text("expires_at").notNull(),
});
