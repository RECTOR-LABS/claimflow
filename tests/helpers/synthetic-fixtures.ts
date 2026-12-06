import { createHash } from "node:crypto";
import { FORMULA_VERSION, freezeCohort } from "@/lib/cohort/freeze";
import type { ClaimCandidate } from "@/lib/pipeline/evaluate";
import type { EvidenceBundleInput } from "@/lib/evidence/bundle";
import { evidenceGrade } from "@/lib/formula/grade";
import { cumulativeReturns, divergenceAgainstPeers } from "@/lib/formula/median";
import {
  buildBuckets,
  HOUR_MS,
  type BucketSeries,
  type PricePoint,
} from "@/lib/formula/path";
import { excessDivergence, robustBaseline, robustScore } from "@/lib/formula/score";
import { applyGates, type GateInput } from "@/lib/pipeline/gates";
import { renderClaimSentence } from "@/lib/prose/templates";
import type {
  ClaimInsert,
  CohortInsert,
  IssuerInsert,
  SourceCall,
} from "@/lib/repositories/types";
import type { MintCheck } from "@/lib/solana";

// Synthetic seed fixtures (plan Task 36, SPEC-BE §13.1, PRD §11): the demo
// edition's offline cohort and claim data. Deterministic prices, fixed
// stamps, visibly synthetic names — nothing here ever touches a live
// provider, and nothing here is ever presented as observed market data
// (the bundle carries `_meta.synthetic`, the embed renders the watermark).

export const SEED_CLAIM_ID = "seed-demo-001";
export const SEED_CANONICAL_ID = "synthetic-gold";

/** The `_meta` slot the seed pins into its evidence bundle. */
export const SYNTHETIC_META = {
  synthetic: true,
  label: "synthetic demonstration data — never observed market data",
} as const;

const HOUR_COUNT = 168;
/** The pinned base hour: 2026-12-01 06:00 UTC; 168 hourly buckets end at
 * 2026-12-08 05:00 UTC (evidence grade B needs ≥ 100 complete buckets). */
export const SEED_BASE_HOUR = Date.parse("2026-12-01T06:00:00.000Z");
const LAST_BUCKET_MS = SEED_BASE_HOUR + (HOUR_COUNT - 1) * HOUR_MS;
const LAST_BUCKET_ISO = new Date(LAST_BUCKET_MS).toISOString();

const TARGET_ISSUER = "iss-synthetic-gold";
const TARGET_COIN = "coin-synthetic-gold";
const TARGET_MINT = "SyntGold111111111111111111111111111111111111";

type IssuerSpec = {
  issuerId: string;
  issuerName: string;
  coinId: string;
  solanaAddress: string | null;
  /** Per-bucket drift: the target dislocates, its peers hold flat paths. */
  drift: number;
  wiggleSeed: number;
};

const ISSUER_SPECS: IssuerSpec[] = [
  {
    issuerId: TARGET_ISSUER,
    issuerName: "Synthetic Gold Wrapper",
    coinId: TARGET_COIN,
    solanaAddress: TARGET_MINT,
    drift: 0.0002,
    wiggleSeed: 0,
  },
  {
    issuerId: "iss-synthetic-alpha",
    issuerName: "Synthetic Alpha Wrapper",
    coinId: "coin-synthetic-alpha",
    solanaAddress: null,
    drift: 0.0001,
    wiggleSeed: 1,
  },
  {
    issuerId: "iss-synthetic-beta",
    issuerName: "Synthetic Beta Wrapper",
    coinId: "coin-synthetic-beta",
    solanaAddress: null,
    drift: 0.00008,
    wiggleSeed: 2,
  },
  {
    issuerId: "iss-synthetic-gamma",
    issuerName: "Synthetic Gamma Wrapper",
    coinId: "coin-synthetic-gamma",
    solanaAddress: null,
    drift: 0.00012,
    wiggleSeed: 3,
  },
];

/** An issuer outside the freeze (terms not approved) — the bundle's
 * exclusions row mirrors what a real cohort freeze records. */
const EXCLUDED_ISSUER = "iss-synthetic-delta";

