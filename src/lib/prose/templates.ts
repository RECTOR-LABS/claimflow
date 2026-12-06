import { formatBaseHour, formatPct, formatRobustScore } from "@/lib/format";

// Prose module — claim sentence (SPEC-BE §15, PRD §11, ADR-003): the claim
// sentence is template-only and deterministic — every number, timestamp, and
// issuer name is string-substituted from computed JSON. The editor approves
// rendered prose and never authors numbers; the sentence is never
// LLM-generated at any phase. Task 30 adds the weekly-note and no-claim
// renderers plus the number-preservation diff test; this module keeps the
// claim sentence the single source.

/**
 * The claim fields the weekly note substitutes — a structural subset of
 * both the pipeline's `ClaimCandidate` and the wire `EditionClaim`, so the
 * renderer runs unchanged over stored drafts and API payloads alike.
 */
export type WeeklyNoteClaim = {
  claimSentence: string;
  currentDivergence: number;
  baseHour: number;
  cohortHash: string;
  peerCount: number;
  rwaName: string;
  medianDivergence: number;
  mad: number;
  evidenceGrade: "A" | "B";
};

/**
 * The draft shape the weekly note reads. `kind`/`claim` are enforced at
 * runtime (fail closed); rejections never enter a claim note.
 */
export type WeeklyNoteDraft = {
  weekStart: string;
  kind: string;
  claim?: WeeklyNoteClaim | null;
};

/**
 * Prohibited in published copy (PRD §11, verbatim list). The editorial
 * vocabulary replaces these with dislocation / divergence / path
 * difference; templates never emit them.
 */
export const PROHIBITED_TERMS = [
  "mispricing",
  "arbitrage",
  "fair value gap",
  "expected reversion",
  "buy",
  "sell",
] as const;

/** The computed fields the pinned claim-sentence template substitutes. */
export type ClaimSentenceInput = {
  /** ISO-8601 UTC evaluation instant (asOf). */
  asOf: string;
  issuerName: string;
  /**
   * The target's current path divergence against its peer median,
   * `currentDivergence` — negative renders "below", positive "above".
   */
  divergence: number;
  /** Cohort issuers other than the target. */
  peerCount: number;
  /** The underlying's canonical name (e.g. "Gold"). */
  rwaName: string;
  /** The robust score (not a probability); rendered at 1 dp magnitude. */
  robustScore: number;
  /** Same-sign snapshots backing the claim. */
  persistenceCount: number;
};

/**
 * The pinned claim sentence (plan Task 12, verbatim template). The asOf
 * timestamp renders as its ISO minute prefix, so every rendered value is a
 * literal substring of the computed JSON and the CI diff test (Task 30)
 * can string-match the substitution.
 */
export function renderClaimSentence(claim: ClaimSentenceInput): string {
  const asOfTime = claim.asOf.slice(0, 16);
  const direction = claim.divergence < 0 ? "below" : "above";
  return (
    `At ${asOfTime} UTC, ${claim.issuerName}'s cumulative path since the ` +
    `shared base hour was ${formatPct(Math.abs(claim.divergence))} ${direction} ` +
    `the median path of ${claim.peerCount} other wrappers for the same ` +
    `${claim.rwaName} — a ${formatRobustScore(Math.abs(claim.robustScore))}-` +
    `robust-sigma departure from its own seven-day divergence pattern. ` +
    `${claim.persistenceCount} fresh snapshots agreed, and an independent ` +
    `$100 Solana quote agreed within tolerance. This is a dislocation to ` +
    `investigate, not a trading instruction.`
  );
}

/** The methodology link every edition carries (SPEC-UIUX §4 navigation). */
export const METHODOLOGY_LINK = "[Read the methodology](/methodology)";

/**
 * The edition title, single-sourced: the weekly note's `#` heading and the
 * no-claim page's h1 render the same line, so the two editions read alike.
 */
export function editionTitle(weekStart: string): string {
  return `ClaimFlow weekly edition — ${weekStart}`;
}

/** The attribution line (SPEC-FE §7): market data credited inline. */
export const ATTRIBUTION_LINE =
  "Price data provided by [CoinGecko](https://www.coingecko.com/en/api/)";

/**
 * The §9.5 weekly note (plan Task 30): edition title, the stored claim
 * sentence quoted verbatim — the single source the pipeline serves, never
 * re-rendered or edited here — then the divergence paragraph over the
 * computed fields, methodology link, attribution line. Template-only and
 * deterministic over the stored draft; a draft that is not a claim edition
 * is a caller bug and fails closed.
 */
export function renderWeeklyNote(draft: WeeklyNoteDraft): string {
  const claim = draft.claim;
  if (draft.kind !== "claim" || claim === undefined || claim === null) {
    throw new RangeError("renderWeeklyNote requires a claim edition draft");
  }
  const direction = claim.currentDivergence < 0 ? "below" : "above";
  // The live pipeline pins epoch-ms and renders the human UTC hour; the
  // seed's plain-hour convention keeps its existing `hour 6 UTC` bytes.
  const baseHourCopy =
    claim.baseHour >= 1e12
      ? formatBaseHour(claim.baseHour)
      : `hour ${claim.baseHour} UTC`;
  const divergence =
    `The path difference is measured from the shared base hour ` +
    `(${baseHourCopy}) over the cohort frozen as \`${claim.cohortHash}\`. ` +
    `The target's cumulative path divergence was ` +
    `${formatPct(Math.abs(claim.currentDivergence))} ${direction} the median ` +
    `path of ${claim.peerCount} other wrappers for the same ${claim.rwaName}; ` +
    `the cohort median path divergence was ` +
    `${formatPct(Math.abs(claim.medianDivergence))}, with a median absolute ` +
    `deviation of ${formatPct(claim.mad)}. The departure is reported as a ` +
    `robust score, not a probability. Evidence grade: ${claim.evidenceGrade}.`;
  return [
    `# ${editionTitle(draft.weekStart)}`,
    "",
    claim.claimSentence,
    "",
    divergence,
    "",
    METHODOLOGY_LINK,
    "",
    ATTRIBUTION_LINE,
    "",
  ].join("\n");
}
