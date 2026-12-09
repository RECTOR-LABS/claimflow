import { render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import axe from "axe-core";
import type { AxeResults } from "axe-core";

// axe-core probes the canvas for its color metrics; jsdom has no 2D
// context and logs a "Not implemented" error on every probe.
HTMLCanvasElement.prototype.getContext = vi.fn(() => null);

import { BudgetWidget } from "@/components/watchlist/budget-widget";
import MethodologyPage from "@/app/methodology/page";
import { apiFetch, ApiContractError } from "@/lib/api/client";

vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  apiFetch: vi.fn(),
}));

const usage = {
  calls: [{ provider: "coingecko", endpoint: "/coins/markets", count: 42 }],
  remaining: 49_958,
  projection: { perCycle: 25, raw14d: 25_200, withContingency: 37_800 },
};

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("BudgetWidget", () => {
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

describe("MethodologyPage", () => {
  it("budget panel renders the ledger caps and projection on methodology", async () => {
    vi.mocked(apiFetch).mockResolvedValue(usage);
    const { container } = render(await MethodologyPage());
    expect(screen.getByRole("heading", { name: "Call budget" })).toBeTruthy();
    expect(screen.getByText("≤ 75 per cycle · ≤ 25 per member")).toBeTruthy();
    expect(screen.getByText("49,958")).toBeTruthy();
    expect(screen.getByText("37,800")).toBeTruthy();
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
