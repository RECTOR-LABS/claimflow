import { z } from "zod";
import type { CacheStatus } from "@/lib/cg/cache-policy";
import { WATCHLIST_ROW_STATUSES } from "@/lib/db/schema";
import { STATUS_VALUES } from "@/lib/status";

// The public read API response contracts (plan Task 16, SPEC-BE §11.1) —
// the BE↔FE boundary consumed by every FE task from Task 19 on. Routes
// serve through these schemas: a response is parsed before it is sent, so
// the wire format is exactly this vocabulary and nothing else.

/** ISO-8601 UTC timestamps — the storage format app-side (schema.ts). */
const IsoDateTime = z.iso.datetime();

/** The closed §9.2 status taxonomy (src/lib/status.ts). */
export const StatusSchema = z.enum(STATUS_VALUES);

/** The watchlist row's own four-value state (SPEC-BE §3.5). */
export const RowStatusSchema = z.enum(WATCHLIST_ROW_STATUSES);

/** A row's blockedReason: a §9.2 value or the single cycle-budget value. */
export const BlockedReasonSchema = z.union([
  StatusSchema,
  z.literal("CYCLE_BUDGET_REACHED"),
]);

const SlotSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);

// ——— GET /api/watchlist ———

export const WatchlistResponseSchema = z.object({
  rows: z.array(
    z.object({
      rwaId: z.string(),
      slot: SlotSchema,
      status: RowStatusSchema,
      blockedReason: BlockedReasonSchema.optional(),
      lastCycleAt: IsoDateTime.optional(),
      candidateZ: z.number().optional(),
    }),
  ),
});

// ——— GET /api/rwas ———

const CacheStatusSchema = z.enum(["LIVE", "CACHED", "STALE_CACHE"] satisfies readonly CacheStatus[]);

export const RwasResponseSchema = z.object({
  /** The selectable canonical RWAs from the cached `/rwas/list` (24 h TTL). */
  rwas: z.array(
    z.object({
      id: z.string(),
      symbol: z.string(),
      name: z.string(),
      assetType: z.string(),
    }),
  ),
  /** §4.3 cache metadata — present only when a cached list exists. */
  fetchedAt: IsoDateTime.optional(),
  asOf: IsoDateTime.optional(),
  cacheStatus: CacheStatusSchema.optional(),
  responseHash: z.string().optional(),
});

// ——— GET /api/rwas/{id}/cohort ———

export const CohortFloorSchema = z.object({
  key: z.string(),
  label: z.string(),
  threshold: z.number(),
});

export const CohortResponseSchema = z.object({
  rwaId: z.string(),
  cohortHash: z.string(),
  baseHour: z.number().int(),
  formulaVersion: z.string(),
  createdAt: IsoDateTime,
  completeBucketCount: z.number().int(),
  /** The frozen membership: the pinned issuer token ids (sorted). */
  issuers: z.array(z.string()),
  /** Per-token networks (§7 `issuer_tokens`); a token with no stored row,
   * or one that genuinely carries no network, omits its `networks`. The
   * member is absent entirely when no token rows are stored. */
  networks: z
    .array(
      z.object({
        coinId: z.string(),
        networks: z
          .array(
            z.object({ network: z.string(), address: z.string() }),
          )
          .optional(),
      }),
    )
    .optional(),
  /** The data-quality floors the cohort is evaluated against. */
  floors: z.array(CohortFloorSchema),
  /** Exclusions recorded on the frozen cohort (per-claim exclusions live
   * in the evidence bundle — the frozen set contains only members). */
  exclusions: z.array(
    z.object({ issuerId: z.string(), reason: z.string() }),
  ),
});

// ——— GET /api/rwas/{id}/evaluation ———

export const EvaluationPathPointSchema = z.object({
  issuerId: z.string(),
  bucketMs: z.number(),
  cumulativeReturn: z.number(),
  peerMedianReturn: z.number(),
  divergence: z.number(),
});

