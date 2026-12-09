import { render, screen, cleanup, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import axe from "axe-core";
import type { AxeResults } from "axe-core";

// axe-core probes the canvas for its color metrics; jsdom has no 2D
// context and logs a "Not implemented" error on every probe.
HTMLCanvasElement.prototype.getContext = vi.fn(() => null);

import { RwaSelector } from "@/components/workspace/rwa-selector";
import {
  CohortTable,
  InsufficientCohortNotice,
  DayOneGateStatus,
} from "@/components/workspace/cohort-table";
import { EvaluationStatus } from "@/components/workspace/evaluation-status";
import { FloorWarnings } from "@/components/workspace/floor-warnings";
import { BudgetWidget } from "@/components/watchlist/budget-widget";
import { statusMessage } from "@/lib/status";
import { workspaceLead } from "@/lib/reader";
import { formatUsd } from "@/lib/format";
import { FORMULA_VERSION } from "@/lib/cohort/freeze";
import { apiFetch, ApiContractError } from "@/lib/api/client";
import RwaPage from "@/app/rwa/[id]/page";
import MethodologyPage from "@/app/methodology/page";

vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  apiFetch: vi.fn(),
}));

// Create elements without JSX: vitest compiles .ts (not .tsx) here, and the
// brief pins this exact filename.

const floors = [
  { key: "minVolumeUsd", label: "Min venue volume (24 h USD)", threshold: 10_000 },
  { key: "maxSpreadPct", label: "Max bid-ask spread (%)", threshold: 2 },
  { key: "maxTradeAgeMin", label: "Max trade age (min)", threshold: 15 },
  { key: "maxFetchAgeMin", label: "Max venue fetch age (min)", threshold: 5 },
];

const cohort = (over: Partial<Parameters<typeof CohortTable>[0]["cohort"]> = {}) => ({
  rwaId: "wrapped-bitcoin",
  cohortHash: "abc123",
  baseHour: 14,
  formulaVersion: FORMULA_VERSION,
  createdAt: "2026-12-05T00:00:00.000Z",
  completeBucketCount: 120,
  issuers: ["issuer-a", "issuer-b", "issuer-c", "issuer-d"],
  networks: [
    {
      coinId: "issuer-a",
      networks: [
        { network: "solana", address: "So1ana" },
        { network: "ethereum", address: "0xeth" },
      ],
    },
    { coinId: "issuer-b", networks: [{ network: "ethereum", address: "0xb" }] },
  ],
  floors,
  exclusions: [],
  ...over,
});

const evaluation = (over: Partial<Parameters<typeof EvaluationStatus>[0]["evaluation"]> = {}) => ({
  rwaId: "wrapped-bitcoin",
  status: "NO_CLAIM" as const,
  cohortHash: "abc123",
  asOf: "2026-12-05T12:00:00.000Z",
  pathPoints: [],
  persistence: [],
  persistenceStatus: { count: 0, ok: false },
  ...over,
});

const rwas = {
  rwas: [
    { id: "wrapped-bitcoin", symbol: "WBTC", name: "Wrapped Bitcoin", assetType: "RWA" },
    { id: "tokenized-gold", symbol: "XAUT", name: "Tether Gold", assetType: "RWA" },
    { id: "perena-unitas", symbol: "UNIT", name: "Perena Unitas", assetType: "RWA" },
  ],
};

const NOW = "2026-12-05T12:00:00.000Z";
const minutesAgoIso = (min: number) =>
  new Date(Date.parse(NOW) - min * 60_000).toISOString();

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("InsufficientCohortNotice", () => {
  it("insufficient cohort shows N found and four required with exclusion reasons", () => {
    render(
      createElement(InsufficientCohortNotice, {
        issuers: ["issuer-a", "issuer-b", "issuer-c"],
        exclusions: [
          { issuerId: "issuer-d", reason: "WIDE_SPREAD" },
          { issuerId: "issuer-e", reason: "LOW_LIQUIDITY" },
        ],
      }),
    );
    expect(
      screen.getByText("Insufficient peer cohort: 3 issuers found; four required."),
    ).toBeTruthy();
    // every exclusion reason is named, never hidden behind a count
    expect(screen.getByText("WIDE_SPREAD")).toBeTruthy();
    expect(screen.getByText(statusMessage("LOW_LIQUIDITY"))).toBeTruthy();
    expect(screen.getByText("issuer-d")).toBeTruthy();
    expect(screen.getByText("issuer-e")).toBeTruthy();
  });
});

