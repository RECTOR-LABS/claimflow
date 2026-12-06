import { createHash } from "node:crypto";
import type { BucketSeries } from "@/lib/formula/path";
import { excessDivergence } from "@/lib/formula/score";
import type { QuoteResult } from "@/lib/jupiter";
import type { ClaimCandidate } from "@/lib/pipeline/evaluate";
import type {
  CorporateActionCheck,
  SourceCall,
} from "@/lib/repositories/types";
import type { MintCheck } from "@/lib/solana";
import { stableStringify } from "@/lib/evidence/stable-stringify";

// Evidence bundle (SPEC-BE §12, plan Task 13): the versioned, hash-chained
// public recomputation contract. A bundle carries every load-bearing input
// required to recompute the claim — and nothing else: no raw bulk
// responses, no credentials, no presentation rounding. The canonical hash
// is SHA-256 over the bundle's `stableStringify` with the hash field
// itself excluded (self-reference) and every other field included (the
// `previousBundleHash` chain link is load-bearing content). Headline
// values are copied from the evaluation's `ClaimCandidate` — publication
// evidence is the pipeline's computed output; `recomputeHeadlines`
// (recompute.ts) is the independent check against it.

export const EVIDENCE_SCHEMA_VERSION = "1";

export type EvidenceIssuerToken = {
  coinId: string;
  issuerId: string;
  solanaAddress?: string;
};

export type EvidenceExclusion = { issuerId: string; reason: string };

export type EvidencePersistenceSnapshot = {
  snapshotAt: string;
  divergence: number;
  sign: number;
};

/** Sanitized, hash-bearing manifest row — row identity (`id`, `claimId`)
 * stays in the database; the bundle carries the call evidence itself. */
export type EvidenceSourceCall = {
  provider: string;
  endpoint: string;
  sanitizedParams: Record<string, unknown>;
  requestId: string;
  fetchedAt: string;
  httpStatus: number;
  responseHash: string;
  cacheStatus: SourceCall["cacheStatus"];
  rateHeaders: Record<string, string> | null;
};

/** The verified quote-only Jupiter check (SPEC-BE §12: tolerance,
 * difference, route summary, quoteFetchedAt). */
export type EvidenceQuoteCheck = Omit<Extract<QuoteResult, { ok: true }>, "ok">;

/** The mint check carrying both RPC slots; the failure narrative
 * (`reason`) stays out — a published claim's check is OK. */
export type EvidenceMintCheck = Omit<MintCheck, "reason">;

export type EvidenceCorporateAction = Omit<CorporateActionCheck, "id">;

export type EvidenceRevision = {
  /** Buckets where reconciliation found changed inputs (§12). */
  revisionPossibleBucketMs: number[];
  priorVersions: { version: number; bundleHash: string; publishedAt: string }[];
};

/** The `_meta` extension slot's shape — validated by the embed route's
 * `StoredBundleSchema` and rendered as the watermark when `synthetic`. */
export type EvidenceBundleMeta = { synthetic: boolean; label?: string };

export type EvidenceBundleV1 = {
  schemaVersion: typeof EVIDENCE_SCHEMA_VERSION;
  bundleHash: string;
  previousBundleHash?: string;
  claim: {
    claimId: string;
    formulaVersion: string;
    cohortHash: string;
    baseHour: number;
    asOf: string;
    completedAt: string;
    sign: ClaimCandidate["sign"];
  };
  cohort: {
    canonicalId: string;
    targetIssuerId: string;
    issuerTokenIds: EvidenceIssuerToken[];
    exclusions: EvidenceExclusion[];
  };
  /** Complete buckets only, full precision; `prices` is keyed by issuerId
   * (re-keyed from the pipeline's coinId keys via `cohort.issuerTokenIds`). */
  buckets: { bucketMs: number[]; prices: Record<string, number[]> };
  computed: {
    currentDivergence: number;
    medianDivergence: number;
    mad: number;
    robustScore: number;
    excessDivergence: number;
    persistence: EvidencePersistenceSnapshot[];
  };
  sourceCalls: EvidenceSourceCall[];
  quoteCheck: EvidenceQuoteCheck;
  mintCheck: EvidenceMintCheck;
  corporateAction: EvidenceCorporateAction[];
  revision?: EvidenceRevision;
  /** The non-schema extension slot (Task 36): `_meta` is the one permitted
   * extra key on a stored bundle. It rides inside the canonical hash
   * (load-bearing content, verified like every other field); a synthetic
   * label never presents itself as observed data (PRD §11). */
  _meta?: EvidenceBundleMeta;
};

