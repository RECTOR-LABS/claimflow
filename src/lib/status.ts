// The closed status taxonomy (SPEC-BE §9.2) — the BE↔FE contract, exported
// once. Every value carries a user-visible message and a publication
// behavior; SPEC-FE §5 renders each as its designed failure state. The value
// list is exact and ordered: adding, removing, or reordering a value is a
// contract change, not a code edit. No missing value ever becomes zero.

export const STATUS_VALUES = [
  "VERIFIED",
  "SOLANA_TARGET_REQUIRED",
  "INSUFFICIENT_DATA",
  "INSUFFICIENT_QUOTE_AMOUNT",
  "STALE",
  "STALE_CACHE",
  "LOW_LIQUIDITY",
  "WIDE_SPREAD",
  "STRUCTURAL_BREAK",
  "CORPORATE_ACTION_PENDING",
  "UNIT_UNVERIFIED",
  "NO_ROUTE",
  "CROSS_CHECK_FAILED",
  "RATE_LIMITED",
  "UPSTREAM_UNAVAILABLE",
  "SCHEMA_DRIFT",
  "COINGECKO_REQUIRED",
  "NO_CLAIM",
] as const;

export type Status = (typeof STATUS_VALUES)[number];

/**
 * The watchlist row contract (SPEC-BE §3.5). `monitoring` is set only by the
 * scheduler while a run is in flight — it is not derivable from a §9.2
 * status, and no row is ever blank.
 */
export type WatchlistRowStatus =
  | "monitoring"
  | "no-claim"
  | "claim-detected"
  | "blocked";

/** Per-RWA watchlist row: fail-closed, always naming its exact state. */
export type WatchlistRow = {
  rwaId: string;
  slot: 1 | 2 | 3;
  status: WatchlistRowStatus;
  /** Set only when `status` is `blocked`; the §9.2 value or the cycle budget. */
  blockedReason?: Status | "CYCLE_BUDGET_REACHED";
  lastCycleAt?: string;
  /** Candidate |z| surfaced when the row is `claim-detected`. */
  candidateZ?: number;
};

export function watchlistRowStatus(s: Status): WatchlistRowStatus {
  if (s === "VERIFIED") return "claim-detected";
  if (s === "NO_CLAIM") return "no-claim";
  return "blocked";
}

/**
 * User-visible copy per §9.2/§5 (editorial vocabulary, PRD §11): each message
 * names what happened and what happens next; thresholds and ages stay
 * visible, and no failure renders as a blank or a bare number.
 */
export function statusMessage(s: Status): string {
  switch (s) {
    case "VERIFIED":
      return "Passed every gate — a candidate claim is detected and eligible for publication.";
    case "SOLANA_TARGET_REQUIRED":
      return "This target is not a Solana deployment — select a Solana-deployed target or stop.";
    case "INSUFFICIENT_DATA":
      return "Not enough complete price buckets to form a baseline — no claim, and nothing interpolated.";
    case "INSUFFICIENT_QUOTE_AMOUNT":
      return "The check size could not be quoted at this amount and is never rounded up — no publication.";
    case "STALE":
      return "The latest snapshot is too old, so persistence pauses; re-entry requires a new cohortHash. The last good snapshot is shown only with its age.";
    case "STALE_CACHE":
      return "Only a stale cached response is available — it can be inspected but cannot create a new live claim.";
    case "LOW_LIQUIDITY":
      return "24 h qualified USD volume is below the $10,000 venue floor — no publication from this issuer; the thresholds stay visible.";
    case "WIDE_SPREAD":
      return "The venue's bid–ask spread exceeds the 2% ceiling — no publication from this issuer; the thresholds stay visible.";
    case "STRUCTURAL_BREAK":
      return "A structural break was detected — the issuer is removed, and recomputation starts only as a new cohort version; history is never silently rebased.";
    case "CORPORATE_ACTION_PENDING":
      return "A corporate action is pending — publication is suppressed while activation is within 24 h; beyond 24 h a warning with the timestamp is shown.";
    case "UNIT_UNVERIFIED":
      return "On-chain decimals disagree with the quoted unit — the unit stays unverified, so there is no independent-quote approval and no publication.";
    case "NO_ROUTE":
      return "No route exists for the check size — no publication, and no fallback to an older quote.";
    case "CROSS_CHECK_FAILED":
      return "The independent quote differs from the recorded price beyond tolerance — the actual difference and the tolerance are shown.";
    case "RATE_LIMITED":
      return "The upstream request budget is exhausted — evaluations pause and the reset/backoff window is respected; nothing partial is published.";
    case "UPSTREAM_UNAVAILABLE":
      return "The upstream provider is unavailable after the retry budget — missing values are never replaced with zero.";
    case "SCHEMA_DRIFT":
      return "The upstream response schema changed — evaluation stops watchlist-wide for this endpoint version until the schema is re-pinned.";
    case "COINGECKO_REQUIRED":
      return "Dependency-removal test outcome: without the CoinGecko dependency there is no publishable output.";
    case "NO_CLAIM":
      return "Evaluated and found below the evidence bar — the edition states honestly that no claim was detected, and why.";
  }
}

export type PublicationBehavior = "publish" | "suppress" | "stop-all";

/**
 * Pauses and hard stops across the whole watchlist (SPEC-BE §9.2): only
 * `VERIFIED` publishes; `RATE_LIMITED`, `UPSTREAM_UNAVAILABLE`, `SCHEMA_DRIFT`
 * and `COINGECKO_REQUIRED` stop all evaluation/publication; every other
 * status suppresses that member's publication only. Exhaustive over the
 * closed taxonomy — a new value fails to compile until its behavior is named.
 */
export function publicationBehavior(s: Status): PublicationBehavior {
  switch (s) {
    case "VERIFIED":
      return "publish";
    case "RATE_LIMITED":
    case "UPSTREAM_UNAVAILABLE":
    case "SCHEMA_DRIFT":
    case "COINGECKO_REQUIRED":
      return "stop-all";
    case "SOLANA_TARGET_REQUIRED":
    case "INSUFFICIENT_DATA":
    case "INSUFFICIENT_QUOTE_AMOUNT":
    case "STALE":
    case "STALE_CACHE":
    case "LOW_LIQUIDITY":
    case "WIDE_SPREAD":
    case "STRUCTURAL_BREAK":
    case "CORPORATE_ACTION_PENDING":
    case "UNIT_UNVERIFIED":
    case "NO_ROUTE":
    case "CROSS_CHECK_FAILED":
    case "NO_CLAIM":
      return "suppress";
  }
}