describe("EvaluationStatus", () => {
  it("stale snapshot renders its visible age", () => {
    render(
      createElement(EvaluationStatus, {
        evaluation: evaluation({ asOf: minutesAgoIso(23) }),
        now: NOW,
      }),
    );
    expect(screen.getByText(/23 min ago/)).toBeTruthy();
  });

  it("renders the §9.2 status: the typed message at layer 1, the enum inside the disclosure", () => {
    render(
      createElement(EvaluationStatus, {
        evaluation: evaluation({ status: "INSUFFICIENT_DATA" }),
        now: NOW,
      }),
    );
    const details = document.querySelector("details");
    expect(details).toBeTruthy();
    expect(details!.open).toBe(false);
    // the typed sentence leads at layer 1 (the gallery state repeats it inside)
    const outside = screen
      .getAllByText(statusMessage("INSUFFICIENT_DATA"))
      .filter((el) => !details!.contains(el));
    expect(outside.length).toBeGreaterThanOrEqual(1);
    // the enum lives in the disclosure, not on the lead layer
    expect(within(details!).getByText("INSUFFICIENT_DATA")).toBeTruthy();
  });

  it("evaluation status disclosure carries the enum, gate outcome and cohort hash", () => {
    render(
      createElement(EvaluationStatus, {
        evaluation: evaluation({
          cohortHash: "0f1e2d3c4b5a6978",
          gate: { status: "LOW_LIQUIDITY" },
        }),
        now: NOW,
      }),
    );
    const details = document.querySelector("details");
    expect(details).toBeTruthy();
    expect(within(details!).getByText("NO_CLAIM")).toBeTruthy();
    expect(within(details!).getByText("0f1e2d3c4b5a")).toBeTruthy();
    expect(within(details!).getByText("LOW_LIQUIDITY")).toBeTruthy();
  });
});

describe("DayOneGateStatus", () => {
  it("pre-ratification workspace explains the day-1 gate status, never a broken look", () => {
    render(createElement(DayOneGateStatus));
    expect(
      screen.getByRole("heading", { name: /No ratified cohort yet/ }),
    ).toBeTruthy();
    // honest label: the copy names both possible causes, never asserts
    // "gates not cleared" as fact when the cohort read may have failed
    expect(
      screen.getByText(/may not all have cleared, or the cohort service may be unreachable/),
    ).toBeTruthy();
    // the G1–G8 gate checklist renders as named rows
    for (const gate of ["G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8"]) {
      expect(screen.getByText(gate)).toBeTruthy();
    }
    expect(screen.getByText(/ratified by RECTOR/i)).toBeTruthy();
  });
});

