import { render, screen, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Fragment, createElement } from "react";
import axe from "axe-core";
import type { AxeResults } from "axe-core";

// axe-core probes the canvas for its color metrics; jsdom has no 2D
// context and logs a "Not implemented" error on every probe.
HTMLCanvasElement.prototype.getContext = vi.fn(() => null);

import { WatchlistRow } from "@/components/watchlist/watchlist-row";
import { EmptyScreen } from "@/components/states/empty-screen";
import { STATUS_VALUES, statusMessage } from "@/lib/status";
import { formatRobustScore } from "@/lib/format";
import { BudgetWidget } from "@/components/watchlist/budget-widget";
import WatchlistPage from "@/app/page";
import { GeckoTerminalAttribution } from "@/components/attribution/gecko-terminal-attribution";
import { apiFetch, ApiContractError } from "@/lib/api/client";

vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  apiFetch: vi.fn(),
}));

// WatchlistPage renders <BudgetWidget /> as JSX; React cannot render the
// async server component in jsdom, so the page tests flip stubBudgetWidget
// to route the JSX element to a stub (the widget itself is exercised
// against the real component in "BudgetWidget" above, which awaits it
// directly).
const stub = vi.hoisted(() => ({ budgetWidget: false }));
vi.mock("@/components/watchlist/budget-widget", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("@/components/watchlist/budget-widget")
    >();
  return {
    ...actual,
    BudgetWidget: () =>
      stub.budgetWidget
        ? createElement("section", { "data-testid": "budget-widget-stub" })
        : actual.BudgetWidget(),
  };
});

// Create elements without JSX: vitest compiles .ts (not .tsx) here, and the
// brief pins this exact filename.
const row = (over: Partial<Parameters<typeof WatchlistRow>[0]["row"]> = {}) => ({
  rwaId: "wrapped-bitcoin",
  slot: 1 as const,
  status: "blocked" as const,
  ...over,
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  stub.budgetWidget = false;
});

describe("WatchlistRow", () => {
  it("every row state renders a designed state", () => {
    render(
      createElement(
        Fragment,
        null,
        createElement(WatchlistRow, {
          row: row({ slot: 1, status: "monitoring", lastCycleAt: new Date().toISOString() }),
        }),
        createElement(WatchlistRow, {
          row: row({ slot: 2, status: "no-claim" }),
        }),
        createElement(WatchlistRow, {
          row: row({ slot: 3, status: "claim-detected", candidateZ: 3.42 }),
        }),
      ),
    );
    // monitoring shows pipeline progress, never a blank row
    expect(screen.getByText(/evaluation in flight/i)).toBeTruthy();
    // no-claim shows the rejection reason
    expect(screen.getByText(statusMessage("NO_CLAIM"))).toBeTruthy();
    // claim-detected shows the candidate |z| via the shared formatter
    expect(screen.getByText(`|z| = ${formatRobustScore(3.42)}`)).toBeTruthy();
  });

  it("blocked row shows the §9.2 reason text with visible thresholds", () => {
    render(
      createElement(WatchlistRow, {
        row: row({ blockedReason: "LOW_LIQUIDITY" }),
        thresholds: [
          { label: "24 h qualified volume", observed: "$8,214", limit: "≥ $10,000" },
        ],
      }),
    );
    expect(screen.getByText(statusMessage("LOW_LIQUIDITY"))).toBeTruthy();
    expect(screen.getByText("$8,214")).toBeTruthy();
    expect(screen.getByText("≥ $10,000")).toBeTruthy();
  });

  it("blocked row never renders blank", () => {
    for (const status of STATUS_VALUES) {
      render(createElement(WatchlistRow, { row: row({ blockedReason: status }) }));
      const reason = statusMessage(status);
      expect(reason.length).toBeGreaterThan(0);
      expect(screen.getByText(reason)).toBeTruthy();
      cleanup();
    }
  });

  it("cycle budget skip renders the budget copy on the row", () => {
    render(
      createElement(WatchlistRow, {
        row: row({ blockedReason: "CYCLE_BUDGET_REACHED" }),
      }),
    );
    expect(
      screen.getByText(
        /Cycle budget \(≤ 75 calls\) reached: wrapped-bitcoin skipped this cycle/,
      ),
    ).toBeTruthy();
    expect(screen.getByText(/skipped whole, never partially evaluated/i)).toBeTruthy();
  });

  it("all-members-blocked renders the hard stop on every row", () => {
    render(
      createElement(
        Fragment,
        null,
        createElement(WatchlistRow, { row: row({ slot: 1, blockedReason: "COINGECKO_REQUIRED" }) }),
        createElement(WatchlistRow, { row: row({ slot: 2, blockedReason: "COINGECKO_REQUIRED" }) }),
        createElement(WatchlistRow, { row: row({ slot: 3, blockedReason: "COINGECKO_REQUIRED" }) }),
      ),
    );
    expect(screen.getAllByText("Hard stop")).toHaveLength(3);
    expect(screen.getAllByText(statusMessage("COINGECKO_REQUIRED"))).toHaveLength(3);
  });
});

