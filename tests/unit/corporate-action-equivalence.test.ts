import { describe, expect, it } from "vitest";

import { corporateActionWarnings } from "@/app/editor/claims/[claimId]/page";
import {
  corporateActionVerdict,
  type CorporateActionVerdict,
} from "@/lib/pipeline/evaluate";

// The claims-review screen renders the pipeline's corporate-action verdicts
// as editor copy (plan Task 34, Task 35 carry): its display twin
// (`corporateActionWarnings`) must decide exactly what the pipeline's
// `corporateActionVerdict` decides — a suppression in the pipeline is a
// suppression chip in the console, a beyond-24 h warning is a note, and a
// clear verdict renders nothing. This pin fails when either side's branch
// structure drifts.

const NOW = Date.parse("2026-12-06T12:00:00.000Z");
const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

type Entry = {
  issuerId: string;
  pendingMultiplier: number | null;
  activationDateTime: string | null;
};

const entry = (over: Partial<Entry> = {}): Entry => ({
  issuerId: "paxos-ecosystem",
  pendingMultiplier: 2,
  activationDateTime: "2026-12-06T15:00:00.000Z",
  ...over,
});

/** One row per §6/§9.2 branch: the action the pipeline reaches and the
 * warning level the editor twin must show for the same check. */
const CASES: {
  name: string;
  entry: Entry;
  action: CorporateActionVerdict["action"];
  level: "suppressed" | "note" | "none";
}[] = [
  {
    name: "no pending multiplier clears",
    entry: entry({ pendingMultiplier: null, activationDateTime: null }),
    action: "clear",
    level: "none",
  },
  {
    name: "unparseable activation suppresses",
    entry: entry({ activationDateTime: "not-a-date" }),
    action: "suppress",
    level: "suppressed",
  },
  {
    name: "activation inside the ±15-minute pause suppresses",
    entry: entry({ activationDateTime: new Date(NOW - 5 * 60_000).toISOString() }),
    action: "suppress",
    level: "suppressed",
  },
  {
    name: "pending within 24 h suppresses",
    entry: entry({ activationDateTime: new Date(NOW + 3 * HOUR_MS).toISOString() }),
    action: "suppress",
    level: "suppressed",
  },
  {
    name: "pending beyond 24 h is a note, not a suppression",
    entry: entry({ activationDateTime: new Date(NOW + 25 * HOUR_MS).toISOString() }),
    action: "clear",
    level: "note",
  },
  {
    name: "multiplier applied inside the 7-day window suppresses",
    entry: entry({ activationDateTime: new Date(NOW - 2 * DAY_MS).toISOString() }),
    action: "break",
    level: "suppressed",
  },
  {
    name: "multiplier applied beyond the window clears",
    entry: entry({ activationDateTime: new Date(NOW - 8 * DAY_MS).toISOString() }),
    action: "clear",
    level: "none",
  },
];

describe("corporate-action display twin", () => {
  it("editor warning levels match the pipeline verdicts branch for branch", () => {
    for (const { name, entry, action, level } of CASES) {
      const verdict = corporateActionVerdict(entry, NOW);
      expect(verdict.action, name).toBe(action);

      const warnings = corporateActionWarnings([entry], NOW);
      const level_ = warnings.length === 0 ? "none" : warnings[0].level;
      expect(level_, name).toBe(level);
    }
  });

  it("suppress and break both stop publication in the pipeline, and the console shows the suppression chip for either", () => {
    for (const { name, entry } of CASES) {
      const verdict = corporateActionVerdict(entry, NOW);
      if (verdict.action === "clear") continue;
      const warnings = corporateActionWarnings([entry], NOW);
      expect(warnings[0]?.level, name).toBe("suppressed");
    }
  });

  it("the beyond-24h note carries the activation timestamp", () => {
    const warnings = corporateActionWarnings([CASES[4].entry], NOW);
    expect(warnings[0]?.text).toContain("2026-12-07T13:00:00.000Z");
  });
});
