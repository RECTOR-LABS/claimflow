// Layer-1 derivation (reader-first plan): typed states in, sentences out.
// Pure and React-free — no I/O, no environment reads. Every string derives
// from the closed taxonomy in `@/lib/status`, so editors approve copy once
// and every surface (front door, workspace lead, embed) renders the same
// sentence for the same state.

import { formatAge } from "@/lib/format";
import {
  STATUS_VALUES,
  statusMessage,
  type Status,
  type WatchlistRow,
  type WatchlistRowStatus,
} from "@/lib/status";

/** The watchlist's designed membership size. */
export const MEMBER_COUNT = 3;

/** Embed plain-text headline. */
export const EMBED_PLAIN_HEADLINE = "ClaimFlow — evidence-checked divergence research";

/** Evidence inspector's plain intro sentence (pinned verbatim by the reader-first plan). */
export const INSPECTOR_INTRO =
  "This is the pinned evidence behind the claim — every input, hash, and provenance record that produced it, readable without trusting the card.";

/**
 * Editorial vocabulary per row status (PRD §11). Exhaustive over
 * `WatchlistRowStatus` — a new row status is a compile error here.
 */
export function plainRowLabel(status: WatchlistRowStatus): string {
  switch (status) {
    case "monitoring":
      return "Checking now";
    case "no-claim":
      return "No claim";
    case "claim-detected":
      return "Claim detected";
    case "blocked":
      return "Blocked";
  }
}

/**
 * One-sentence watchlist summary. Uniform lists get their designed sentence;
 * a mix states each nonzero clause in the fixed order [claim-detected,
 * blocked, no-claim, monitoring], prefixed with "Nothing is publishable
 * yet — " only when no candidate claim is detected.
 */
export function summarizeWatchlist(rows: readonly WatchlistRow[]): string {
  const K = rows.length;
  if (K === 0) {
    return "No RWA candidates are watched yet — the watchlist stays empty until the editor ratifies the set.";
  }

  const counts: Record<WatchlistRowStatus, number> = {
    monitoring: 0,
    "no-claim": 0,
    "claim-detected": 0,
    blocked: 0,
  };
  for (const r of rows) counts[r.status] += 1;

  if (counts.monitoring === K) {
    return `The cycle is running — all ${K} RWA candidates are being checked right now.`;
  }
  if (counts["claim-detected"] === K) {
    return `A candidate claim is detected on all ${K} RWA candidates — the selection rule names the one edition that publishes.`;
  }
  if (counts.blocked === K) {
    return `Nothing is publishable yet — all ${K} RWA candidates are blocked, each for a named reason.`;
  }
  if (counts["no-claim"] === K) {
    return `No candidate met the evidence bar this cycle — all ${K} evaluated, none claimed.`;
  }

  const n = counts["claim-detected"];
  const clauses: string[] = [];
  if (n > 0) clauses.push(`${n} of ${K} ${n === 1 ? "shows" : "show"} a candidate claim`);
  if (counts.blocked > 0) clauses.push(`${counts.blocked} blocked, each for a named reason`);
  if (counts["no-claim"] > 0) clauses.push(`${counts["no-claim"]} evaluated with no claim`);
  if (counts.monitoring > 0) clauses.push(`${counts.monitoring} being checked right now`);

  const body = clauses.join("; ");
  return n === 0 ? `Nothing is publishable yet — ${body}` : body;
}

/** Last-cycle line: absent state named, present state aged. */
export function checkedLine(lastCycleAt: string | undefined, nowIso: string): string {
  if (lastCycleAt === undefined) return "Awaiting the first check.";
  return `Checked ${formatAge(lastCycleAt, nowIso)}.`;
}

/** Workspace lead sentence: unreachable named, otherwise the typed message. */
export function workspaceLead(status: Status | null): string {
  if (status === null) {
    return "The evaluation is not reachable right now — the next scheduled cycle re-reads the stored evaluation.";
  }
  return statusMessage(status);
}

/**
 * Embed plain-text status sentence. The embed route fails closed to
 * `VERIFIED` only; reading the typed status here (and throwing otherwise)
 * means a future route change cannot silently publish a lie. Runtime-checked
 * against `STATUS_VALUES`, the taxonomy's single value list.
 */
export function embedPlainStatus(claim: { status: Status; completedAt: string }): string {
  for (const s of STATUS_VALUES) {
    if (claim.status === s) {
      if (s !== "VERIFIED") {
        throw new Error(`embed plain status requires VERIFIED, received ${s}`);
      }
      return `Verified — this claim passed every evidence gate on ${claim.completedAt.slice(0, 10)}.`;
    }
  }
  throw new Error(`unknown status ${String(claim.status)}`);
}
