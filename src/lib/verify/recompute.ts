import type { EvidenceBundleV1 } from "@/lib/evidence/bundle";
import { recomputeHeadlines } from "@/lib/evidence/recompute";

// Verification trace for the landing "Reproduce this claim yourself"
// panel (server side of GET /api/verify/[claimId]). The arithmetic is the
// repo's independent recomputation of record — `recomputeHeadlines`,
// which shares nothing with the formula module's derivation (SPEC-BE §12,
// plan Task 45, the README's "reproduces 100% of published headline
// values" claim). This module adds only the per-field trace and the §8
// publication-gate verdicts so the browser can render published vs
// recomputed with a ✓ per value. Pure over the bundle.

/** Field-level tolerance: the published test contract uses `Number.EPSILON`. */
const EPSILON = Number.EPSILON;

/** §8 publication gates, pinned literals (SPEC-BE §8). */
const EXCESS_GATE_FRACTION = 0.0025; // ≥ 25 bp
const Z_GATE = 3; // |z| ≥ 3
const PERSISTENCE_REQUIRED = 3; // 3 consecutive same-sign snapshots

export type VerifyRow = {
  field: string;
  published: string;
  recomputed: string;
  match: boolean;
};

export type VerifyGate = {
  name: string;
  passed: boolean;
  measured: string;
  required: string;
  /** True when the value was recomputed from the raw buckets. False for
   * gates whose inputs the hourly buckets cannot re-derive (the intra-hour
   * persistence snapshots): those are record-consistency checks against
   * the published record only, and the UI must render them differently. */
  recomputed: boolean;
};

export type VerifyTrace = {
  claimId: string;
  cohortHash: string;
  formulaVersion: string;
  asOf: string;
  rows: VerifyRow[];
  gates: VerifyGate[];
  /** True when every recomputed headline matches the published record. */
  matched: boolean;
};

function formatPct(fraction: number): string {
  return `${(fraction * 100).toFixed(2)}%`;
}

function formatBp(fraction: number): string {
  return `${(fraction * 10_000).toFixed(0)} bp`;
}

function formatRobustScore(z: number): string {
  return z.toFixed(2);
}

function row(
  field: string,
  published: number,
  recomputed: number,
  render: (v: number) => string,
): VerifyRow {
  return {
    field,
    published: render(published),
    recomputed: render(recomputed),
    match: Math.abs(published - recomputed) <= EPSILON,
  };
}

/**
 * Recompute the bundle's headline outputs and build the published-vs-
 * recomputed trace plus the three gate verdicts. Throws with the
 * recompute module's own RangeError when the bundle's raw series cannot
 * support the derivation — the route renders that as a named degraded
 * state, never a fabricated value.
 */
export function verifyBundle(bundle: EvidenceBundleV1): VerifyTrace {
  const recomputed = recomputeHeadlines(bundle);
  const computed = bundle.computed;

  const rows: VerifyRow[] = [
    row(
      "Current divergence vs peer median",
      computed.currentDivergence,
      recomputed.divergence,
      formatPct,
    ),
    row("Peer-median baseline", computed.medianDivergence, recomputed.medianDivergence, formatPct),
    row("Median absolute deviation", computed.mad, recomputed.mad, formatPct),
    row("Robust score (not a probability)", computed.robustScore, recomputed.robustScore, formatRobustScore),
    row("Excess divergence", computed.excessDivergence, recomputed.excess, formatBp),
    row(
      "Sign",
      bundle.claim.sign === "positive" ? 1 : -1,
      recomputed.sign,
      (v) => (v === 1 ? "positive" : "negative"),
    ),
  ];

  // Persistence is a RECORD-CONSISTENCY check, not a recompute: the bundle
  // pins intra-hour snapshots the hourly bucket series cannot re-derive.
  // The published snapshot records are checked for what the recompute CAN
  // confirm — same sign as the recomputed divergence, ≥ 5-minute spacing
  // between consecutive same-sign snapshots — never presented as derived
  // from the buckets.
  const MIN_GAP_MS = 300_000;
  const ordered = [...computed.persistence].sort(
    (a, b) => Date.parse(a.snapshotAt) - Date.parse(b.snapshotAt),
  );
  let chainCount = 0;
  let lastAt: number | null = null;
  for (const snap of ordered) {
    if (Math.sign(snap.divergence) !== recomputed.sign) {
      chainCount = 0;
      lastAt = null;
      continue;
    }
    if (lastAt !== null && Date.parse(snap.snapshotAt) - lastAt < MIN_GAP_MS) {
      chainCount = 0;
      lastAt = null;
      continue;
    }
    chainCount += 1;
    lastAt = Date.parse(snap.snapshotAt);
  }
  const persistenceCount = chainCount;

  const gates: VerifyGate[] = [
    {
      name: "Divergence large",
      passed: recomputed.excess >= EXCESS_GATE_FRACTION,
      measured: formatBp(recomputed.excess),
      required: "≥ 25 bp",
      recomputed: true,
    },
    {
      name: "Divergence unusual",
      passed: Math.abs(recomputed.robustScore) >= Z_GATE,
      measured: `|z| = ${formatRobustScore(recomputed.robustScore)}`,
      required: "≥ 3",
      recomputed: true,
    },
    {
      name: "Persistent (published record)",
      passed: persistenceCount >= PERSISTENCE_REQUIRED,
      measured: `${persistenceCount} same-sign snapshots ≥ 5 min apart`,
      required: "≥ 3",
      recomputed: false,
    },
  ];

  return {
    claimId: bundle.claim.claimId,
    cohortHash: bundle.claim.cohortHash,
    formulaVersion: bundle.claim.formulaVersion,
    asOf: bundle.claim.asOf,
    rows,
    gates,
    matched: rows.every((r) => r.match),
  };
}
