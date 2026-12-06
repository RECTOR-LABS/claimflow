import { EXCESS_GATE, MIN_BUCKETS, Z_GATE } from "@/lib/formula/constants";
import type { Status } from "@/lib/status";

// Publication gates (SPEC-BE §9.1, in the spec's order): a pure
// classification from computed values to the closed §9.2 status. VERIFIED
// requires every gate; the first failing gate in §9.1 order names the
// outcome and `failedGate`. The pipeline short-circuits data-quality paths
// (venue floors, corporate action, unit checks) before calling this, so the
// boolean inputs here reflect the state at gate time; the pure function
// still carries every branch so the gate order is testable in isolation.

export type GateInput = {
  /** Robust score z_i(t) — the |z| ≥ 3 gate. */
  z: number;
  /** Excess path divergence E_i(t) — the ≥ 25 bp gate. */
  excess: number;
  /** Three consecutive same-sign snapshots ≥ 5 min apart on one cohortHash. */
  persistenceOk: boolean;
  /** ≥ 1 qualified venue ticker (volume/spread/recency floors). */
  venuesQualified: boolean;
  /** Verified units (decimals agreement across providers). */
  unitsVerified: boolean;
  /** No unresolved corporate action. */
  corporateActionClear: boolean;
  /** Complete bucket count — the ≥ 100 gate. */
  bucketCount: number;
};

export type GateResult = {
  status: Status;
  failedGate?: string;
};

/**
 * Evaluate the §9.1 publication gates in the spec's order: ≥ 100 complete
 * buckets · |z| ≥ 3 · E ≥ 25 bp · persistence · fresh qualified venues ·
 * verified units · no unresolved corporate action. (The remaining §9.1
 * precondition — ≥ 4 eligible issuers — is guaranteed by the cohort freeze
 * and never reaches the gates.) Gates that fail honestly produce NO_CLAIM:
 * the member was evaluated and found below the evidence bar.
 */
export function applyGates(input: GateInput): GateResult {
  if (input.bucketCount < MIN_BUCKETS) {
    return { status: "INSUFFICIENT_DATA", failedGate: "buckets" };
  }
  if (Math.abs(input.z) < Z_GATE) {
    return { status: "NO_CLAIM", failedGate: "robustScore" };
  }
  if (input.excess < EXCESS_GATE) {
    return { status: "NO_CLAIM", failedGate: "excess" };
  }
  if (!input.persistenceOk) {
    return { status: "NO_CLAIM", failedGate: "persistence" };
  }
  if (!input.venuesQualified) {
    return { status: "LOW_LIQUIDITY", failedGate: "venues" };
  }
  if (!input.unitsVerified) {
    return { status: "UNIT_UNVERIFIED", failedGate: "units" };
  }
  if (!input.corporateActionClear) {
    return { status: "CORPORATE_ACTION_PENDING", failedGate: "corporateAction" };
  }
  return { status: "VERIFIED" };
}
