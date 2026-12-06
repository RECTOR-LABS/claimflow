// Budget projection (SPEC-BE §4.4, gate G8): the ≤ 25-calls-per-evaluation
// ceiling projected over the K = 3 watchlist, hourly cycles, 14 days, with
// the 50% planning contingency. Pure arithmetic — the gate script asserts
// the result against the G8 ceiling (< 60,000) and the plan-credit share.

export type BudgetProjection = {
  perCycle: number;
  raw14d: number;
  withContingency: number;
};

export function projectBudget(
  members: number,
  perEvalCalls: number,
  cyclesPerDay: number,
  days: number,
  contingency: number,
): BudgetProjection {
  const perCycle = members * perEvalCalls;
  const raw14d = perCycle * cyclesPerDay * days;
  const withContingency = raw14d * (1 + contingency);
  return { perCycle, raw14d, withContingency };
}