describe("RwaSelector", () => {
  it("selector lists canonical rwas from the api", () => {
    render(
      createElement(RwaSelector, {
        rwas: rwas.rwas,
        selectedId: "wrapped-bitcoin",
      }),
    );
    for (const r of rwas.rwas) {
      const link = screen.getByRole("link", { name: new RegExp(r.name) });
      expect(link.getAttribute("href")).toBe(`/rwa/${r.id}`);
    }
    // the selected member is marked, not just styled
    expect(
      screen
        .getByRole("link", { name: /Wrapped Bitcoin/ })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(
      screen.getByRole("link", { name: /Tether Gold/ }).getAttribute("aria-current"),
    ).toBeNull();
  });
});

describe("CohortTable", () => {
  it("renders pinned columns with the Solana marker, floors inline and badges", () => {
    render(createElement(CohortTable, { cohort: cohort() }));
    expect(screen.getByText("issuer-a")).toBeTruthy();
    // Solana-deployment marker and target token address per issuer
    expect(screen.getByText("Solana deployed")).toBeTruthy();
    expect(screen.getByTitle("So1ana")).toBeTruthy();
    // floor thresholds render once below the table with their direction
    expect(screen.getAllByText("≥ $10,000")).toHaveLength(1);
    expect(screen.getAllByText("≤ 2")).toHaveLength(1);
    // member status badge
    expect(screen.getAllByText("Member")).toHaveLength(4);
  });

  it("base hour renders the human UTC hour for an epoch-ms pin, never the raw number", () => {
    render(
      createElement(CohortTable, { cohort: cohort({ baseHour: 1796709600000 }) }),
    );
    const caption = screen.getByText(/Frozen cohort/).textContent ?? "";
    expect(caption).toContain("2026-12-08 06:00 UTC");
    expect(caption).not.toContain("1796709600000");
  });

  it("renders exclusion reason codes as badges", () => {
    render(
      createElement(CohortTable, {
        cohort: cohort({
          issuers: ["issuer-a", "issuer-x"],
          exclusions: [{ issuerId: "issuer-x", reason: "CORPORATE_ACTION_PENDING" }],
        }),
      }),
    );
    expect(screen.getByText("CORPORATE_ACTION_PENDING")).toBeTruthy();
    expect(screen.getAllByText("Member")).toHaveLength(1);
  });
});

describe("FloorWarnings", () => {
  it("renders threshold and observed value inline", () => {
    render(
      createElement(FloorWarnings, {
        floors,
        observed: { minVolumeUsd: 8_214, maxSpreadPct: 0.4 },
      }),
    );
    expect(screen.getByText(`Observed ${formatUsd(8_214)}`)).toBeTruthy();
    expect(screen.getByText("≥ $10,000")).toBeTruthy();
    expect(screen.getByText(/0\.40%/)).toBeTruthy();
    // an unobserved floor says so, never a bare dash (two floors unobserved)
    expect(screen.getAllByText(/No observation recorded/)).toHaveLength(2);
  });
});

describe("RwaPage", () => {
  /** Mock apiFetch to serve the workspace reads from the fixtures above. */
  const serveFixtures = () =>
    vi
      .mocked(apiFetch)
      .mockImplementation((path) => {
        if (path === "/api/rwas") return Promise.resolve(rwas);
        if (path === "/api/rwas/wrapped-bitcoin/cohort")
          return Promise.resolve(cohort());
        if (path === "/api/rwas/wrapped-bitcoin/evaluation")
          return Promise.resolve(evaluation());
        return Promise.reject(new ApiContractError(`unmocked path ${path}`));
      });

  it("renders plain lead, selector, cohort review and evaluation status", async () => {
    serveFixtures();
    render(await RwaPage({ params: Promise.resolve({ id: "wrapped-bitcoin" }) }));
    expect(screen.getByRole("heading", { name: "Wrapped Bitcoin" })).toBeTruthy();
    // the lead is a plain sentence derived from the typed state, not the enum
    expect(screen.getByTestId("workspace-lead").textContent).toBe(
      workspaceLead("NO_CLAIM"),
    );
    expect(screen.getByRole("link", { name: /Tether Gold/ })).toBeTruthy();
    expect(screen.getByText("issuer-a")).toBeTruthy();
    // the budget widget and its ≤ 75 figure are off the workspace entirely
    expect(screen.queryByText(/≤ 75/)).toBeNull();
    expect(screen.queryByText(/Budget/i)).toBeNull();
  });

  it("no cohort (pre-ratification) renders the day-1 gate status, never a broken look", async () => {
    serveFixtures();
    vi.mocked(apiFetch).mockImplementation((path) => {
      if (path === "/api/rwas") return Promise.resolve(rwas);
      return Promise.reject(new ApiContractError(`GET ${path} failed with status 404`));
    });
    render(await RwaPage({ params: Promise.resolve({ id: "wrapped-bitcoin" }) }));
    expect(screen.getByText(/No ratified cohort yet/)).toBeTruthy();
    // the collapsed cohort-error path keeps the honest label: it never
    // claims the gates failed when the fetch itself may have failed
    expect(
      screen.getByText(/may not all have cleared, or the cohort service may be unreachable/),
    ).toBeTruthy();
    expect(screen.getByText("G3")).toBeTruthy();
  });

  it("axe reports zero critical or serious violations on the rendered page", async () => {
    serveFixtures();
    const { container } = render(
      await RwaPage({ params: Promise.resolve({ id: "wrapped-bitcoin" }) }),
    );
    expect(screen.getByRole("heading", { name: "Wrapped Bitcoin" })).toBeTruthy();
    const { promise, resolve, reject } = Promise.withResolvers<AxeResults>();
    axe.run(
      container,
      { resultTypes: ["violations"] },
      (err, r) => (err ? reject(err) : resolve(r)),
    );
    const results = await promise;
    const serious = results.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    expect(serious).toEqual([]);
  });
});

describe("BudgetWidget degradation", () => {
  it("rejected usage degrades to the labeled budget-unavailable state", async () => {
    vi.mocked(apiFetch).mockRejectedValue(
      new ApiContractError("GET /api/key-usage failed with status 503"),
    );
    render(await BudgetWidget());
    expect(screen.getByText(/Budget unavailable/)).toBeTruthy();
    expect(screen.getByText(/≤ 25 external calls per member per evaluation/)).toBeTruthy();
  });
});

describe("MethodologyPage", () => {
  it("renders the formula constants, gates and prohibited terms", async () => {
    // The route is request-time now: BudgetWidget reads /api/key-usage at
    // render; serve the usage ledger fixture (pattern of
    // tests/component/methodology.test.ts).
    vi.mocked(apiFetch).mockResolvedValue({
      calls: [{ provider: "coingecko", endpoint: "/coins/markets", count: 42 }],
      remaining: 49_958,
      projection: { perCycle: 25, raw14d: 25_200, withContingency: 37_800 },
    });
    render(await MethodologyPage());
    expect(screen.getByText("0.0001")).toBeTruthy();
    expect(screen.getByText("1.4826")).toBeTruthy();
    expect(screen.getByText("|z| ≥ 3")).toBeTruthy();
    expect(screen.getByText("≥ 25 bp")).toBeTruthy();
    expect(screen.getByText("100")).toBeTruthy();
    expect(screen.getByText("144")).toBeTruthy();
    // the frozen formula version versions the page (header and footer pin)
    expect(screen.getAllByText(FORMULA_VERSION)).toHaveLength(2);
    // editorial policy: prohibited and required vocabulary
    expect(screen.getByText("mispricing")).toBeTruthy();
    expect(screen.getByText("arbitrage")).toBeTruthy();
    expect(screen.getByText("dislocation")).toBeTruthy();
    expect(screen.getAllByText(/robust score, not a probability/)).toHaveLength(2);
  });
});
