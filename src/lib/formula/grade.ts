// Formula module evidence grade (SPEC-BE §8): a deterministic label derived
// from coverage and quote-quality thresholds — NOT a confidence measure.
// A = ≥ 144 buckets, ≥ 5 issuers, qualified venue volume ≥ $50,000, quote
// difference ≤ 0.75%; B = ≥ 100 buckets, ≥ 4 issuers, ≥ $10,000, within the
// computed tolerance; no grade when any threshold fails.

import { GRADE_A_BUCKETS, MIN_BUCKETS } from "@/lib/formula/constants";

const GRADE_A_ISSUERS = 5;
const GRADE_A_VOLUME_USD = 50_000;
const GRADE_A_QUOTE_DIFFERENCE = 0.0075;
const GRADE_B_ISSUERS = 4;
const GRADE_B_VOLUME_USD = 10_000;

export type EvidenceGradeInput = {
  completeBuckets: number;
  issuerCount: number;
  qualifiedVenueVolumeUsd: number;
  quoteDifference: number;
  tolerance: number;
};

export type EvidenceGrade = "A" | "B" | null;

/**
 * Deterministic evidence grade for a claim candidate. `tolerance` gates
 * grade B only; grade A carries its own fixed 0.75% quote-difference
 * requirement. Returns null when no threshold set holds.
 */
export function evidenceGrade(input: EvidenceGradeInput): EvidenceGrade {
  const difference = Math.abs(input.quoteDifference);

  const gradeA =
    input.completeBuckets >= GRADE_A_BUCKETS &&
    input.issuerCount >= GRADE_A_ISSUERS &&
    input.qualifiedVenueVolumeUsd >= GRADE_A_VOLUME_USD &&
    difference <= GRADE_A_QUOTE_DIFFERENCE;
  if (gradeA) return "A";

  const gradeB =
    input.completeBuckets >= MIN_BUCKETS &&
    input.issuerCount >= GRADE_B_ISSUERS &&
    input.qualifiedVenueVolumeUsd >= GRADE_B_VOLUME_USD &&
    difference <= input.tolerance;
  return gradeB ? "B" : null;
}