/** A bundle without its own hash — the canonical-hash input, and what
 * `buildEvidenceBundle` assembles before stamping `bundleHash`. */
export type EvidenceBundleContent = Omit<EvidenceBundleV1, "bundleHash">;

export type EvidenceBundleInput = {
  claim: ClaimCandidate;
  cohort: {
    targetIssuerId: string;
    issuerTokenIds: readonly EvidenceIssuerToken[];
    exclusions: readonly EvidenceExclusion[];
  };
  /** The pipeline's complete-bucket series, keyed by coinId. */
  series: BucketSeries;
  /** The §8 persistence snapshots for this cohort (oldest first); each
   * `sign` is derived here from the stored baseline-signed divergence. */
  persistence: readonly { snapshotAt: string; divergence: number }[];
  /** The run's §4.5 manifest rows; `id`/`claimId` are stripped. */
  sourceCalls: readonly SourceCall[];
  quoteCheck: EvidenceQuoteCheck;
  mintCheck: MintCheck;
  corporateAction: readonly CorporateActionCheck[];
  revision?: EvidenceRevision;
  previousBundleHash?: string;
  /** The `_meta` extension slot (Task 36); omitted for ordinary bundles. */
  _meta?: EvidenceBundleMeta;
};

/** SHA-256 hex over the bundle's canonical serialization. Accepts a full
 * bundle too: its self-referential `bundleHash` field is dropped, so
 * verification hashes exactly the bytes publication hashed. */
export function canonicalBundleHash(bundle: EvidenceBundleContent): string {
  const content: Record<string, unknown> = Object.fromEntries(
    Object.entries(bundle).filter(([key]) => key !== "bundleHash"),
  );
  return createHash("sha256").update(stableStringify(content)).digest("hex");
}

/**
 * Assemble and stamp an `evidence-schema@1` bundle. Fails closed on a
 * cohort that cannot map its own price series: duplicate issuer or coin
 * ids, a target outside the mapping, a bucket carrying an unmapped or
 * missing price, a non-finite price, or a pinned baseHour absent from the
 * buckets (the bundle would be unverifiable by construction). Buckets are
 * emitted ascending by `bucketMs` whatever order the series holds.
 */
