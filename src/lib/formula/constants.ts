// Formula constants (SPEC-BE §8): pinned thresholds shared by the scoring
// pipeline and the publication gates. Pure values — no behavior.

/** Denominator floor (1 bp) keeping the robust score finite when MAD is 0. */
export const EPSILON = 0.0001;

/** Consistency scaling for the median absolute deviation (normal law). */
export const MAD_SCALE = 1.4826;

/** Publication gate on the robust score: |z_i(t)| ≥ 3. */
export const Z_GATE = 3;

/** Publication gate on excess path divergence: E_i(t) ≥ 25 bp. */
export const EXCESS_GATE = 0.0025;

/** Minimum complete buckets for any evidence grade. */
export const MIN_BUCKETS = 100;

/** Complete buckets required for evidence grade A (6 days of hourly buckets). */
export const GRADE_A_BUCKETS = 144;
