import { render, screen, cleanup, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import axe from "axe-core";
import type { AxeResults } from "axe-core";

// axe-core probes the canvas for its color metrics; jsdom has no 2D
// context and logs a "Not implemented" error on every probe.
HTMLCanvasElement.prototype.getContext = vi.fn(() => null);

import WatchlistPage from "@/app/page";
import { apiFetch } from "@/lib/api/client";
import { STATUS_VALUES } from "@/lib/status";
import { MEMBER_COUNT, summarizeWatchlist } from "@/lib/reader";

vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  apiFetch: vi.fn(),
}));

// Create elements without JSX: vitest compiles .ts (not .tsx) here, and the
// brief pins this exact filename.
const NOW = "2026-12-08T12:00:00.000Z";

// The four row states across two renders. The blocked reason is a technical
// §9.2 code: it must appear ONLY inside the row's disclosure, never in the
// layer-1 reading surface.
const mixed = {
  rows: [
    {
      rwaId: "wrapped-bitcoin",
      slot: 1 as const,
      status: "claim-detected" as const,
      candidateZ: 3.42,
      lastCycleAt: NOW,
    },
    {
      rwaId: "synthetic-nvidia",
      slot: 2 as const,
      status: "blocked" as const,
      blockedReason: "STALE_CACHE" as const,
      lastCycleAt: NOW,
    },
    {
      rwaId: "perena-unitas",
      slot: 3 as const,
      status: "monitoring" as const,
    },
  ],
};

const allBlocked = {
  rows: [1, 2, 3].map((slot) => ({
    rwaId: `synthetic-member-${slot}`,
    slot: slot as 1 | 2 | 3,
    status: "blocked" as const,
    blockedReason: "COINGECKO_REQUIRED" as const,
    lastCycleAt: NOW,
  })),
};

/** The enum-free token set: every §9.2 code plus the budget marker. The
 * row-status words (Blocked, Claim detected, …) are reader vocabulary and
 * deliberately absent — rule 8 requires "Blocked" in plain words. */
const TOKENS = [...STATUS_VALUES, "CYCLE_BUDGET_REACHED"] as const;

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

/** Strict table: the page reads exactly these endpoints and nothing else;
 * anything else is a render contract change and must fail loudly. */
function serve(body: { rows: unknown[] }): void {
  const seedBundleFixture = {
    claim: {
      claimId: "seed-demo-001",
      formulaVersion: "return-path-v1",
      cohortHash: "a".repeat(64),
      baseHour: 1796104800000,
      asOf: NOW,
      completedAt: NOW,
      sign: "positive" as const,
    },
  };
  const usage = {
    calls: [{ provider: "coingecko", endpoint: "/coins/markets", count: 42 }],
    remaining: 49_958,
    projection: { perCycle: 25, raw14d: 25_200, withContingency: 37_800 },
  };
  vi.mocked(apiFetch).mockImplementation((path) =>
    path === "/api/watchlist"
      ? Promise.resolve(body)
      : path === "/api/evidence/seed-demo-001"
        ? Promise.resolve(seedBundleFixture)
        : path === "/api/key-usage"
          ? Promise.resolve(usage)
          : Promise.reject(new Error(`unexpected read: ${path}`)),
  );
}

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

async function axeSerious(container: HTMLElement): Promise<AxeResults["violations"]> {
  const { promise, resolve, reject } = Promise.withResolvers<AxeResults>();
  axe.run(container, { resultTypes: ["violations"] }, (err, r) =>
    err ? reject(err) : resolve(r),
  );
  const results = await promise;
  return results.violations.filter(
    (v) => v.impact === "critical" || v.impact === "serious",
  );
}

