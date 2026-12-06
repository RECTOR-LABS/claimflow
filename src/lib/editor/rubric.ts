// The originality rubric contract (§11.2): 5 questions × 0–2, publish
// requires ≥ 8/10 with no zero answer. A pure leaf: both the §11.2 routes
// (through src/lib/editor/port.ts, which re-exports it) and the editor's
// client-side rubric import it — a client component must never reach the
// port module, whose runtime imports bind the database.

/** The rubric's shape and publish gate, verbatim from Task 17's port. */
export const ORIGINALITY_RUBRIC = {
  questions: 5,
  scale: { min: 0, max: 2 },
  publishMinTotal: 8,
  forbidZeroAnswers: true,
} as const;
