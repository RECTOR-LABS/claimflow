import { ATTRIBUTION_LINE, METHODOLOGY_LINK } from "@/lib/prose/templates";
import { statusMessage, type Status } from "@/lib/status";

// Prose module — no-claim edition (SPEC-UIUX §6, plan Task 30): the honest
// negative, rendered with the same care as a claim week. It opens with the
// evidence-bar statement, names every member's rejection reason in the
// gallery's voice (the §5 copy, plus the watchlist row contract's single
// extra CYCLE_BUDGET_REACHED value), carries the "state of the evidence"
// aggregates — deterministic counts over the stored cycle JSON, nothing
// invented — then methodology + attribution. Template-only and
// deterministic: no clock, no LLM pass at any phase.

/** The verbatim opening statement of every no-claim edition (§6). */
export const EVIDENCE_BAR_STATEMENT =
  "The target did not meet the evidence bar this week.";

/** The rejection reason only the watchlist row contract admits (§3.5). */
const BUDGET_REASON = "CYCLE_BUDGET_REACHED";

/** The budget value's voice — the §5 state's plain sentence; the ≤ 75
 * calls figure lives only on /methodology's budget panel (§1.5). */
export const BUDGET_VOICE =
  "Cycle budget reached: the member is skipped whole — never partially evaluated.";

/** One member outcome: the §9.2 value or the row contract's budget value. */
export type EditionRejection = {
  rwaId: string;
  reason: Status | "CYCLE_BUDGET_REACHED";
};

/** The draft shape the no-claim edition reads — a structural subset of both
 * the pipeline's `EditionDraft` and the wire `EditionDraftSchema` output. */
export type NoClaimDraft = {
  cycleId: string;
  weekStart: string;
  kind: string;
  claim?: unknown;
  rejections: readonly EditionRejection[];
};

type RejectionReason = EditionRejection["reason"];

/**
 * The no-claim edition (plan Task 30). Fails closed on a claim-kind draft
 * or an empty rejection set: an edition that names no member is not the
 * honest negative the §9.5 contract stores, and a hollow one must never
 * render.
 */
export function renderNoClaimEdition(draft: NoClaimDraft): string {
  if (draft.kind !== "no-claim" || draft.claim !== undefined && draft.claim !== null) {
    throw new RangeError("renderNoClaimEdition requires a no-claim edition draft");
  }
  if (draft.rejections.length === 0) {
    throw new RangeError("a no-claim edition names every member's rejection reason");
  }

  const lines: string[] = [
    EVIDENCE_BAR_STATEMENT,
    "",
    "## Why each member fell short",
    "",
  ];
  for (const rejection of draft.rejections) {
    // The gallery's voice per member; the row-contract budget value speaks
    // the §5 budget state's copy, every §9.2 value its own message.
    const voice =
      rejection.reason === BUDGET_REASON
        ? BUDGET_VOICE
        : statusMessage(rejection.reason);
    lines.push(`**${rejection.rwaId}** — ${voice}`);
  }

  const tallies = new Map<RejectionReason, number>();
  for (const rejection of draft.rejections) {
    tallies.set(rejection.reason, (tallies.get(rejection.reason) ?? 0) + 1);
  }
  lines.push("", "## State of the evidence", "");
  lines.push(
    `Cycle ${draft.cycleId} (week of ${draft.weekStart}) recorded ` +
      `${draft.rejections.length} member outcomes and no claim met the ` +
      `evidence bar. Rejection tallies, deterministic over the stored ` +
      `cycle JSON:`,
  );
  for (const [reason, count] of tallies) {
    lines.push(`- ${reason} — ${count} member outcome${count === 1 ? "" : "s"}`);
  }

  lines.push("", METHODOLOGY_LINK, "", ATTRIBUTION_LINE, "");
  return lines.join("\n");
}
