import { expect, it } from "vitest";
import { projectBudget } from "@/lib/budget/projection";

// Budget projection (SPEC-BE §4.4, gate G8): 3 members × 25 calls, hourly
// cycles over 14 days, 50% contingency.

it("projects the documented known answer", () => {
  expect(projectBudget(3, 25, 24, 14, 0.5)).toEqual({
    perCycle: 75,
    raw14d: 25_200,
    withContingency: 37_800,
  });
});

it("scales linearly in members and cycles", () => {
  expect(projectBudget(1, 25, 24, 14, 0)).toEqual({
    perCycle: 25,
    raw14d: 8_400,
    withContingency: 8_400,
  });
});