describe("front door reader-first acceptance", () => {
  it("no enum code string renders in layer 1 visible text", async () => {
    for (const fixture of [mixed, allBlocked]) {
      cleanup();
      serve(fixture);
      render(await WatchlistPage());
      const summary = screen.getByTestId("watchlist-summary");
      const rows = screen.getAllByTestId("reader-row");
      expect(rows).toHaveLength(fixture.rows.length);

      // Layer-1 = clone-minus-details text of every row + the summary line.
      const layer1 = rows.map(layer1Text).join("\n") + "\n" + (summary.textContent ?? "");
      for (const token of TOKENS) {
        // toContain is case-sensitive: the plain word "Blocked" is fine, the
        // code "STALE_CACHE" is not.
        expect(layer1).not.toContain(token);
      }

      // Layer 2 keeps the codes verbatim, inside the disclosure subtree only.
      if (fixture === mixed) {
        const blocked = rows.find((el) =>
          layer1Text(el).includes("synthetic-nvidia"),
        )!;
        const details = disclosureOf(blocked);
        expect(within(details).getByText("STALE_CACHE")).toBeTruthy();
        // and nowhere in layer 1
        expect(layer1Text(blocked)).not.toContain("STALE_CACHE");
      } else {
        for (const rowEl of rows) {
          expect(
            within(disclosureOf(rowEl)).getByText("COINGECKO_REQUIRED"),
          ).toBeTruthy();
        }
      }
    }
  });

  it("technical detail disclosure is a native details element reachable by keyboard", async () => {
    serve(mixed);
    const { container } = render(await WatchlistPage());
    const rows = screen.getAllByTestId("reader-row");

    for (const rowEl of rows) {
      const details = disclosureOf(rowEl);
      const summary = details.firstElementChild;
      expect(summary?.tagName).toBe("SUMMARY");
      expect(summary?.textContent).toBe("Technical detail");
      // Native disclosure: the summary is returned by a plain selector scan
      // (focusable natively, no tabindex, no client JS).
      const scanned = [...container.querySelectorAll("summary")];
      expect(scanned).toContain(summary);
    }
    expect(container.querySelectorAll("summary")).toHaveLength(rows.length);

    // jsdom keeps closed-<details> content in the DOM but does not apply
    // visibility; open each disclosure before asserting its content.
    for (const rowEl of rows) {
      disclosureOf(rowEl).open = true;
    }
    // consequence + next-action copy is present once disclosed
    expect(screen.getByText("Inspect the stale bundle, or wait for the next live fetch.")).toBeTruthy();
    expect(screen.getByText("Review the candidate claim and publish the edition.")).toBeTruthy();
    expect(screen.getByText(/Evaluation in flight/)).toBeTruthy();

    expect(await axeSerious(container)).toEqual([]);
  });

  it("rendered summary line names the mix and the checked lines", async () => {
    serve(mixed);
    render(await WatchlistPage());
    expect(screen.getByTestId("watchlist-summary").textContent).toBe(
      summarizeWatchlist(mixed.rows),
    );

    const rows = screen.getAllByTestId("reader-row");
    for (const rowEl of rows) {
      const slot = mixed.rows.find(
        (r) => layer1Text(rowEl).includes(r.rwaId),
      )!;
      expect(layer1Text(rowEl)).toContain(
        `Member ${slot.slot} of ${MEMBER_COUNT}`,
      );
    }
    // freshness line: aged for lastCycleAt, named-absent otherwise
    expect(layer1Text(rows[0])).toMatch(/Checked .* ago\./);
    expect(layer1Text(rows[2])).toContain("Awaiting the first check.");
  });

  it("all-blocked watchlist summarizes as nothing publishable with named reasons", async () => {
    serve(allBlocked);
    render(await WatchlistPage());
    expect(screen.getByTestId("watchlist-summary").textContent).toBe(
      summarizeWatchlist(allBlocked.rows),
    );
    // the hard-stop chip appears once per blocked disclosure
    for (const rowEl of screen.getAllByTestId("reader-row")) {
      disclosureOf(rowEl).open = true;
    }
    expect(screen.getAllByText("Hard stop")).toHaveLength(3);
  });

  it("axe reports zero critical or serious violations on the reader-first front door", async () => {
    serve(mixed);
    const { container } = render(await WatchlistPage());
    // Render-presence guard: a silently empty render must not pass the gate.
    expect(screen.getByRole("heading", { name: "ClaimFlow" })).toBeTruthy();
    expect(screen.getByTestId("watchlist-summary")).toBeTruthy();
    expect(await axeSerious(container)).toEqual([]);
  });
});
