import { expect, it } from "vitest";
import { FORMULA_VERSION, freezeCohort } from "@/lib/cohort/freeze";

// Cohort freeze (SPEC-BE §3.4 step 7, ADR-007): the cohortHash pins issuer
// membership, target, baseHour, and formulaVersion before any calculation.

const BASE_INPUT = {
  canonicalId: "rwa-gold",
  targetIssuerId: "issuer-a",
  issuerIds: ["issuer-a", "issuer-b", "issuer-c", "issuer-d"],
  baseHour: 1_765_000_000_000,
};

it("cohort hash is stable for the same inputs", () => {
  const first = freezeCohort({ ...BASE_INPUT });
  const second = freezeCohort({ ...BASE_INPUT });
  expect(second).toEqual(first);
  expect(second.cohortHash).toMatch(/^[0-9a-f]{64}$/);
  expect(second.formulaVersion).toBe(FORMULA_VERSION);
});

it("membership base hour or formula version change yields a new hash", () => {
  const baseline = freezeCohort({ ...BASE_INPUT });

  const newMembership = freezeCohort({
    ...BASE_INPUT,
    issuerIds: ["issuer-a", "issuer-b", "issuer-c", "issuer-e"],
  });
  const newBaseHour = freezeCohort({ ...BASE_INPUT, baseHour: 1_765_003_600_000 });
  const newFormula = freezeCohort({
    ...BASE_INPUT,
    formulaVersion: "return-path-v2",
  });

  for (const variant of [newMembership, newBaseHour, newFormula]) {
    expect(variant.cohortHash).not.toBe(baseline.cohortHash);
  }
});

it("issuer ids are sorted before hashing", () => {
  const unsorted = freezeCohort({
    ...BASE_INPUT,
    issuerIds: ["issuer-d", "issuer-a", "issuer-c", "issuer-b"],
  });
  const sorted = freezeCohort({ ...BASE_INPUT });
  expect(unsorted.issuerIds).toEqual(sorted.issuerIds);
  expect(unsorted.cohortHash).toBe(sorted.cohortHash);
});
