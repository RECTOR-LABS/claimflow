import { createHash } from "node:crypto";

// Cohort freeze (SPEC-BE §3.4 step 7, ADR-007): the ratified cohortHash pins
// issuer membership, target token, baseHour, and formulaVersion before any
// calculation. Persistence (three consecutive same-sign snapshots) and every
// downstream computation are bound to this hash — any change to any pinned
// input yields a new hash and resets persistence to zero.

export const FORMULA_VERSION = "return-path-v1";

export type FrozenCohort = {
  canonicalId: string;
  targetIssuerId: string;
  issuerIds: string[];
  baseHour: number;
  formulaVersion: string;
  cohortHash: string;
};

/**
 * JSON.stringify with object keys sorted recursively — same value, same
 * string, regardless of property insertion order. Arrays keep their order
 * (they are positional, not keyed).
 */
export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).sort(
      ([a], [b]) => (a < b ? -1 : 1),
    );
    return `{${entries
      .map(([key, member]) => `${JSON.stringify(key)}:${stableStringify(member)}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

/**
 * Freeze the cohort: issuer ids are sorted (membership is a set), and the
 * hash is taken over the pinned inputs only — never the wall clock, never
 * any computed value.
 */
export function freezeCohort(input: {
  canonicalId: string;
  targetIssuerId: string;
  issuerIds: string[];
  baseHour: number;
  formulaVersion?: string;
}): FrozenCohort {
  const issuerIds = [...input.issuerIds].sort();
  const formulaVersion = input.formulaVersion ?? FORMULA_VERSION;
  const pinned = {
    issuerIds,
    targetIssuerId: input.targetIssuerId,
    baseHour: input.baseHour,
    formulaVersion,
  };
  return {
    canonicalId: input.canonicalId,
    targetIssuerId: input.targetIssuerId,
    issuerIds,
    baseHour: input.baseHour,
    formulaVersion,
    cohortHash: createHash("sha256").update(stableStringify(pinned)).digest("hex"),
  };
}