describe("EmptyScreen", () => {
  it("renders the display headline, body and CTA", () => {
    render(
      createElement(EmptyScreen, {
        title: "No watchlist members yet",
        body: "The editor has not ratified the K = 3 watchlist set.",
        cta: createElement("a", { href: "/methodology" }, "Read the methodology"),
      }),
    );
    expect(screen.getByRole("heading", { name: "No watchlist members yet" })).toBeTruthy();
    expect(screen.getByText(/has not ratified/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Read the methodology" })).toBeTruthy();
  });
});

describe("BudgetWidget", () => {
  const usage = {
    calls: [{ provider: "coingecko", endpoint: "/coins/markets", count: 42 }],
    remaining: 49_958,
    projection: { perCycle: 25, raw14d: 25_200, withContingency: 37_800 },
  };

  it("resolved usage renders the ledger, remaining and projection", async () => {
    vi.mocked(apiFetch).mockResolvedValue(usage);
    render(await BudgetWidget());
    expect(screen.getByText("42")).toBeTruthy();
    expect(screen.getByText("49,958")).toBeTruthy();
    expect(screen.getByText("37,800")).toBeTruthy();
  });

  it("rejected usage degrades to the labeled budget-unavailable state", async () => {
    vi.mocked(apiFetch).mockRejectedValue(
      new ApiContractError("GET /api/key-usage failed with status 503"),
    );
    render(await BudgetWidget());
    expect(screen.getByText(/Budget unavailable/)).toBeTruthy();
    expect(screen.getByText(/≤ 25 external calls per member per evaluation/)).toBeTruthy();
    expect(screen.getByText(/≤ 75 per cycle/)).toBeTruthy();
  });
});

describe("WatchlistPage", () => {
  beforeEach(() => {
    stub.budgetWidget = true;
  });
  const watchlist = {
    rows: [
      { rwaId: "wrapped-bitcoin", slot: 1 as const, status: "monitoring" },
      {
        rwaId: "tokenized-gold",
        slot: 2 as const,
        status: "blocked" as const,
        blockedReason: "LOW_LIQUIDITY",
      },
      {
        rwaId: "perena-unitas",
        slot: 3 as const,
        status: "claim-detected" as const,
        candidateZ: 3.42,
      },
    ],
  };
  const usage = {
    calls: [{ provider: "coingecko", endpoint: "/coins/markets", count: 42 }],
    remaining: 49_958,
    projection: { perCycle: 25, raw14d: 25_200, withContingency: 37_800 },
  };
  /** Mock apiFetch to serve both page reads from the fixtures above. */
  const serveFixtures = () =>
    vi
      .mocked(apiFetch)
      .mockImplementation((path) =>
        path === "/api/watchlist"
          ? Promise.resolve(watchlist)
          : Promise.resolve(usage),
      );

  it("attribution is present on the page", async () => {
    serveFixtures();
    render(await WatchlistPage());
    const credit = screen.getByRole("link", { name: /Data powered by CoinGecko/ });
    expect(credit.getAttribute("href")).toBe("https://www.coingecko.com/en/api/");
    // footer placement: the credit renders after the evidence sections
    expect(credit.closest("footer")).toBeTruthy();
    expect(screen.getByAltText("CoinGecko")).toBeTruthy();

    // GeckoTerminal credit (rendered adjacent to on-chain panels) carries
    // its own required copy and hyperlink
    render(createElement(GeckoTerminalAttribution));
    expect(
      screen.getByRole("link", { name: /On-chain data powered by GeckoTerminal/ })
        .getAttribute("href"),
    ).toBe("https://www.geckoterminal.com/");
    expect(screen.getByAltText("GeckoTerminal")).toBeTruthy();
  });

  it("renders the sorted evidence rows over the fixtures", async () => {
    serveFixtures();
    render(await WatchlistPage());
    expect(screen.getByRole("heading", { name: "ClaimFlow" })).toBeTruthy();
    expect(screen.getByText("wrapped-bitcoin")).toBeTruthy();
    expect(screen.getByText("tokenized-gold")).toBeTruthy();
    expect(screen.getByText(statusMessage("LOW_LIQUIDITY"))).toBeTruthy();
    expect(screen.getByText(`|z| = ${formatRobustScore(3.42)}`)).toBeTruthy();
  });

  it("axe reports zero critical or serious violations on the rendered page", async () => {
    serveFixtures();
    const { container } = render(await WatchlistPage());
    // Render-presence guard: a silently empty render must not pass the gate.
    expect(screen.getByRole("heading", { name: "ClaimFlow" })).toBeTruthy();
    expect(screen.getByTestId("budget-widget-stub")).toBeTruthy();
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

  it("axe reports zero critical or serious violations on the budget widget", async () => {
    vi.mocked(apiFetch).mockResolvedValue(usage);
    const { container } = render(await BudgetWidget());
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