export const EvaluationPersistenceEntrySchema = z.object({
  snapshotAt: IsoDateTime,
  divergence: z.number(),
  sign: z.enum(["positive", "negative"]),
});

export const EvaluationResponseSchema = z.object({
  rwaId: z.string(),
  /** The §9.2 status: the claim's status, the row's blockedReason, or the
   * honest NO_CLAIM / INSUFFICIENT_DATA fallback for the stored row state. */
  status: StatusSchema,
  claimId: z.string().optional(),
  cohortHash: z.string().optional(),
  asOf: IsoDateTime.optional(),
  /** The persisted per-snapshot path points (chart series). */
  pathPoints: z.array(EvaluationPathPointSchema),
  /** The last three persistence snapshots (tracker blocks). */
  persistence: z.array(EvaluationPersistenceEntrySchema),
  /** The chain classification over those snapshots. */
  persistenceStatus: z.object({
    count: z.number().int(),
    ok: z.boolean(),
    resetReason: z.enum(["MISSING", "STALE", "SIGN_CHANGE", "HASH_CHANGE"]).optional(),
  }),
  baseline: z
    .object({ medianDivergence: z.number(), mad: z.number() })
    .optional(),
  score: z
    .object({ robustScore: z.number(), excessDivergence: z.number() })
    .optional(),
  /** §9.1 gate outcome; `failedGate` is served only when it was recorded —
   * never invented for a row whose gate run was not persisted. */
  gate: z
    .object({ status: StatusSchema, failedGate: z.string().optional() })
    .optional(),
});

// ——— GET /api/claims/{claimId} ———

/** The card's §4 verification row inputs (Task 22): the independent-check
 * evidence composed from the claim's pinned evidence bundle — the quote
 * check's difference vs tolerance, the recorded RPC slots, the decimals
 * agreement, and the venue-data fetch instant. Omitted when no pinned
 * bundle carries the checks; never invented. */
export const ClaimVerificationSchema = z.object({
  quoteDifference: z.number(),
  quoteTolerance: z.number(),
  rpcSlots: z.array(z.number().int()).min(1),
  decimalsAgree: z.boolean(),
  /** The venue-data fetch instant the freshness age renders against. */
  venueDataAsOf: IsoDateTime,
});

export type ClaimVerification = z.infer<typeof ClaimVerificationSchema>;

export const ClaimResponseSchema = z.object({
  claimId: z.string(),
  canonicalId: z.string(),
  issuerId: z.string(),
  issuerName: z.string(),
  rwaName: z.string(),
  peerCount: z.number().int(),
  formulaVersion: z.string(),
  cohortHash: z.string(),
  baseHour: z.number().int(),
  asOf: IsoDateTime,
  completedAt: IsoDateTime,
  sign: z.enum(["positive", "negative"]),
  currentDivergence: z.number(),
  medianDivergence: z.number(),
  mad: z.number(),
  robustScore: z.number(),
  excessDivergence: z.number(),
  persistenceCount: z.number().int(),
  evidenceGrade: z.enum(["A", "B"]),
  status: StatusSchema,
  counterarguments: z.array(z.string()),
  /** The evaluation-rendered claim sentence (Task 12's pinned template,
   * re-rendered from the stored computed fields). */
  claimSentence: z.string(),
  /** The public pinned-bundle URL (middleware rewrites it onto the API). */
  evidenceUrl: z.string(),
  /** The §4 verification row inputs, composed from the pinned evidence
   * bundle; omitted when the bundle carries no recorded checks. */
  verification: ClaimVerificationSchema.optional(),
});

/** The claim card's payload (plan Task 22). */
export type ClaimPayload = z.infer<typeof ClaimResponseSchema>;

// ——— GET /api/evidence/{claimId} ———

/** `evidence-schema@1` on the wire (SPEC-BE §12, src/lib/evidence/bundle.ts).
 * The route serves the stored bundle verbatim; this contract is what the FE
 * validates before rendering, so the inspector never draws unvalidated data. */
