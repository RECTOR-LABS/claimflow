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

/** Corporate-action suppression: a pending activation ≤ 24 h away (§9.2). */
export const CORPORATE_ACTION_SUPPRESSION_MS = 24 * 3_600_000;

/** xStocks documented ±15-minute interaction pause around activation (§6). */
export const CORPORATE_ACTION_PAUSE_MS = 15 * 60_000;

/** The trailing evaluation window in days — the CoinGecko `market_chart`
 * `days` parameter. Every consumer of the window (chart fetch, audit
 * record, and the `CHART_WINDOW_MS` expiry predicate below) derives from
 * this one value, so the evaluator's charts and discovery's baseHour
 * age-out check cannot drift apart. */
export const CHART_DAYS = 7;

/** The trailing evaluation window in milliseconds (`CHART_DAYS`):
 * the span both the evaluator's charts and any pinned `baseHour` must live
 * inside. Single source of truth for the baseHour-expiry predicate — the
 * evaluator stops (INSUFFICIENT_DATA) when the pinned bucket is missing
 * from this window; discovery's drift check uses the same span so the two
 * sites cannot drift apart. */
export const CHART_WINDOW_MS = CHART_DAYS * 24 * 3_600_000;

/** A multiplier change applied inside this window is a structural break (§6):
 * pre/post units cannot be compared and history is never silently rebased. */
export const CORPORATE_ACTION_BREAK_WINDOW_MS = 7 * 24 * 3_600_000;
