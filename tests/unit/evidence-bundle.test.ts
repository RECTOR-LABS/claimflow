import { expect, it } from "vitest";
import {
  buildEvidenceBundle,
  canonicalBundleHash,
  EVIDENCE_SCHEMA_VERSION,
  type EvidenceBundleInput,
  type EvidenceBundleV1,
  type EvidenceRevision,
} from "@/lib/evidence/bundle";
import { recomputeHeadlines } from "@/lib/evidence/recompute";
import { stableStringify } from "@/lib/evidence/stable-stringify";
import {
  cumulativeReturns,
  divergenceAgainstPeers,
} from "@/lib/formula/median";
import {
  buildBuckets,
  type BucketSeries,
  type PricePoint,
} from "@/lib/formula/path";
import { robustBaseline, robustScore } from "@/lib/formula/score";
import type { ClaimCandidate } from "@/lib/pipeline/evaluate";
import type { SourceCall } from "@/lib/repositories/types";
import type { MintCheck } from "@/lib/solana";

// Known-answer fixture, visibly synthetic (SPEC-BE §13.1): four issuers,
// eight complete hourly buckets, the target dislocating at the last
// bucket while its three peers hold flat paths.

const HOUR_MS = 3_600_000;
const BASE = Date.parse("2026-12-01T00:00:00.000Z");
const COHORT_HASH = "cohorthash-fixture-001";
const TARGET_COIN = "coin-target";
const TARGET_ISSUER = "iss-target";

const ISSUER_TOKENS = [
  {
    coinId: TARGET_COIN,
    issuerId: TARGET_ISSUER,
    solanaAddress: "TgtM1111111111111111111111111111111111111",
  },
  { coinId: "coin-alpha", issuerId: "iss-alpha" },
  { coinId: "coin-beta", issuerId: "iss-beta" },
  { coinId: "coin-gamma", issuerId: "iss-gamma" },
] as const;

const PRICES: Record<string, number[]> = {
  [TARGET_COIN]: [40, 40.5, 41, 40.5, 41, 41.5, 42, 50],
  "coin-alpha": [100, 100.5, 101, 100.5, 101, 101.5, 102, 102],
  "coin-beta": [50, 50.25, 50, 50.5, 50.25, 50, 50.5, 50.25],
  "coin-gamma": [200, 199, 201, 200, 202, 201, 203, 202],
};

const PERSISTENCE = [
  { snapshotAt: "2026-12-01T06:46:00.000Z", divergence: 0.15 },
  { snapshotAt: "2026-12-01T06:52:00.000Z", divergence: 0.16 },
  { snapshotAt: "2026-12-01T06:58:00.000Z", divergence: 0.17 },
];

const QUOTE_CHECK = {
  outUsdValue: 49.9,
  priceImpact: 0.0012,
  feeBps: 10,
  routePlanSummary: "2 hops",
  quoteFetchedAt: "2026-12-01T07:00:00.000Z",
  tolerance: 0.05,
  difference: 0.002,
};

const MINT_CHECK: MintCheck = {
  mint: ISSUER_TOKENS[0].solanaAddress,
  ownerProgram: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
  decimals: 6,
  supplyRaw: "1000000000000",
  supplyUi: "1000000",
  accountSlot: 26_500_000,
  supplySlot: 26_500_001,
  rpcUrlLabel: "fixture-rpc",
  status: "OK",
};

const CORPORATE_ACTION = [
  {
    id: "00000000-0000-4000-8000-000000000002",
    issuerId: TARGET_ISSUER,
    currentMultiplier: 1,
    pendingMultiplier: null,
    activationDateTime: null,
    sourceUrl: "https://fixtures.example.com/corporate-action",
    fetchedAt: "2026-12-01T07:00:00.000Z",
    status: "OK",
    notes: "",
  },
];

function sourceCallRow(overrides?: Partial<SourceCall>): SourceCall {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    provider: "coingecko",
    endpoint: "/coins/{id}/market_chart",
    sanitizedParams: { id: TARGET_COIN, vs_currency: "usd", days: "7" },
    requestId: "req-fixture-001",
    fetchedAt: "2026-12-01T07:00:00.000Z",
    httpStatus: 200,
    responseHash: "sha256-fixture-response",
    cacheStatus: "LIVE",
    rateHeaders: { "x-ratelimit-remaining": "19" },
    claimId: null,
    ...overrides,
  };
}

function fixtureSeries() {
  const perIssuer = new Map<string, PricePoint[]>();
  for (const [coinId, prices] of Object.entries(PRICES)) {
    perIssuer.set(
      coinId,
      prices.map((priceUsd, i) => ({
        coinId,
        bucketMs: BASE + i * HOUR_MS,
        priceUsd,
        sourceHash: "sha256-fixture-chart",
      })),
    );
  }
  return buildBuckets(perIssuer);
}