const EvidenceSignSchema = z.enum(["positive", "negative"]);

const EvidencePersistenceEntrySchema = z.object({
  snapshotAt: IsoDateTime,
  divergence: z.number(),
  /** Math.sign of the divergence at snapshot time (−1, 0, 1 on the wire;
   * typed `number` to mirror `EvidencePersistenceSnapshot`). */
  sign: z.number(),
});

const EvidenceSourceCallSchema = z.object({
  provider: z.string(),
  endpoint: z.string(),
  sanitizedParams: z.record(z.string(), z.unknown()),
  requestId: z.string(),
  fetchedAt: IsoDateTime,
  httpStatus: z.number().int(),
  responseHash: z.string(),
  cacheStatus: CacheStatusSchema,
  rateHeaders: z.record(z.string(), z.string()).nullable(),
});

const EvidenceQuoteCheckSchema = z.object({
  outUsdValue: z.number(),
  priceImpact: z.number(),
  feeBps: z.number(),
  routePlanSummary: z.string(),
  quoteFetchedAt: IsoDateTime,
  tolerance: z.number(),
  difference: z.number(),
});

const EvidenceMintCheckSchema = z.object({
  mint: z.string(),
  ownerProgram: z.string().nullable(),
  decimals: z.number().nullable(),
  supplyRaw: z.string().nullable(),
  supplyUi: z.string().nullable(),
  accountSlot: z.number().nullable(),
  supplySlot: z.number().nullable(),
  rpcUrlLabel: z.string(),
  status: z.enum(["OK", "MINT_VERIFICATION_FAILED", "UNIT_UNVERIFIED"]),
});

const EvidenceCorporateActionSchema = z.object({
  issuerId: z.string(),
  currentMultiplier: z.number().nullable(),
  pendingMultiplier: z.number().nullable(),
  activationDateTime: z.string().nullable(),
  sourceUrl: z.string(),
  fetchedAt: IsoDateTime,
  status: z.string(),
  notes: z.string(),
});

export const EvidenceBundleResponseSchema = z.object({
  schemaVersion: z.literal("1"),
  bundleHash: z.string(),
  previousBundleHash: z.string().optional(),
  claim: z.object({
    claimId: z.string(),
    formulaVersion: z.string(),
    cohortHash: z.string(),
    baseHour: z.number(),
    asOf: IsoDateTime,
    completedAt: IsoDateTime,
    sign: EvidenceSignSchema,
  }),
  cohort: z.object({
    canonicalId: z.string(),
    targetIssuerId: z.string(),
    issuerTokenIds: z.array(
      z.object({
        coinId: z.string(),
        issuerId: z.string(),
        solanaAddress: z.string().optional(),
      }),
    ),
    exclusions: z.array(z.object({ issuerId: z.string(), reason: z.string() })),
  }),
  buckets: z.object({
    bucketMs: z.array(z.number()),
    prices: z.record(z.string(), z.array(z.number())),
  }),
  computed: z.object({
    currentDivergence: z.number(),
    medianDivergence: z.number(),
    mad: z.number(),
    robustScore: z.number(),
    excessDivergence: z.number(),
    persistence: z.array(EvidencePersistenceEntrySchema),
  }),
  sourceCalls: z.array(EvidenceSourceCallSchema),
  quoteCheck: EvidenceQuoteCheckSchema,
  mintCheck: EvidenceMintCheckSchema,
  corporateAction: z.array(EvidenceCorporateActionSchema),
  // The synthetic-data extension slot (Task 36): the one permitted extra
  // key on a stored bundle. Declared here so apiFetch consumers (evidence
  // inspector, editor claims page) keep the synthetic label instead of
  // silently stripping it — z.object drops unknown keys by default; the
  // embed route reads the slot out of this same parsed contract.
  _meta: z
    .object({ synthetic: z.boolean(), label: z.string().optional() })
    .optional(),
  revision: z
    .object({
      revisionPossibleBucketMs: z.array(z.number()),
      priorVersions: z.array(
        z.object({
          version: z.number(),
          bundleHash: z.string(),
          publishedAt: IsoDateTime,
        }),
      ),
    })
    .optional(),
});

