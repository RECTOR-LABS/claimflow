import { z } from "zod";
import {
  ClaimVerificationSchema,
  type ClaimPayload,
} from "@/lib/api/contracts";
import { RWAS_LIST_CACHE_KEY } from "@/lib/cg/client";
import { RwaListSchema } from "@/lib/cg/schemas";
import { excessDivergence } from "@/lib/formula/score";
import { renderClaimSentence } from "@/lib/prose/templates";
import type { Claim, Repos } from "@/lib/repositories/types";

// The claim card payload composed once (§11.1 GET /api/claims/{claimId},
// plan Task 16): the immutable computed fields exactly as stored, the
// evaluation-rendered claim sentence, and the public evidence-bundle URL.
// The claims API route and the embed route (Task 32) compose the identical
// payload from the same stored fields, so every claim surface string-matches
// every other (PRD §11: computed values immutable, prose template-only).

/**
 * Compose the public claim payload from the stored claim row and its
 * reference data (issuer, cohort, cached `/rwas/list`, pinned bundle).
 */
export async function composeClaimPayload(
  repos: Repos,
  claim: Claim,
): Promise<ClaimPayload> {
  const [issuer, cohort, rwasList, bundle] = await Promise.all([
    repos.issuers.byId(claim.issuerId),
    repos.cohorts.byCohortHash(claim.cohortHash),
    repos.cache.get(RWAS_LIST_CACHE_KEY),
    repos.evidence.getByClaimId(claim.claimId),
  ]);

  // Sentence inputs missing from the claims row, resolved from reference
  // data; the raw ids are the honest fallback when reference data has not
  // landed (the ids are themselves computed JSON, so the template still
  // substitutes real values).
  const issuerName = issuer?.name ?? claim.issuerId;
  const peerCount = Math.max(0, (cohort?.issuerTokenIds.length ?? 1) - 1);
  const rwaName = resolveRwaName(rwasList?.payload, claim.canonicalId);

  return {
    claimId: claim.claimId,
    canonicalId: claim.canonicalId,
    issuerId: claim.issuerId,
    issuerName,
    rwaName,
    peerCount,
    formulaVersion: claim.formulaVersion,
    cohortHash: claim.cohortHash,
    baseHour: claim.baseHour,
    asOf: claim.asOf,
    completedAt: claim.completedAt,
    sign: claim.sign,
    currentDivergence: claim.currentDivergence,
    medianDivergence: claim.medianDivergence,
    mad: claim.mad,
    robustScore: claim.robustScore,
    excessDivergence: excessDivergence(claim.currentDivergence, claim.medianDivergence),
    persistenceCount: claim.persistenceCount,
    evidenceGrade: claim.evidenceGrade,
    status: claim.status,
    counterarguments: claim.counterarguments,
    claimSentence: renderClaimSentence({
      asOf: claim.asOf,
      issuerName,
      divergence: claim.currentDivergence,
      peerCount,
      rwaName,
      robustScore: claim.robustScore,
      persistenceCount: claim.persistenceCount,
    }),
    // The public URL (§11.1); middleware rewrites the .json path onto the
    // API route that serves the pinned bundle (plan ADR row, Task 31).
    evidenceUrl: `/evidence/${claim.claimId}.json`,
    verification: composeVerification(bundle?.bundleJson),
  };
}

/**
 * The underlying's canonical name from the cached `/rwas/list` — a display
 * name only. A missing or malformed cached list falls back to the
 * canonicalId; the list never gates a claim's served data.
 */
function resolveRwaName(payload: unknown, canonicalId: string): string {
  const parsed = RwaListSchema.safeParse(payload);
  return parsed.success ? (parsed.data.find((row) => row.id === canonicalId)?.name ?? canonicalId) : canonicalId;
}

/** The bundle fields the verification row composes from (EvidenceBundleV1 §12). */
const BundleVerificationShape = z.object({
  quoteCheck: z.object({
    difference: z.number(),
    tolerance: z.number(),
  }),
  mintCheck: z.object({
    accountSlot: z.number().int().nullable(),
    supplySlot: z.number().int().nullable(),
    status: z.string(),
  }),
  sourceCalls: z.array(
    z.object({ endpoint: z.string(), fetchedAt: z.string() }),
  ),
});

/**
 * The §4 verification row inputs from the pinned evidence bundle — the
 * quote check's difference vs tolerance, the recorded RPC slots, the
 * decimals agreement (mint check OK), and the venue-ticker fetch instant.
 * Anything missing or malformed omits the whole object: the row fails
 * closed to its labeled unavailable state, never a partial invented value.
 */
function composeVerification(bundleJson: unknown) {
  const parsed = BundleVerificationShape.safeParse(bundleJson);
  if (!parsed.success) return undefined;
  const { quoteCheck, mintCheck, sourceCalls } = parsed.data;
  const rpcSlots = [mintCheck.accountSlot, mintCheck.supplySlot].filter(
    (slot): slot is number => slot !== null,
  );
  const tickers = sourceCalls.find((call) => call.endpoint.includes("/tickers"));
  if (rpcSlots.length === 0 || tickers === undefined) return undefined;
  const verification = ClaimVerificationSchema.safeParse({
    quoteDifference: quoteCheck.difference,
    quoteTolerance: quoteCheck.tolerance,
    rpcSlots,
    decimalsAgree: mintCheck.status === "OK",
    venueDataAsOf: tickers.fetchedAt,
  });
  return verification.success ? verification.data : undefined;
}