function fixtureClaim(series: BucketSeries): ClaimCandidate {
  const returns = cumulativeReturns(series);
  const points = divergenceAgainstPeers(returns, TARGET_COIN);
  const divergences = points.map((point) => point.divergence);
  const { m, s } = robustBaseline(divergences);
  const d = divergences[divergences.length - 1];
  const z = robustScore(d, m, s);
  return {
    claimId: "claim_fixture-001",
    canonicalId: "rwa-fixture-001",
    issuerId: TARGET_ISSUER,
    issuerName: "Fixture Target Ltd",
    rwaName: "Fixture RWA",
    peerCount: 3,
    formulaVersion: "formula-fixture-1",
    cohortHash: COHORT_HASH,
    baseHour: BASE,
    asOf: "2026-12-01T07:00:00.000Z",
    completedAt: "2026-12-01T07:00:00.000Z",
    sign: d - m >= 0 ? "positive" : "negative",
    currentDivergence: d,
    medianDivergence: m,
    mad: s,
    robustScore: z,
    persistenceCount: 3,
    evidenceGrade: "B",
    status: "VERIFIED",
    counterarguments: [],
    claimSentence: "Fixture sentence.",
  };
}

function fixtureInput(): EvidenceBundleInput {
  const series = fixtureSeries();
  return {
    claim: fixtureClaim(series),
    cohort: {
      targetIssuerId: TARGET_ISSUER,
      issuerTokenIds: ISSUER_TOKENS.map((token) => ({ ...token })),
      exclusions: [{ issuerId: "iss-delta", reason: "NOT_APPROVED" }],
    },
    series,
    persistence: PERSISTENCE,
    sourceCalls: [
      sourceCallRow(),
      sourceCallRow({
        provider: "jupiter",
        endpoint: "/swap/v2/order",
        sanitizedParams: {
          inputMint: ISSUER_TOKENS[0].solanaAddress,
          outputMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
          swapMode: "ExactIn",
          slippageBps: 50,
        },
        requestId: "req-fixture-002",
        responseHash: "sha256-fixture-quote",
        claimId: null,
      }),
    ],
    quoteCheck: QUOTE_CHECK,
    mintCheck: MINT_CHECK,
    corporateAction: CORPORATE_ACTION,
  };
}

function buildFixtureBundle(): EvidenceBundleV1 {
  return buildEvidenceBundle(fixtureInput());
}

/** Reverse key order at every object level; arrays keep their order. */
function shuffleKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shuffleKeys);
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value).reverse();
    return Object.fromEntries(
      entries.map(([key, child]) => [key, shuffleKeys(child)]),
    );
  }
  return value;
}

const MINIMAL_KEYS = [
  "bundleHash",
  "buckets",
  "claim",
  "cohort",
  "computed",
  "corporateAction",
  "mintCheck",
  "quoteCheck",
  "schemaVersion",
  "sourceCalls",
].sort();

const FULL_KEYS = [...MINIMAL_KEYS, "previousBundleHash", "revision"].sort();

it("bundle carries exactly the schema@1 fields", () => {
  const bundle = buildFixtureBundle();
  expect(bundle.schemaVersion).toBe(EVIDENCE_SCHEMA_VERSION);
  expect(EVIDENCE_SCHEMA_VERSION).toBe("1");
  expect(Object.keys(bundle).sort()).toEqual(MINIMAL_KEYS);

  const revision: EvidenceRevision = {
    revisionPossibleBucketMs: [BASE + 7 * HOUR_MS],
    priorVersions: [
      {
        version: 1,
        bundleHash: "prev-bundle-hash",
        publishedAt: "2026-11-24T07:00:00.000Z",
      },
    ],
  };
  const full = buildEvidenceBundle({
    ...fixtureInput(),
    previousBundleHash: "prev-bundle-hash",
    revision,
  });
  expect(Object.keys(full).sort()).toEqual(FULL_KEYS);

  // The `_meta` extension slot (Task 36): the ONE permitted extra key on a
  // stored bundle. It rides inside the canonical hash — the stored hash
  // still verifies over the exact bytes (including a JSON round-trip, the
  // shape the DB holds) — and `schemaVersion` stays "1".
  const metaInput = {
    ...fixtureInput(),
    _meta: {
      synthetic: true,
      label: "synthetic demonstration data — never observed market data",
    },
  };
  const meta = buildEvidenceBundle(metaInput);
  expect(meta.schemaVersion).toBe(EVIDENCE_SCHEMA_VERSION);
  expect(Object.keys(meta).sort()).toEqual([...MINIMAL_KEYS, "_meta"].sort());
  expect(canonicalBundleHash(meta)).toBe(meta.bundleHash);
  expect(
    canonicalBundleHash(JSON.parse(JSON.stringify(meta)) as EvidenceBundleV1),
  ).toBe(meta.bundleHash);
  // Load-bearing content: labeling the bundle changes its hash.
  expect(meta.bundleHash).not.toBe(bundle.bundleHash);
  const fullWithMeta = buildEvidenceBundle({
    ...metaInput,
    previousBundleHash: "prev-bundle-hash",
    revision,
  });
  expect(Object.keys(fullWithMeta).sort()).toEqual([...FULL_KEYS, "_meta"].sort());
});

