import type { ClaimCandidate } from "@/lib/pipeline/evaluate";

// §9.5 canonical edition selection across the watchlist (plan Task 14): a
// fixed, computed rule — never editorial preference. Selection happens
// after all gates; it never lowers a gate or promotes a candidate that
// failed one. Pure function over candidates and their per-claim selection
// meta, deterministic under arbitrary candidate orderings (SPEC-BE §10).

/** The §9.5 comparison inputs for one candidate claim. */
export type SelectionMeta = {
  /** |z| at 1 dp, as displayed — the primary ranking unit. */
  z1dp: number;
  /** The cohort's aggregate qualified 24 h USD volume — first tiebreak. */
  cohortQualifiedVolumeUsd: number;
};

/** One `selectedFrom[]` row: the meta carried with every candidate. */
export type SelectedFromEntry = SelectionMeta & { claimId: string };

/** |z| rounded to 1 dp, as displayed — 3.26 and 3.31 both rank as 3.3. */
export function z1dpOf(robustScore: number): number {
  return Math.round(Math.abs(robustScore) * 10) / 10;
}

/**
 * Pick the canonical edition claim: strongest |z| (1 dp as displayed)
 * first, then the higher cohort qualified volume, then the lowest
 * `claimId` lexicographic. `selectedFrom` records every candidate, winner
 * first, in the same deterministic order. Missing meta for a candidate is
 * a caller bug and fails closed — no value is silently treated as zero.
 */
export function selectCanonicalEdition(
  candidates: readonly ClaimCandidate[],
  meta: ReadonlyMap<string, SelectionMeta>,
): { selected: ClaimCandidate; selectedFrom: SelectedFromEntry[] } {
  if (candidates.length === 0) {
    throw new RangeError("selectCanonicalEdition requires at least one candidate");
  }
  const ranked: (SelectedFromEntry & { candidate: ClaimCandidate })[] = candidates.map(
    (candidate) => {
      const entry = meta.get(candidate.claimId);
      if (entry === undefined) {
        throw new RangeError(`no §9.5 selection meta for ${candidate.claimId}`);
      }
      return { claimId: candidate.claimId, ...entry, candidate };
    },
  );
  const ordered = ranked.sort(compareSelection);
  return {
    selected: ordered[0]!.candidate,
    selectedFrom: ordered.map((entry) => ({
      claimId: entry.claimId,
      z1dp: entry.z1dp,
      cohortQualifiedVolumeUsd: entry.cohortQualifiedVolumeUsd,
    })),
  };
}

/** The §9.5 comparator: z desc → volume desc → claimId asc. */
function compareSelection(
  a: SelectedFromEntry & { candidate: ClaimCandidate },
  b: SelectedFromEntry & { candidate: ClaimCandidate },
): number {
  if (a.z1dp !== b.z1dp) return b.z1dp - a.z1dp;
  if (a.cohortQualifiedVolumeUsd !== b.cohortQualifiedVolumeUsd) {
    return b.cohortQualifiedVolumeUsd - a.cohortQualifiedVolumeUsd;
  }
  if (a.claimId !== b.claimId) return a.claimId < b.claimId ? -1 : 1;
  return 0;
}