export function buildEvidenceBundle(
  input: EvidenceBundleInput,
): EvidenceBundleV1 {
  const byCoin = new Map<string, string>();
  for (const token of input.cohort.issuerTokenIds) {
    if (byCoin.has(token.coinId)) {
      throw new Error(
        `duplicate issuer token id: coinId ${token.coinId} appears twice`,
      );
    }
    if ([...byCoin.values()].includes(token.issuerId)) {
      throw new Error(
        `duplicate issuer token id: issuerId ${token.issuerId} appears twice`,
      );
    }
    byCoin.set(token.coinId, token.issuerId);
  }
  if (byCoin.size === 0) {
    throw new Error("an evidence bundle needs at least one issuer token");
  }
  if (
    !input.cohort.issuerTokenIds.some(
      (t) => t.issuerId === input.cohort.targetIssuerId,
    )
  ) {
    throw new Error(
      `target issuer ${input.cohort.targetIssuerId} is not in the cohort mapping`,
    );
  }
  if (input.claim.issuerId !== input.cohort.targetIssuerId) {
    throw new Error(
      `claim issuer ${input.claim.issuerId} does not match the bundle target ${input.cohort.targetIssuerId}`,
    );
  }

  const complete = [...input.series.complete].sort(
    (a, b) => a.bucketMs - b.bucketMs,
  );
  const bucketMs = complete.map((bucket) => bucket.bucketMs);
  if (!complete.some((bucket) => bucket.bucketMs === input.claim.baseHour)) {
    throw new RangeError(
      `no complete bucket at the pinned baseHour ${input.claim.baseHour} — the bundle could never be recomputed`,
    );
  }
  const prices: Record<string, number[]> = {};
  for (const token of input.cohort.issuerTokenIds) prices[token.issuerId] = [];
  for (const bucket of complete) {
    if (bucket.prices.size !== byCoin.size) {
      throw new Error(
        `complete bucket ${bucket.bucketMs} carries ${bucket.prices.size} prices for ${byCoin.size} issuers`,
      );
    }
    for (const [coinId, issuerId] of byCoin) {
      const priceUsd = bucket.prices.get(coinId);
      if (priceUsd === undefined) {
        throw new Error(
          `complete bucket ${bucket.bucketMs} has no price for ${coinId} (${issuerId})`,
        );
      }
      if (!Number.isFinite(priceUsd)) {
        throw new Error(
          `complete bucket ${bucket.bucketMs} carries a non-finite price for ${coinId} (${issuerId})`,
        );
      }
      prices[issuerId].push(priceUsd);
    }
  }

  const content: EvidenceBundleContent = {
    schemaVersion: EVIDENCE_SCHEMA_VERSION,
    claim: {
      claimId: input.claim.claimId,
      formulaVersion: input.claim.formulaVersion,
      cohortHash: input.claim.cohortHash,
      baseHour: input.claim.baseHour,
      asOf: input.claim.asOf,
      completedAt: input.claim.completedAt,
      sign: input.claim.sign,
    },
    cohort: {
      canonicalId: input.claim.canonicalId,
      targetIssuerId: input.cohort.targetIssuerId,
      issuerTokenIds: input.cohort.issuerTokenIds.map((token) => ({
        ...token,
      })),
      exclusions: input.cohort.exclusions.map((exclusion) => ({
        ...exclusion,
      })),
    },
    buckets: { bucketMs, prices },
    computed: {
      currentDivergence: input.claim.currentDivergence,
      medianDivergence: input.claim.medianDivergence,
      mad: input.claim.mad,
      robustScore: input.claim.robustScore,
      excessDivergence: excessDivergence(
        input.claim.currentDivergence,
        input.claim.medianDivergence,
      ),
      persistence: input.persistence.map((snapshot) => ({
        snapshotAt: snapshot.snapshotAt,
        divergence: snapshot.divergence,
        sign: Math.sign(snapshot.divergence),
      })),
    },
    sourceCalls: input.sourceCalls.map((call) => ({
      provider: call.provider,
      endpoint: call.endpoint,
      sanitizedParams: call.sanitizedParams,
      requestId: call.requestId,
      fetchedAt: call.fetchedAt,
      httpStatus: call.httpStatus,
      responseHash: call.responseHash,
      cacheStatus: call.cacheStatus,
      rateHeaders: call.rateHeaders ?? null,
    })),
    quoteCheck: { ...input.quoteCheck },
    mintCheck: {
      mint: input.mintCheck.mint,
      ownerProgram: input.mintCheck.ownerProgram,
      decimals: input.mintCheck.decimals,
      supplyRaw: input.mintCheck.supplyRaw,
      supplyUi: input.mintCheck.supplyUi,
      accountSlot: input.mintCheck.accountSlot,
      supplySlot: input.mintCheck.supplySlot,
      rpcUrlLabel: input.mintCheck.rpcUrlLabel,
      status: input.mintCheck.status,
    },
    corporateAction: input.corporateAction.map((check) => ({
      issuerId: check.issuerId,
      currentMultiplier: check.currentMultiplier,
      pendingMultiplier: check.pendingMultiplier,
      activationDateTime: check.activationDateTime,
      sourceUrl: check.sourceUrl,
      fetchedAt: check.fetchedAt,
      status: check.status,
      notes: check.notes,
    })),
  };
  if (input.previousBundleHash !== undefined) {
    content.previousBundleHash = input.previousBundleHash;
  }
  if (input.revision !== undefined) {
    content.revision = input.revision;
  }
  // Conditional spread: an absent slot must not land as `_meta: undefined`
  // — the canonical serialization would carry a key JSON round-trips away.
  if (input._meta !== undefined) {
    content._meta = { ...input._meta };
  }

  return { ...content, bundleHash: canonicalBundleHash(content) };
}
