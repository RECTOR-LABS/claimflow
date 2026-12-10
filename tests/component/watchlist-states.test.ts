import { render, screen, cleanup, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Fragment, createElement } from "react";
import { existsSync } from "node:fs";
import axe from "axe-core";
import type { AxeResults } from "axe-core";

// axe-core probes the canvas for its color metrics; jsdom has no 2D
// context and logs a "Not implemented" error on every probe.
HTMLCanvasElement.prototype.getContext = vi.fn(() => null);

import { WatchlistRow } from "@/components/watchlist/watchlist-row";
import { EmptyScreen } from "@/components/states/empty-screen";
import { STATUS_VALUES, statusMessage } from "@/lib/status";
import { formatRobustScore } from "@/lib/format";
import { plainRowLabel, summarizeWatchlist } from "@/lib/reader";
import WatchlistPage from "@/app/page";
import { GeckoTerminalAttribution } from "@/components/attribution/gecko-terminal-attribution";
import { apiFetch } from "@/lib/api/client";

vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  apiFetch: vi.fn(),
}));

// Create elements without JSX: vitest compiles .ts (not .tsx) here, and the
// brief pins this exact filename.
const row = (over: Partial<Parameters<typeof WatchlistRow>[0]["row"]> = {}) => ({
  rwaId: "wrapped-bitcoin",
  slot: 1 as const,
  status: "blocked" as const,
  ...over,
});

/** Layer-1 text of a reader row: the row clone minus every details subtree
 * (jsdom keeps closed-<details> content in the DOM, so absence must be
 * asserted by region, never by whole-render query). */
function layer1Text(rowEl: HTMLElement): string {
  const clone = rowEl.cloneNode(true) as HTMLElement;
  clone.querySelectorAll("details").forEach((d) => d.remove());
  return clone.textContent ?? "";
}

