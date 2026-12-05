import { EvaluationResponseSchema } from "@/lib/api/contracts";
import { PUBLIC_RATE_LIMIT_PER_MIN, rateLimit } from "@/lib/api/rate-limit";
import { apiError, apiOk } from "@/lib/api/respond";
import { apiDeps, type ApiDeps } from "@/lib/api/runtime";
import { commonIssuerId } from "@/lib/persistence/run";
import { excessDivergence, persistenceStatus as classifyPersistence } from "@/lib/formula/score";
import type { Status } from "@/lib/status";

// §11.1 GET /api/rwas/{id}/evaluation — the current evaluation state: the
// §9.2 status, the persisted path points, the persistence chain, and the
// baseline/score/gate detail. Everything is derived from stored evaluation
// state only — this route never calls CoinGecko or Jupiter.

/** How many snapshots the chart surface serves (about two days at the
 * hourly cadence); the persistence chain classifies the last three. */
const MAX_SNAPSHOTS = 48;

export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
  deps: ApiDeps = apiDeps(),
): Promise<Response> {
  const limited = rateLimit(req, { perMin: PUBLIC_RATE_LIMIT_PER_MIN });
  if (limited !== null) return limited;

  const { id } = await ctx.params;
  const [cohort, rows, claims] = await Promise.all([
    deps.repos.cohorts.latestByCanonicalId(id),
    deps.repos.watchlist.all(),
    deps.repos.claims.recent(""),
  ]);
  const row = rows.find((candidate) => candidate.rwaId === id);
  // recent() returns claims oldest-first, so the newest is last.
  const claim = claims
    .filter((candidate) => candidate.canonicalId === id)
    .at(-1);
  if (cohort === null && row === undefined && claim === undefined) {
    return apiError("NOT_FOUND", "No evaluation for this RWA yet.");
  }

  const cohortHash = cohort?.cohortHash;
  const snapshots =
    cohortHash !== undefined ? await deps.repos.paths.last(MAX_SNAPSHOTS, cohortHash) : [];
  const pathPoints = snapshots.flatMap((snapshot) => snapshot.points);

  // The persistence chain: the target issuer's divergence across the last
  // three snapshots, classified by the same formula the pipeline uses.
  const lastThree = snapshots.slice(-3);
  const targetIssuerId = commonIssuerId(lastThree);
  const series = lastThree.flatMap((snapshot) =>
    snapshot.points
      .filter((point) => point.issuerId === targetIssuerId)
      .map((point) => ({
        snapshotAt: Date.parse(snapshot.at),
        divergence: point.divergence,
        cohortHash: snapshot.cohortHash,
      })),
  );
  const newest = series.at(-1);
  const classified =
    newest === undefined
      ? { count: 0, ok: false, resetReason: "MISSING" as const }
      : classifyPersistence(series, Math.sign(newest.divergence));
  const persistence = series.map((entry) => ({
    snapshotAt: new Date(entry.snapshotAt).toISOString(),
    divergence: entry.divergence,
    sign: (entry.divergence >= 0 ? "positive" : "negative") as "positive" | "negative",
  }));

  // Status resolution (fail-closed, in evidence order): a stored claim is
  // the strongest statement; a blocked row names its §9.2 reason; a settled
  // no-claim row is NO_CLAIM; monitored-but-never-evaluated state is
  // honestly INSUFFICIENT_DATA (there is no complete evaluation yet). The
  // row-only CYCLE_BUDGET_REACHED reason stays on the watchlist row — the
  // publication enum is closed, and a budget skip means no evaluation ran.
  let status: Status;
  if (claim !== undefined) {
    status = claim.status;
  } else if (
    row !== undefined &&
    row.status === "blocked" &&
    row.blockedReason !== undefined &&
    row.blockedReason !== "CYCLE_BUDGET_REACHED"
  ) {
    status = row.blockedReason;
  } else if (row !== undefined && row.status === "no-claim") {
    status = "NO_CLAIM";
  } else {
    status = "INSUFFICIENT_DATA";
  }

  return apiOk(EvaluationResponseSchema, {
    rwaId: id,
    status,
    claimId: claim?.claimId,
    cohortHash,
    asOf: claim?.asOf,
    pathPoints,
    persistence,
    persistenceStatus: classified,
    baseline:
      claim === undefined
        ? undefined
        : { medianDivergence: claim.medianDivergence, mad: claim.mad },
    score:
      claim === undefined
        ? undefined
        : {
            robustScore: claim.robustScore,
            excessDivergence: excessDivergence(claim.currentDivergence, claim.medianDivergence),
          },
    // failedGate is only ever served when a gate run recorded it — never
    // invented for a row whose gate outcome was not persisted.
    gate: { status },
  });
}
