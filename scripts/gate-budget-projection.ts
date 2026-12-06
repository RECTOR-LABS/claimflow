import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { projectBudget } from "../src/lib/budget/projection";

// Gate G8 — budget projection (Day-1 gate step, SPEC-BE §4.4). Offline: it
// reads the G1 Analyst-key receipt for the plan credit and asserts the
// 14-day projection with 50% contingency stays under the 60,000-call gate
// ceiling and under 8% of the monthly credit. A failure means the cadence
// or the watchlist size must shrink — never the gates ("Reduce cadence or
// K, not gates").

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const G1_RECEIPT_PATH = `${ROOT}/evidence/day-1/g1-analyst-key.json`;
const EVIDENCE_PATH = `${ROOT}/evidence/day-1/g8-budget-projection.json`;

const MEMBERS = 3;
const PER_EVAL_CALLS = 25;
const CYCLES_PER_DAY = 24;
const DAYS = 14;
const CONTINGENCY = 0.5;
const G8_CEILING = 60_000;
const MAX_CREDIT_SHARE = 0.08;

function run(): void {
  const receipt = JSON.parse(readFileSync(G1_RECEIPT_PATH, "utf8")) as {
    monthly_call_credit: number;
    checkedAt: string;
  };
  const monthlyCallCredit = receipt.monthly_call_credit;

  const projection = projectBudget(
    MEMBERS,
    PER_EVAL_CALLS,
    CYCLES_PER_DAY,
    DAYS,
    CONTINGENCY,
  );

  const creditCeiling = MAX_CREDIT_SHARE * monthlyCallCredit;
  const underGateCeiling = projection.withContingency < G8_CEILING;
  const underCreditShare = projection.withContingency <= creditCeiling;
  const pass = underGateCeiling && underCreditShare;

  const evidence = {
    gate: "G8",
    checkedAt: new Date().toISOString(),
    inputs: {
      members: MEMBERS,
      perEvalCalls: PER_EVAL_CALLS,
      cyclesPerDay: CYCLES_PER_DAY,
      days: DAYS,
      contingency: CONTINGENCY,
    },
    projection,
    monthlyCallCredit,
    passCriteria: {
      underGateCeiling: {
        limit: G8_CEILING,
        criterion: "withContingency < 60000",
        pass: underGateCeiling,
      },
      underCreditShare: {
        limit: creditCeiling,
        criterion: "withContingency ≤ 0.08 × monthly_call_credit",
        pass: underCreditShare,
      },
    },
    g1ReceiptCheckedAt: receipt.checkedAt,
    pass,
  };
  writeFileSync(EVIDENCE_PATH, `${JSON.stringify(evidence, null, 2)}\n`);
  console.log(
    `G8 projection: ${projection.raw14d} raw, ${projection.withContingency} with contingency — ceiling 60000, credit share limit ${creditCeiling} (credit ${monthlyCallCredit}): ${pass ? "PASS" : "FAIL"}`,
  );
  console.log(`wrote ${EVIDENCE_PATH}`);

  if (!pass) {
    console.error(
      "G8 FAIL: reduce cadence or K, not gates — BLOCKED to RECTOR",
    );
    process.exit(1);
  }
}

run();
