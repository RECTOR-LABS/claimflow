import { z } from "zod";
import { CohortFloorSchema, CohortResponseSchema } from "@/lib/api/contracts";
import { GRADE_A_BUCKETS, MIN_BUCKETS } from "@/lib/formula/constants";
import { PUBLIC_RATE_LIMIT_PER_MIN, rateLimit } from "@/lib/api/rate-limit";
import { apiError, apiOk } from "@/lib/api/respond";
import { apiDeps, type ApiDeps } from "@/lib/api/runtime";
import { VENUE_FLOORS } from "@/lib/cohort/venues";

// §11.1 GET /api/rwas/{id}/cohort — the frozen cohort (SPEC-BE §3.4): the
// pinned membership, the data-quality floors it is evaluated against, and
// its hash. Before a cohort freeze exists there is nothing to serve — the
// designed 404 is the workspace's pre-ratification state (Task 20).

/** The §4.1 venue floors and §8 bucket floors, with their display labels. */
const COHORT_FLOORS: z.infer<typeof CohortFloorSchema>[] = [
  { key: "minVolumeUsd", label: "Min venue volume (24 h USD)", threshold: VENUE_FLOORS.minVolumeUsd },
  { key: "maxSpreadPct", label: "Max bid-ask spread (%)", threshold: VENUE_FLOORS.maxSpreadPct },
  { key: "maxTradeAgeMin", label: "Max trade age (min)", threshold: VENUE_FLOORS.maxTradeAgeMin },
  { key: "maxFetchAgeMin", label: "Max venue fetch age (min)", threshold: VENUE_FLOORS.maxFetchAgeMin },
  { key: "minBuckets", label: "Min complete buckets", threshold: MIN_BUCKETS },
  { key: "gradeABuckets", label: "Buckets for evidence grade A", threshold: GRADE_A_BUCKETS },
];

export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
  deps: ApiDeps = apiDeps(),
): Promise<Response> {
  const limited = rateLimit(req, { perMin: PUBLIC_RATE_LIMIT_PER_MIN });
  if (limited !== null) return limited;

  const { id } = await ctx.params;
  const cohort = await deps.repos.cohorts.latestByCanonicalId(id);
  if (cohort === null) {
    return apiError("NOT_FOUND", "No frozen cohort for this RWA yet.");
  }

  // Per-token networks from the stored issuer-token rows (§7): a coin id
  // with no stored row, or one that genuinely carries no network, omits
  // its networks; the member is omitted entirely when nothing is stored.
  const tokens = await deps.repos.issuers.tokensByCoinIds(cohort.issuerTokenIds);
  const networksByCoin = new Map(tokens.map((token) => [token.coinId, token.networks]));
  const networks =
    tokens.length === 0
      ? undefined
      : [...cohort.issuerTokenIds].sort().map((coinId) => {
          const stored = networksByCoin.get(coinId);
          return {
            coinId,
            ...(stored !== undefined && stored.length > 0
              ? {
                  networks: stored.map((entry) => ({
                    network: entry.network,
                    address: entry.address,
                  })),
                }
              : {}),
          };
        });

  return apiOk(CohortResponseSchema, {
    rwaId: id,
    cohortHash: cohort.cohortHash,
    baseHour: cohort.baseHour,
    formulaVersion: cohort.formulaVersion,
    createdAt: cohort.createdAt,
    completeBucketCount: cohort.completeBucketCount,
    // Membership is a set (the freeze sorts it); serve it sorted.
    issuers: [...cohort.issuerTokenIds].sort(),
    networks,
    floors: COHORT_FLOORS,
    // The frozen set contains only included members; per-claim exclusions
    // live in the evidence bundle (§12), not on the cohort row.
    exclusions: [],
  });
}