it("canonical hash is stable across key order", () => {
  const bundle = buildFixtureBundle();
  const shuffled = shuffleKeys(
    JSON.parse(JSON.stringify(bundle)),
  ) as EvidenceBundleV1;
  expect(stableStringify(bundle)).toBe(stableStringify(shuffled));
  expect(canonicalBundleHash(shuffled)).toBe(bundle.bundleHash);
  expect(canonicalBundleHash(bundle)).toBe(bundle.bundleHash);
});

it("bundle hash chains to the previous publication", () => {
  const bare = buildFixtureBundle();
  expect("previousBundleHash" in bare).toBe(false);

  const chained = buildEvidenceBundle({
    ...fixtureInput(),
    previousBundleHash: "prev-bundle-hash",
  });
  expect(chained.previousBundleHash).toBe("prev-bundle-hash");
  // The chain link is load-bearing content: hashing it changes the hash.
  expect(chained.bundleHash).not.toBe(bare.bundleHash);
});

it("independent recomputation matches the headline values exactly", () => {
  const bundle = buildFixtureBundle();
  const r = recomputeHeadlines(bundle);
  const eps = Number.EPSILON;
  expect(
    Math.abs(r.divergence - bundle.computed.currentDivergence),
  ).toBeLessThanOrEqual(eps);
  expect(
    Math.abs(r.medianDivergence - bundle.computed.medianDivergence),
  ).toBeLessThanOrEqual(eps);
  expect(Math.abs(r.mad - bundle.computed.mad)).toBeLessThanOrEqual(eps);
  expect(
    Math.abs(r.robustScore - bundle.computed.robustScore),
  ).toBeLessThanOrEqual(eps);
  expect(
    Math.abs(r.excess - bundle.computed.excessDivergence),
  ).toBeLessThanOrEqual(eps);
  // The fixture dislocates upward: sign +1, matching the claim's sign.
  expect(r.sign).toBe(1);
  expect(bundle.claim.sign).toBe("positive");
});

it("tampered buckets are detected", () => {
  const bundle = buildFixtureBundle();
  const tampered = JSON.parse(JSON.stringify(bundle)) as EvidenceBundleV1;
  const targetPrices = tampered.buckets.prices[TARGET_ISSUER];
  const last = targetPrices.length - 1;
  targetPrices[last] = targetPrices[last] * 1.01;

  expect(canonicalBundleHash(tampered)).not.toBe(tampered.bundleHash);
  const r = recomputeHeadlines(tampered);
  expect(
    Math.abs(r.robustScore - tampered.computed.robustScore),
  ).toBeGreaterThan(1e-6);
});

it("bundle prices are keyed by issuerId not coinId", () => {
  const bundle = buildFixtureBundle();
  expect(Object.keys(bundle.buckets.prices).sort()).toEqual([
    "iss-alpha",
    "iss-beta",
    "iss-gamma",
    "iss-target",
  ]);
  for (const key of Object.keys(bundle.buckets.prices)) {
    expect(key.startsWith("coin-")).toBe(false);
  }
  expect(bundle.buckets.bucketMs).toHaveLength(8);
  for (const series of Object.values(bundle.buckets.prices)) {
    expect(series).toHaveLength(8);
  }
});

it("bundle carries no credentials", () => {
  const bundle = buildFixtureBundle();
  expect(JSON.stringify(bundle)).not.toMatch(/apiKey|Authorization|Bearer/i);
});

it("builder rejects a coinId its cohort cannot map", () => {
  const input = fixtureInput();
  const unmapped = { ...ISSUER_TOKENS[0], coinId: "coin-unknown" };
  const broken = {
    ...input,
    cohort: {
      ...input.cohort,
      issuerTokenIds: [unmapped, ...ISSUER_TOKENS.slice(1)],
    },
  } as EvidenceBundleInput;
  expect(() => buildEvidenceBundle(broken)).toThrow(/coin-unknown/);
});

it("builder rejects a duplicate issuer token id", () => {
  const input = fixtureInput();
  const duplicated = [
    ...ISSUER_TOKENS.map((token) => ({ ...token })),
    { coinId: "coin-dup", issuerId: "iss-alpha" },
  ];
  const broken = {
    ...input,
    cohort: { ...input.cohort, issuerTokenIds: duplicated },
  } as EvidenceBundleInput;
  expect(() => buildEvidenceBundle(broken)).toThrow(/iss-alpha/);
});

it("recompute refuses a bundle whose pinned base bucket is absent", () => {
  const bundle = buildFixtureBundle();
  const broken = JSON.parse(JSON.stringify(bundle)) as EvidenceBundleV1;
  broken.claim.baseHour = BASE - HOUR_MS;
  expect(() => recomputeHeadlines(broken)).toThrow(/baseHour/);
});