/** The row's single disclosure element. */
function disclosureOf(rowEl: HTMLElement): HTMLDetailsElement {
  const el = rowEl.querySelector("details");
  if (!(el instanceof HTMLDetailsElement)) throw new Error("no disclosure");
  return el;
}

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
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
    // plain editorial chip labels per state
    expect(screen.getByText(plainRowLabel("monitoring"))).toBeTruthy();
    expect(screen.getByText(plainRowLabel("no-claim"))).toBeTruthy();
    expect(screen.getByText(plainRowLabel("claim-detected"))).toBeTruthy();
    // human sentences at layer 1 (the disclosure repeats the gallery copy)
    expect(screen.getByText(/evaluation in flight/i)).toBeTruthy();
    const rows = screen.getAllByTestId("reader-row");
    expect(layer1Text(rows[1])).toContain(statusMessage("NO_CLAIM"));
    expect(layer1Text(rows[2])).toContain(`|z| = ${formatRobustScore(3.42)}`);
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
    const rowEl = screen.getByTestId("reader-row");
    // layer 1: the human sentence, never the enum code
    expect(layer1Text(rowEl)).toContain(statusMessage("LOW_LIQUIDITY"));
    expect(layer1Text(rowEl)).not.toContain("LOW_LIQUIDITY");
    // disclosure: the enum code and the gate thresholds
    const detailsEl = disclosureOf(rowEl);
    expect(within(detailsEl).getByText("LOW_LIQUIDITY")).toBeTruthy();
    expect(within(detailsEl).getByText("$8,214")).toBeTruthy();
    expect(within(detailsEl).getByText("≥ $10,000")).toBeTruthy();
    // opening the disclosure renders the enum code visibly
    detailsEl.open = true;
    expect(screen.getByText("LOW_LIQUIDITY")).toBeTruthy();
  });

  it("blocked row never renders blank", () => {
    for (const status of STATUS_VALUES) {
      render(createElement(WatchlistRow, { row: row({ blockedReason: status }) }));
      const reason = statusMessage(status);
      expect(reason.length).toBeGreaterThan(0);
      expect(layer1Text(screen.getByTestId("reader-row"))).toContain(reason);
      cleanup();
    }
    render(
      createElement(WatchlistRow, {
        row: row({ blockedReason: "CYCLE_BUDGET_REACHED" }),
      }),
    );
    expect(
      layer1Text(screen.getByTestId("reader-row")),
    ).toContain(
      "wrapped-bitcoin was skipped this cycle — the watchlist's call budget ran out, and members are skipped whole, never partially evaluated.",
    );
  });

  it("cycle budget skip renders the budget copy on the row", () => {
    const { container } = render(
      createElement(WatchlistRow, {
        row: row({ blockedReason: "CYCLE_BUDGET_REACHED" }),
      }),
    );
    const rowEl = screen.getByTestId("reader-row");
    expect(
      layer1Text(rowEl),
    ).toMatch(
      /wrapped-bitcoin was skipped this cycle — the watchlist's call budget ran out, and members are skipped whole, never partially evaluated\./,
    );
    // the ≤ 75 figure left the reading surfaces (it lives on /methodology)
    expect(container.textContent).not.toContain("≤ 75");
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
    // the Hard stop chip lives inside each disclosure — open all three
    for (const rowEl of screen.getAllByTestId("reader-row")) {
      disclosureOf(rowEl).open = true;
    }
    expect(screen.getAllByText("Hard stop")).toHaveLength(3);
    for (const rowEl of screen.getAllByTestId("reader-row")) {
      expect(within(rowEl).getAllByText(statusMessage("COINGECKO_REQUIRED")).length).toBeGreaterThan(0);
    }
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

describe("WatchlistPage", () => {
  const watchlist = {
    rows: [
      {
        rwaId: "wrapped-bitcoin",
        slot: 1 as const,
        status: "monitoring" as const,
        lastCycleAt: new Date().toISOString(),
      },
      {
        rwaId: "tokenized-gold",
        slot: 2 as const,
        status: "blocked" as const,
        blockedReason: "LOW_LIQUIDITY" as const,
      },
      {
        rwaId: "perena-unitas",
        slot: 3 as const,
        status: "claim-detected" as const,
        candidateZ: 3.42,
      },
    ],
  };
  /** Mock apiFetch to serve the page read from the fixture above. */
  const serveFixtures = () =>
    vi
      .mocked(apiFetch)
      .mockImplementation((path) =>
        path === "/api/watchlist" ? Promise.resolve(watchlist) : Promise.reject(new Error(`unexpected read: ${path}`)),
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

  it("renders the sorted evidence rows with the summary line over the fixtures", async () => {
    serveFixtures();
    render(await WatchlistPage());
    expect(screen.getByRole("heading", { name: "ClaimFlow" })).toBeTruthy();
    expect(screen.getByText("wrapped-bitcoin")).toBeTruthy();
    expect(screen.getByText("tokenized-gold")).toBeTruthy();
    expect(screen.getByText(`|z| = ${formatRobustScore(3.42)}`)).toBeTruthy();

    // the one-sentence summary over the mixed fixture
    expect(screen.getByTestId("watchlist-summary").textContent).toBe(
      summarizeWatchlist(watchlist.rows),
    );

    // reader-row markup: membership line, freshness line, disclosure
    const rows = screen.getAllByTestId("reader-row");
    expect(rows).toHaveLength(3);
    const blockedRow = rows.find((el) => layer1Text(el).includes(statusMessage("LOW_LIQUIDITY")));
    expect(blockedRow).toBeTruthy();
    expect(layer1Text(blockedRow!)).not.toContain("LOW_LIQUIDITY");
    expect(screen.getByText("Member 1 of 3")).toBeTruthy();
    expect(screen.getByText(/Checked .* ago\./)).toBeTruthy();
    for (const rowEl of rows) {
      const summary = rowEl.querySelector("details > summary");
      expect(summary?.textContent).toBe("Technical detail");
    }
  });

  it("axe reports zero critical or serious violations on the rendered page", async () => {
    serveFixtures();
    const { container } = render(await WatchlistPage());
    // Render-presence guard: a silently empty render must not pass the gate.
    expect(screen.getByRole("heading", { name: "ClaimFlow" })).toBeTruthy();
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

  it("landing video carries a poster", async () => {
    serveFixtures();
    render(await WatchlistPage());
    // The demo <video> ships with the designed poster frame (relative to the
    // app root, which vitest runs from: process.cwd() is the repo root).
    expect(document.querySelector("video")!.getAttribute("poster")).toBe(
      "/demo/claimflow-demo-poster.png",
    );
    // And the poster PNG itself exists as a committed build artifact.
    expect(existsSync("public/demo/claimflow-demo-poster.png")).toBe(true);
    // First-fold placement (submission polish): the demo recording lives in
    // the hero header — it precedes the reproduce panel in DOM order.
    const hero = screen.getByRole("banner");
    expect(hero.querySelector("video")).toBe(document.querySelector("video"));
    const video = document.querySelector("video")!;
    const reproduceHeading = screen.getByRole("heading", {
      name: /reproduce/i,
    });
    expect(
      video.compareDocumentPosition(reproduceHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
