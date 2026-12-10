import { describe, expect, it } from "vitest";
import { cohortHasDrifted } from "@/lib/cron/jobs";
import { freezeCohort } from "@/lib/cohort/freeze";
import { CHART_WINDOW_MS } from "@/lib/formula/constants";

const BASE_HOUR = Date.UTC(2026, 11, 3, 8); // 2026-12-03T08:00Z

function frozenCohort() {
  return freezeCohort({
    canonicalId: "rwa-nvidia",
    targetIssuerId: "ondo",
    issuerIds: ["ondo", "tether-gold"],
    baseHour: BASE_HOUR,
  });
}

describe("cohortHasDrifted baseHour expiry", () => {
  it("reports no drift for a pinned baseHour still inside the 7-day window", async () => {
    const cohort = { ...frozenCohort(), issuerTokenIds: ["nvidia", "paxg"] };
    const drifted = await cohortHasDrifted(
      cohort,
      new Map([
        ["nvidia", "ondo"],
        ["paxg", "tether-gold"],
      ]),
      ["ondo", "tether-gold"],
      "ondo",
      BASE_HOUR + CHART_WINDOW_MS - 3_600_000,
    );
    expect(drifted).toBe(false);
  });

  it("reports drift once the pinned baseHour has aged out of the window", async () => {
    const cohort = { ...frozenCohort(), issuerTokenIds: ["nvidia", "paxg"] };
    const drifted = await cohortHasDrifted(
      cohort,
      new Map([
        ["nvidia", "ondo"],
        ["paxg", "tether-gold"],
      ]),
      ["ondo", "tether-gold"],
      "ondo",
      BASE_HOUR + CHART_WINDOW_MS,
    );
    expect(drifted).toBe(true);
  });
});
