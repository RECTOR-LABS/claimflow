import { render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { createElement } from "react";
import axe from "axe-core";
import type { AxeResults } from "axe-core";

import { DivergenceChart } from "@/components/viz/divergence-chart";
import { PersistenceTracker } from "@/components/viz/persistence-tracker";
import { SourceCallTable } from "@/components/viz/source-call-table";
import {
  EvaluationDetail,
  CohortRefreezeNotice,
} from "@/components/workspace/evaluation-detail";

// Create elements without JSX: vitest compiles .ts (not .tsx) here, and the
// brief pins this exact filename.

const points = (over: Partial<{ bucketMs: number; divergence: number }> = {}) => [
  {
    issuerId: "issuer-a",
    bucketMs: 0,
    cumulativeReturn: 0.001,
    peerMedianReturn: 0.0002,
    divergence: 0.0008,
    ...over,
  },
  {
    issuerId: "issuer-a",
    bucketMs: 3_600_000,
    cumulativeReturn: 0.002,
    peerMedianReturn: 0.0004,
    divergence: 0.0016,
    ...over,
  },
  {
    issuerId: "issuer-b",
    bucketMs: 0,
    cumulativeReturn: 0.0003,
    peerMedianReturn: 0.0002,
    divergence: 0.0001,
    ...over,
  },
  {
    issuerId: "issuer-b",
    bucketMs: 3_600_000,
    cumulativeReturn: 0.0005,
    peerMedianReturn: 0.0004,
    divergence: 0.0001,
    ...over,
  },
];

const snapshots = [
  { snapshotAt: "2026-12-05T10:00:00.000Z", divergence: 0.0042, sign: "positive" as const },
  { snapshotAt: "2026-12-05T10:05:00.000Z", divergence: 0.0044, sign: "positive" as const },
  { snapshotAt: "2026-12-05T10:10:00.000Z", divergence: 0.0041, sign: "positive" as const },
];

const calls = [
  {
    provider: "coingecko",
    endpoint: "/coins/markets",
    fetchedAt: "2026-12-05T12:00:00.000Z",
    httpStatus: 200,
    responseHash: "a".repeat(12),
    cacheStatus: "LIVE" as const,
  },
  {
    provider: "coingecko",
    endpoint: "/coins/{id}/market_chart",
    fetchedAt: "2026-12-05T12:00:02.000Z",
    httpStatus: 200,
    responseHash: "b".repeat(12),
    cacheStatus: "CACHED" as const,
  },
];

const evaluation = (over: Partial<Parameters<typeof EvaluationDetail>[0]["evaluation"]> = {}) => ({
  rwaId: "wrapped-bitcoin",
  status: "NO_CLAIM" as const,
  cohortHash: "abc123",
  asOf: "2026-12-05T12:00:00.000Z",
  pathPoints: points(),
  persistence: snapshots,
  persistenceStatus: { count: 3, ok: true },
  baseline: { medianDivergence: 0.0002, mad: 0.0001 },
  score: { robustScore: 3.4, excessDivergence: 0.0031 },
  ...over,
});

afterEach(() => {
  cleanup();
});

describe("DivergenceChart", () => {
  it("chart series resolve to chart tokens — no raw colors", () => {
    const { container } = render(
      createElement(DivergenceChart, { points: points(), targetIssuerId: "issuer-a" }),
    );
    const styleEl = container.querySelector("[data-chart] style");
    expect(styleEl).not.toBeNull();
    const css = styleEl!.textContent ?? "";
    expect(css).toContain("--color-target: var(--chart-1)");
    expect(css).toContain("--color-peer: var(--chart-2)");
    // The injected series palette must carry no raw color value.
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}|oklch|rgb\(/);
  });
  it("a multi-issuer series with no target issuer renders no chart series", () => {
    // The evaluation contract does not expose the target issuer id; until
    // it does, a multi-issuer series must render nothing rather than a
    // last-writer-wins splice labeled "Target divergence".
    render(createElement(DivergenceChart, { points: points() }));
    expect(document.querySelector("[data-chart]")).toBeNull();
  });

  it("a single-issuer series renders the chart without an explicit target", () => {
    render(
      createElement(DivergenceChart, {
        points: points().filter((p) => p.issuerId === "issuer-a"),
      }),
    );
    expect(document.querySelector("[data-chart]")).not.toBeNull();
  });
});