/** The evidence inspector's payload (plan Task 31). */
export type EvidenceBundlePayload = z.infer<typeof EvidenceBundleResponseSchema>;

// ——— GET /api/publications/{claimId} ———

export const PublicationsResponseSchema = z.object({
  claimId: z.string(),
  /** The newest publication version, or null while nothing is published. */
  latest: z
    .object({
      id: z.string(),
      version: z.number().int(),
      createdAt: IsoDateTime,
      createdBy: z.string(),
      reviewStatus: z.string(),
      evidenceBundleHash: z.string(),
      embedKind: z.string(),
      /** The publication's canonical landing (the claim page). */
      canonicalUrl: z.string(),
    })
    .nullable(),
});

// ——— GET /api/editions/{week} ———

export const EditionClaimSchema = z.object({
  claimId: z.string(),
  cohortHash: z.string(),
  asOf: IsoDateTime,
  completedAt: IsoDateTime,
  sign: z.enum(["positive", "negative"]),
  currentDivergence: z.number(),
  robustScore: z.number(),
  persistenceCount: z.number().int(),
  evidenceGrade: z.enum(["A", "B"]),
  counterarguments: z.array(z.string()),
  claimSentence: z.string(),
  // The fields the prose module's weekly note substitutes (Task 33): the
  // stored candidate always carries them, and the note renderer fails
  // closed on "undefined" substitutions instead.
  rwaName: z.string(),
  peerCount: z.number().int(),
  baseHour: z.number().int(),
  medianDivergence: z.number(),
  mad: z.number(),
});

export const EditionDraftSchema = z.object({
  cycleId: z.string(),
  kind: z.enum(["claim", "no-claim"]),
  claim: EditionClaimSchema.nullable().optional(),
  rejections: z.array(
    z.object({ rwaId: z.string(), reason: BlockedReasonSchema }),
  ),
  /** The §9.5 selection rows, winner first (verbatim stored JSON). */
  selectedFrom: z.array(z.record(z.string(), z.unknown())).optional(),
});

export const EditionResponseSchema = z.object({
  weekStart: z.string(),
  weekEnd: z.string(),
  kind: z.enum(["claim", "no-claim"]),
  /** The structured claim/cycle JSON; the edition page renders Markdown
   * from it via the prose module (Task 33). */
  draft: EditionDraftSchema,
  /** The editor's stored prose — empty until the editor saves it. */
  bodyMarkdown: z.string(),
  reviewedBy: z.string().nullable(),
  reviewedAt: IsoDateTime.nullable(),
  publishedAt: IsoDateTime.nullable(),
  canonicalUrl: z.string().nullable(),
});

/** The edition page's payload (plan Task 33). */
export type EditionPayload = z.infer<typeof EditionResponseSchema>;

// ——— GET /api/key-usage ———

export const KeyUsageResponseSchema = z.object({
  /** Ledger counts by provider and endpoint. */
  calls: z.array(
    z.object({
      provider: z.string(),
      endpoint: z.string(),
      count: z.number().int(),
    }),
  ),
  /** `current_remaining_monthly_calls` from the latest `/key` poll; null
   * until the first poll has landed. */
  remaining: z.number().int().nullable(),
  /** The gate G8 planning projection (per cycle, raw 14 d, with the 50%
   * planning contingency). */
  projection: z.object({
    perCycle: z.number(),
    raw14d: z.number(),
    withContingency: z.number(),
  }),
});

// ——— GET /api/health/db ———

export const HealthResponseSchema = z.object({
  ok: z.literal(true),
  latencyMs: z.number(),
});
