import { expect, it } from "vitest";
import { evidenceGrade, type EvidenceGradeInput } from "@/lib/formula/grade";

function input(overrides: Partial<EvidenceGradeInput> = {}): EvidenceGradeInput {
  return {
    completeBuckets: 144,
    issuerCount: 5,
    qualifiedVenueVolumeUsd: 50_000,
    quoteDifference: 0.0075,
    tolerance: 0.0075,
    ...overrides,
  };
}

it("grade A requires 144 buckets five issuers fifty thousand and 075 percent", () => {
  expect(evidenceGrade(input())).toBe("A");
  // Every A threshold is inclusive at the boundary and stays A above it.
  expect(evidenceGrade(input({ completeBuckets: 200 }))).toBe("A");
  expect(evidenceGrade(input({ qualifiedVenueVolumeUsd: 60_000 }))).toBe("A");
  // One step below any A requirement drops the claim out of A.
  expect(evidenceGrade(input({ completeBuckets: 143 }))).not.toBe("A");
  expect(evidenceGrade(input({ issuerCount: 4 }))).not.toBe("A");
  expect(
    evidenceGrade(input({ qualifiedVenueVolumeUsd: 49_999.99 })),
  ).not.toBe("A");
  expect(evidenceGrade(input({ quoteDifference: 0.0076 }))).not.toBe("A");
});

it("grade B boundaries", () => {
  const floor = input({
    completeBuckets: 100,
    issuerCount: 4,
    qualifiedVenueVolumeUsd: 10_000,
    quoteDifference: 0.02,
    tolerance: 0.02,
  });
  expect(evidenceGrade(floor)).toBe("B");

  expect(
    evidenceGrade(input({ completeBuckets: 99, issuerCount: 4, qualifiedVenueVolumeUsd: 10_000, quoteDifference: 0.02, tolerance: 0.02 })),
  ).toBeNull();
  expect(
    evidenceGrade(input({ completeBuckets: 100, issuerCount: 3, qualifiedVenueVolumeUsd: 10_000, quoteDifference: 0.02, tolerance: 0.02 })),
  ).toBeNull();
  expect(
    evidenceGrade(input({ completeBuckets: 100, issuerCount: 4, qualifiedVenueVolumeUsd: 9_999.99, quoteDifference: 0.02, tolerance: 0.02 })),
  ).toBeNull();
});

it("no grade when quote difference exceeds tolerance", () => {
  expect(
    evidenceGrade(
      input({
        completeBuckets: 100,
        issuerCount: 4,
        qualifiedVenueVolumeUsd: 10_000,
        quoteDifference: 0.02,
        tolerance: 0.0075,
      }),
    ),
  ).toBeNull();
});