describe("PersistenceTracker", () => {
  it("shows three snapshot blocks with their sign, never color-only", () => {
    render(createElement(PersistenceTracker, { snapshots }));
    const blocks = screen.getAllByTestId("persistence-block");
    expect(blocks).toHaveLength(3);
    for (const [i, block] of blocks.entries()) {
      expect(block.textContent).toContain(snapshots[i].sign);
      expect(block.textContent).toContain(snapshots[i].snapshotAt.slice(11, 16));
      // the full ISO instant stays legible for assistive tech
      expect(block.getAttribute("title")).toContain(snapshots[i].snapshotAt);
    }
    // same-sign chain is announced, not merely painted
    expect(screen.getByTestId("persistence-chain")).toHaveTextContent(
      "3 consecutive positive snapshots",
    );
  });
});

describe("SourceCallTable", () => {
  it("value cells are tabular-nums and right-aligned, each row shows its cacheStatus", () => {
    render(createElement(SourceCallTable, { calls }));
    const valueCells = screen.getAllByTestId("source-call-value");
    expect(valueCells.length).toBeGreaterThanOrEqual(calls.length);
    for (const cell of valueCells) {
      expect(cell.className).toContain("tabular-nums");
      expect(cell.className).toContain("text-right");
    }
    for (const call of calls) {
      expect(screen.getAllByText(call.cacheStatus).length).toBeGreaterThanOrEqual(1);
    }
    expect(screen.getByText("/coins/markets")).toBeTruthy();
    expect(screen.getByText("/coins/{id}/market_chart")).toBeTruthy();
  });
});

describe("EvaluationDetail", () => {
  it("renders the divergence chart, baseline, score, persistence and source manifest", () => {
    render(
      createElement(EvaluationDetail, {
        evaluation: evaluation(),
        sourceCalls: calls,
        currentCohortHash: "abc123",
        targetIssuerId: "issuer-a",
      }),
    );
    expect(document.querySelector("[data-chart]")).not.toBeNull();
    // the legend actually renders (config labels surface only through it)
    expect(document.querySelector(".recharts-legend-wrapper")).not.toBeNull();
    expect(screen.getByText("Target divergence")).toBeTruthy();
    expect(screen.getAllByText("Peer median").length).toBeGreaterThanOrEqual(1);
    // robust score always labeled, never presented as a probability
    expect(screen.getByText(/robust score, not a probability/i)).toBeTruthy();
    expect(screen.getByText("3.4")).toBeTruthy();
    // peer paths: one row per issuer's latest bucket
    expect(screen.getByTestId("peer-path-table")).toBeTruthy();
    // brief-mandated regression: peer-path value cells are tabular-nums
    // and right-aligned (every cell but the leading issuer label)
    const peerCells = screen
      .getByTestId("peer-path-table")
      .querySelectorAll("tbody td:nth-child(n + 2)");
    expect(peerCells.length).toBeGreaterThan(0);
    for (const cell of peerCells) {
      expect(cell.className).toContain("tabular-nums");
      expect(cell.className).toContain("text-right");
    }
    expect(screen.getByText("issuer-a")).toBeTruthy();
    expect(screen.getByText("issuer-b")).toBeTruthy();
    expect(screen.getByText("/coins/markets")).toBeTruthy();
  });

  it("a cohortHash change renders the re-freeze notice instead of a spliced series", () => {
    render(
      createElement(EvaluationDetail, {
        evaluation: evaluation(),
        sourceCalls: calls,
        currentCohortHash: "def456",
      }),
    );
    expect(screen.getByTestId("cohort-refreeze-notice")).toBeTruthy();
    expect(screen.queryByTestId("peer-path-table")).toBeNull();
    // no chart series is rendered over the mixed cohort
    expect(document.querySelector("[data-chart]")).toBeNull();
    // the notice names both cohort hashes, never a silent splice
    expect(screen.getByText(/abc123/)).toBeTruthy();
    expect(screen.getByText(/def456/)).toBeTruthy();
  });

  it("CohortRefreezeNotice explains the reset without rendering any series", () => {
    render(
      createElement(CohortRefreezeNotice, {
        storedCohortHash: "abc123",
        currentCohortHash: "def456",
      }),
    );
    expect(screen.getByText(/re-frozen/i)).toBeTruthy();
  });
});

describe("axe", () => {
  it("reports zero critical or serious violations on the rendered detail", async () => {
    const { container } = render(
      createElement(EvaluationDetail, {
        evaluation: evaluation(),
        sourceCalls: calls,
        currentCohortHash: "abc123",
      }),
    );
    const { promise, resolve } = Promise.withResolvers<AxeResults>();
    axe.run(container, { resultTypes: ["violations"] }, (_err, results) =>
      resolve(results),
    );
    const results = await promise;
    const blocking = results.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    expect(blocking).toEqual([]);
  });
});