/** Deterministic per-issuer wiggle: small, signed, reproducible. */
function wiggle(seed: number, i: number): number {
  return (((i * 7 + seed * 13) % 5) - 2) * 0.0005;
}

/** Bucket price for `spec` at index `i` (0 = the pinned base hour); the
 * target's final bucket carries a +6% dislocation, its peers none. */
function priceAt(spec: IssuerSpec, i: number): number {
  const drift = 100 * (1 + spec.drift * i + wiggle(spec.wiggleSeed, i));
  const jump = spec.issuerId === TARGET_ISSUER && i === HOUR_COUNT - 1 ? 1.06 : 1;
  return drift * jump;
}

function syntheticSeries(): BucketSeries {
  const perIssuer = new Map<string, PricePoint[]>();
  for (const spec of ISSUER_SPECS) {
    perIssuer.set(
      spec.coinId,
      Array.from({ length: HOUR_COUNT }, (_, i) => ({
        coinId: spec.coinId,
        bucketMs: SEED_BASE_HOUR + i * HOUR_MS,
        priceUsd: priceAt(spec, i),
        sourceHash: sha256(`synthetic-chart:${spec.coinId}:${i}`),
      })),
    );
  }
  return buildBuckets(perIssuer);
}

/** SHA-256 hex over a fixed synthetic label — deterministic, honest bytes. */
function sha256(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

function sourceCallRow(overrides: {
  endpoint: string;
  sanitizedParams: Record<string, unknown>;
  requestId: string;
}): SourceCall {
  return {
    // The never-made discipline: no upstream was ever contacted for the
    // seed, so no manifest row may read as an observed fetch. The provider
    // names the fabrication outright, request ids carry the marker, rate
    // headers stay null (nothing was ever rate-limited), and 200/LIVE is
    // the only publishable shape (a STALE_CACHE manifest can never create
    // a live claim). Endpoints/params are kept so the row still documents
    // which call it stands in for.
    id: "00000000-0000-4000-8000-000000003601",
    provider: "synthetic-fixture",
    endpoint: overrides.endpoint,
    sanitizedParams: overrides.sanitizedParams,
    requestId: overrides.requestId,
    fetchedAt: LAST_BUCKET_ISO,
    httpStatus: 200,
    responseHash: sha256(`synthetic-never-made:${overrides.requestId}`),
    cacheStatus: "LIVE",
    rateHeaders: null,
    claimId: null,
  };
}

export type SyntheticSeed = {
  claim: ClaimCandidate;
  /** The claims-table row: `baseHour` is the pinned bucket's UTC hour of
   * day — the DB column is an int4 and the claim surfaces render
   * `${baseHour}:00 UTC`; the bundle keeps the full-precision epoch-ms pin. */
  claimRow: ClaimInsert;
  cohortRow: CohortInsert;
  issuerRows: IssuerInsert[];
  /** The evaluation context the real publisher builds the bundle from
   * (Task 13's `EvidenceBundleInput`, without the `_meta` slot — the seed
   * adds `SYNTHETIC_META` so it rides inside the canonical hash). */
  bundleInput: EvidenceBundleInput;
  /** The §9.1 gate inputs over the synthetic series — VERIFIED honestly. */
  gateInput: GateInput;
};

export function buildSyntheticSeed(): SyntheticSeed {
  const series = syntheticSeries();
  const returns = cumulativeReturns(series);
  const points = divergenceAgainstPeers(returns, TARGET_COIN);
  const divergences = points.map((point) => point.divergence);
  const { m, s } = robustBaseline(divergences);
  const d = divergences[divergences.length - 1];
  const z = robustScore(d, m, s);
  const excess = excessDivergence(d, m);
  const sign = d - m >= 0 ? ("positive" as const) : ("negative" as const);

  // Three same-sign snapshots ≥ 5 min apart, converging on the final
  // divergence — the §8 persistence evidence the gates read.
  const persistence = [
    { snapshotAt: "2026-12-07T22:46:00.000Z", divergence: 0.076 },
    { snapshotAt: "2026-12-07T22:52:00.000Z", divergence: 0.077 },
    { snapshotAt: "2026-12-07T22:58:00.000Z", divergence: 0.078 },
  ];

  const gateInput: GateInput = {
    z,
    excess,
    persistenceOk: true,
    venuesQualified: true,
    unitsVerified: true,
    corporateActionClear: true,
    bucketCount: HOUR_COUNT,
  };
  const gates = applyGates(gateInput);
  if (gates.status !== "VERIFIED") {
    throw new Error(
      `synthetic seed fixtures must pass the publication gates honestly; they resolve ${gates.status} (${gates.failedGate ?? "no gate"})`,
    );
  }

  // Grade B honestly: 4 issuers (< grade A's 5), 168 buckets, qualified
  // venue volume and quote difference within the grade-B thresholds.
  const grade = evidenceGrade({
    completeBuckets: HOUR_COUNT,
    issuerCount: ISSUER_SPECS.length,
    qualifiedVenueVolumeUsd: 120_000,
    quoteDifference: 0.004,
    tolerance: 0.01,
  });
  if (grade !== "B") {
    throw new Error(`synthetic seed fixtures resolve grade ${String(grade)}, expected B`);
  }

  // The underlying's display name is the canonical id by design: the seed
  // never writes a cached /rwas/list entry (the real pipeline owns that
  // cache), so every surface renders the honest fallback.
  const rwaName = SEED_CANONICAL_ID;
  const frozen = freezeCohort({
    canonicalId: SEED_CANONICAL_ID,
    targetIssuerId: TARGET_ISSUER,
    issuerIds: ISSUER_SPECS.map((spec) => spec.issuerId),
    baseHour: SEED_BASE_HOUR,
    formulaVersion: FORMULA_VERSION,
  });

  const claim: ClaimCandidate = {
    claimId: SEED_CLAIM_ID,
    canonicalId: SEED_CANONICAL_ID,
    issuerId: TARGET_ISSUER,
    issuerName: "Synthetic Gold Wrapper",
    rwaName,
    peerCount: ISSUER_SPECS.length - 1,
    formulaVersion: FORMULA_VERSION,
    cohortHash: frozen.cohortHash,
    baseHour: SEED_BASE_HOUR,
    asOf: LAST_BUCKET_ISO,
    completedAt: LAST_BUCKET_ISO,
    sign,
    currentDivergence: d,
    medianDivergence: m,
    mad: s,
    robustScore: z,
    persistenceCount: persistence.length,
    evidenceGrade: grade,
    status: "VERIFIED",
    counterarguments: [],
    claimSentence: renderClaimSentence({
      asOf: LAST_BUCKET_ISO,
      issuerName: "Synthetic Gold Wrapper",
      divergence: d,
      peerCount: ISSUER_SPECS.length - 1,
      rwaName,
      robustScore: z,
      persistenceCount: persistence.length,
    }),
  };

  const issuerRows: IssuerInsert[] = ISSUER_SPECS.map((spec) => ({
    id: spec.issuerId,
    name: spec.issuerName,
    termsUrl: "https://fixtures.example.com/synthetic-terms",
    termsReviewedAt: LAST_BUCKET_ISO,
    termsReviewStatus: "approved",
    reviewer: "synthetic seed fixtures",
    brandColor: null,
    darkBrandColor: null,
  }));

  const claimRow: ClaimInsert = {
    claimId: SEED_CLAIM_ID,
    canonicalId: claim.canonicalId,
    issuerId: claim.issuerId,
    formulaVersion: claim.formulaVersion,
    cohortHash: claim.cohortHash,
    // The claims table stores the hour of day (int4); the bundle keeps the
    // epoch-ms pin. The claim surfaces render `${baseHour}:00 UTC`.
    baseHour: new Date(SEED_BASE_HOUR).getUTCHours(),
    asOf: claim.asOf,
    completedAt: claim.completedAt,
    sign: claim.sign,
    currentDivergence: claim.currentDivergence,
    medianDivergence: claim.medianDivergence,
    mad: claim.mad,
    robustScore: claim.robustScore,
    persistenceCount: claim.persistenceCount,
    evidenceGrade: claim.evidenceGrade,
    status: claim.status,
    counterarguments: claim.counterarguments,
  };

  const cohortRow: CohortInsert = {
    cohortHash: frozen.cohortHash,
    canonicalId: frozen.canonicalId,
    // The pipeline stores COIN ids in the cohort row (jobs.ts freeze writes
    // member.coinId; the frozen path, drift check, and revision scan all
    // read them as coin ids). The freeze itself pins issuer ids — that is
    // the cohortHash input and stays frozen.issuerIds above.
    issuerTokenIds: ISSUER_SPECS.map((spec) => spec.coinId).sort(),
    baseHour: new Date(SEED_BASE_HOUR).getUTCHours(),
    formulaVersion: frozen.formulaVersion,
    createdAt: new Date(SEED_BASE_HOUR).toISOString(),
    completeBucketCount: HOUR_COUNT,
  };

  // A $100 quote-only Jupiter order at the final price: inputAmount =
  // floor((100 / P) × 10^d) (decimals 6), tolerance τ = max(0.01, spread +
  // 0.005 + |priceImpact|/100) — no transaction is ever built or signed.
  const lastPrice = priceAt(ISSUER_SPECS[0], HOUR_COUNT - 1);
  const quoteCheck = {
    outUsdValue: 99.6,
    priceImpact: 0.0012,
    feeBps: 10,
    routePlanSummary: "2 hops",
    quoteFetchedAt: LAST_BUCKET_ISO,
    tolerance: 0.01,
    difference: 0.004,
  };

  const mintCheck: MintCheck = {
    mint: TARGET_MINT,
    ownerProgram: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
    decimals: 6,
    supplyRaw: "1000000000000",
    supplyUi: "1000000",
    accountSlot: 26_500_000,
    supplySlot: 26_500_001,
    rpcUrlLabel: "synthetic-fixture-rpc",
    status: "OK",
  };

  const corporateAction = [
    {
      id: "00000000-0000-4000-8000-000000003602",
      issuerId: TARGET_ISSUER,
      currentMultiplier: 1,
      pendingMultiplier: null,
      activationDateTime: null,
      sourceUrl: "https://fixtures.example.com/synthetic-corporate-action",
      fetchedAt: LAST_BUCKET_ISO,
      status: "OK",
      notes: "",
    },
  ];

  const sourceCalls: SourceCall[] = [
    // Every row stands in for a call that never happened (see
    // sourceCallRow) — the provider/id markers say so on inspection.
    sourceCallRow({
      endpoint: "/coins/{id}/market_chart",
      sanitizedParams: { id: TARGET_COIN, vs_currency: "usd", days: "7", interval: "hourly" },
      requestId: "synthetic-never-made-chart",
    }),
    sourceCallRow({
      endpoint: "/rwas/{id}/tickers",
      sanitizedParams: { rwaId: SEED_CANONICAL_ID, depth: true },
      requestId: "synthetic-never-made-tickers",
    }),
    sourceCallRow({
      endpoint: "/swap/v2/order",
      sanitizedParams: {
        inputMint: TARGET_MINT,
        outputMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        swapMode: "ExactIn",
        slippageBps: 50,
        inputAmount: Math.floor((100 / lastPrice) * 10 ** 6),
      },
      requestId: "synthetic-never-made-quote",
    }),
  ];

  const bundleInput: EvidenceBundleInput = {
    claim,
    cohort: {
      targetIssuerId: TARGET_ISSUER,
      issuerTokenIds: ISSUER_SPECS.map((spec) => ({
        coinId: spec.coinId,
        issuerId: spec.issuerId,
        ...(spec.solanaAddress === null
          ? {}
          : { solanaAddress: spec.solanaAddress }),
      })),
      exclusions: [{ issuerId: EXCLUDED_ISSUER, reason: "NOT_APPROVED" }],
    },
    series,
    persistence,
    sourceCalls,
    quoteCheck,
    mintCheck,
    corporateAction,
  };

  return { claim, claimRow, cohortRow, issuerRows, bundleInput, gateInput };
}
