import {
  render,
  screen,
  cleanup,
  fireEvent,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import axe from "axe-core";
import type { AxeResults } from "axe-core";

import { EvidenceInspector } from "@/components/evidence/inspector";
import { BundleTree } from "@/components/evidence/bundle-tree";
import {
  ProvenanceTable,
  StaleCacheNotice,
} from "@/components/evidence/provenance-table";
import { RecomputeGuide } from "@/components/evidence/recompute-guide";
import { EvidenceBundleResponseSchema } from "@/lib/api/contracts";
import type { EvidenceBundleV1 } from "@/lib/evidence/bundle";

// Create elements without JSX: vitest compiles .ts (not .tsx) here, and the
// brief pins this exact filename.

// jsdom lacks ResizeObserver; Radix measures accordion content with it.
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  } as unknown as typeof ResizeObserver;
}

const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;
const BASE = Date.parse("2026-12-01T00:00:00.000Z");
const ISO = (ms: number) => new Date(ms).toISOString();

// Known-answer fixture, visibly synthetic (SPEC-BE §13.1): the same shape
// `buildEvidenceBundle` emits for evidence-schema@1 — two issuers, three
// complete hourly buckets, one stale source call, one LIVE call.

const bundle = (over: Partial<EvidenceBundleV1> = {}): EvidenceBundleV1 => ({
  schemaVersion: "1",
  bundleHash: "9".repeat(64),
  claim: {
    claimId: "claim-fixture-001",
    formulaVersion: "robust-z@1",
    cohortHash: "cohorthash-fixture-001",
    baseHour: BASE,
    asOf: ISO(BASE + 5 * HOUR_MS),
    completedAt: ISO(BASE + 6 * HOUR_MS),
    sign: "positive",
  },
  cohort: {
    canonicalId: "wrapped-bitcoin",
    targetIssuerId: "iss-target",
    issuerTokenIds: [
      {
        coinId: "coin-target",
        issuerId: "iss-target",
        solanaAddress: "TgtM1111111111111111111111111111111111111",
      },
      { coinId: "coin-alpha", issuerId: "iss-alpha" },
    ],
    exclusions: [{ issuerId: "iss-late", reason: "VOLUME_FLOOR" }],
  },
  buckets: {
    bucketMs: [BASE, BASE + HOUR_MS, BASE + 2 * HOUR_MS],
    prices: {
      "iss-target": [40, 41, 50],
      "iss-alpha": [100, 100.5, 101],
    },
  },
  computed: {
    currentDivergence: 0.0225,
    medianDivergence: 0.005,
    mad: 0.0025,
    robustScore: 3.4,
    excessDivergence: 0.0175,
    persistence: [
      { snapshotAt: ISO(BASE + 4 * HOUR_MS), divergence: 0.022, sign: 1 },
      {
        snapshotAt: ISO(BASE + 4 * HOUR_MS + 5 * MINUTE_MS),
        divergence: 0.0224,
        sign: 1,
      },
      {
        snapshotAt: ISO(BASE + 4 * HOUR_MS + 10 * MINUTE_MS),
        divergence: 0.0225,
        sign: 1,
      },
    ],
  },
  sourceCalls: [
    {
      provider: "coingecko",
      endpoint: "/coins/{id}/market_chart",
      sanitizedParams: { id: "coin-target", vs_currency: "usd", days: "7" },
      requestId: "req-fixture-001",
      fetchedAt: ISO(BASE + 6 * HOUR_MS),
      httpStatus: 200,
      responseHash: "a".repeat(12),
      cacheStatus: "LIVE",
      rateHeaders: { "x-ratelimit-remaining": "19" },
    },
    {
      provider: "coingecko",
      endpoint: "/coins/markets",
      sanitizedParams: { vs_currency: "usd" },
      requestId: "req-fixture-002",
      fetchedAt: ISO(BASE - 30 * MINUTE_MS),
      httpStatus: 200,
      responseHash: "b".repeat(12),
      cacheStatus: "STALE_CACHE",
      rateHeaders: null,
    },
  ],
  quoteCheck: {
    outUsdValue: 49.9,
    priceImpact: 0.0012,
    feeBps: 10,
    routePlanSummary: "2 hops",
    quoteFetchedAt: ISO(BASE + 6 * HOUR_MS),
    tolerance: 0.05,
    difference: 0.002,
  },
  mintCheck: {
    mint: "TgtM1111111111111111111111111111111111111",
    ownerProgram: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
    decimals: 6,
    supplyRaw: "1000000000000",
    supplyUi: "1000000",
    accountSlot: 26_500_000,
    supplySlot: 26_500_001,
    rpcUrlLabel: "fixture-rpc",
    status: "OK",
  },
  corporateAction: [
    {
      issuerId: "iss-target",
      currentMultiplier: 1,
      pendingMultiplier: null,
      activationDateTime: null,
      sourceUrl: "https://fixtures.example.com/corporate-action",
      fetchedAt: ISO(BASE + 6 * HOUR_MS),
      status: "OK",
      notes: "",
    },
  ],
  ...over,
});

const revision = {
  revisionPossibleBucketMs: [BASE + HOUR_MS],
  priorVersions: [
    {
      version: 1,
      bundleHash: "c".repeat(64),
      publishedAt: ISO(BASE + 3 * HOUR_MS),
    },
  ],
};

const openSection = (name: string) => {
  fireEvent.click(screen.getByTestId(`bundle-section-trigger-${name}`));
};

afterEach(() => {
  cleanup();
});

describe("BundleTree", () => {
  it("renders every section of the bundle", () => {
    // The FE contract schema must accept exactly the bundle shape the API
    // serves — pin schema ↔ EvidenceBundleV1 on the same fixture.
    expect(EvidenceBundleResponseSchema.safeParse(bundle()).success).toBe(true);
    render(createElement(BundleTree, { bundle: bundle() }));
    expect(screen.getByTestId("bundle-tree")).toBeTruthy();
    for (const name of [
      "claim",
      "cohort",
      "buckets",
      "computed",
      "sourceCalls",
      "quoteCheck",
      "mintCheck",
      "corporateAction",
    ]) {
      expect(screen.getByTestId(`bundle-section-trigger-${name}`)).toBeTruthy();
    }
    // claim and computed open by default — the load-bearing headline inputs.
    expect(screen.getByTestId("bundle-section-claim").textContent).toContain(
      "claim-fixture-001",
    );
    expect(screen.getByTestId("bundle-section-computed").textContent).toContain(
      "3.4",
    );
  });

  it("a collapsed section opens on click and shows its fields", () => {
    render(createElement(BundleTree, { bundle: bundle() }));
    // Radix keeps closed content mounted but hidden — the fields are not
    // reader-visible until the section opens.
    const section = screen.getByTestId("bundle-section-mintCheck");
    expect(section).toHaveAttribute("hidden");
    openSection("mintCheck");
    const opened = screen.getByTestId("bundle-section-mintCheck");
    expect(opened).not.toHaveAttribute("hidden");
    expect(opened.textContent).toContain("26500000");
  });

  it("the revision section lists changed buckets and prior versions only when present", () => {
    const { unmount } = render(
      createElement(BundleTree, { bundle: bundle({ revision }) }),
    );
    openSection("revision");
    const panel = screen.getByTestId("revision-panel");
    expect(panel.textContent).toContain("2026-12-01T01:00:00.000Z");
    expect(panel.textContent).toContain("c".repeat(64));
    expect(panel.textContent).toContain("2026-12-01T03:00:00.000Z");
    unmount();
    cleanup();
    render(createElement(BundleTree, { bundle: bundle() }));
    expect(screen.queryByTestId("bundle-section-trigger-revision")).toBeNull();
  });
});

describe("ProvenanceTable", () => {
  it("rows show per-call provenance, cacheStatus badges, tabular right-aligned values", () => {
    render(createElement(ProvenanceTable, { calls: bundle().sourceCalls }));
    expect(screen.getByTestId("provenance-table")).toBeTruthy();
    for (const status of ["LIVE", "STALE_CACHE"]) {
      expect(screen.getAllByText(status).length).toBeGreaterThanOrEqual(1);
    }
    expect(screen.getByText("req-fixture-001")).toBeTruthy();
    // the sanitized params are part of the record, shown per call
    expect(screen.getAllByText(/vs_currency/).length).toBeGreaterThanOrEqual(1);
    const cells = screen.getAllByTestId("provenance-value");
    expect(cells.length).toBeGreaterThanOrEqual(bundle().sourceCalls.length);
    for (const cell of cells) {
      expect(cell.className).toContain("tabular-nums");
      expect(cell.className).toContain("text-right");
    }
  });

  it("StaleCacheNotice shows the visible age and the cannot-create-claim copy", () => {
    render(
      createElement(StaleCacheNotice, {
        calls: bundle().sourceCalls,
        completedAt: ISO(BASE + 6 * HOUR_MS),
      }),
    );
    const notice = screen.getByTestId("stale-cache-notice");
    expect(notice.textContent).toContain("cannot create a new live claim");
    expect(notice.textContent).toContain("2026-11-30T23:30:00.000Z");
    expect(notice.textContent).toContain("6 h ago");
  });

  it("StaleCacheNotice renders nothing when every call is fresh", () => {
    const fresh = bundle().sourceCalls.map((call) => ({
      ...call,
      cacheStatus: "LIVE" as const,
    }));
    render(
      createElement(StaleCacheNotice, {
        calls: fresh,
        completedAt: ISO(BASE + 6 * HOUR_MS),
      }),
    );
    expect(screen.queryByTestId("stale-cache-notice")).toBeNull();
  });
});

describe("RecomputeGuide", () => {
  it("renders the §12 procedure from the bundle's load-bearing inputs", () => {
    render(createElement(RecomputeGuide, null));
    const guide = screen.getByTestId("recompute-guide");
    const text = guide.textContent ?? "";
    for (const term of [
      "buckets",
      "cohortHash",
      "formulaVersion",
      "median",
      "MAD",
      "divergence",
      "persistence",
    ]) {
      expect(text.toLowerCase()).toContain(term.toLowerCase());
    }
    // robust score always labeled, never presented as a probability
    expect(text).toMatch(/robust score, not a probability/i);
  });
});

describe("EvidenceInspector", () => {
  it("missing bundle renders a designed state naming the claim, never blank", () => {
    const { container } = render(
      createElement(EvidenceInspector, {
        claimId: "claim-fixture-001",
        bundle: null,
      }),
    );
    expect(screen.getByText("Evidence unavailable")).toBeTruthy();
    expect(container.textContent).toContain("claim-fixture-001");
    expect(container.textContent!.length).toBeGreaterThan(0);
    expect(screen.queryByTestId("bundle-tree")).toBeNull();
  });

  it("plain intro renders above the publication head", () => {
    render(
      createElement(EvidenceInspector, {
        claimId: "claim-fixture-001",
        bundle: bundle(),
      }),
    );
    const intro = screen.getByTestId("inspector-intro");
    expect(intro.textContent).toBe(
      "This is the pinned evidence behind the claim — every input, hash, and provenance record that produced it, readable without trusting the card.",
    );
    const head = screen.getByTestId("publication-head");
    expect(
      intro.compareDocumentPosition(head) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("publication renders reviewedBy next to the evidence hash", () => {
    render(
      createElement(EvidenceInspector, {
        claimId: "claim-fixture-001",
        bundle: bundle(),
      }),
    );
    const head = screen.getByTestId("publication-head");
    expect(head.textContent).toContain("9".repeat(64));
    expect(head.textContent).toContain("arithmetic");
    expect(head.textContent).toContain("internal second reviewer");
    expect(head.textContent).toContain("solana");
    expect(head.textContent).toContain("editorial");
  });

  it("stale cache bundle shows visible age and cannot-create-claim copy", () => {
    render(
      createElement(EvidenceInspector, {
        claimId: "claim-fixture-001",
        bundle: bundle(),
      }),
    );
    const notice = screen.getByTestId("stale-cache-notice");
    expect(notice.textContent).toContain("cannot create a new live claim");
    expect(notice.textContent).toContain("2026-11-30T23:30:00.000Z");
    expect(notice.textContent).toContain("6 h ago");
  });

  it("attribution renders adjacent to the bundle JSON viewer, with the pinned download link", () => {
    render(
      createElement(EvidenceInspector, {
        claimId: "claim-fixture-001",
        bundle: bundle(),
      }),
    );
    const viewer = screen.getByTestId("bundle-json");
    expect(viewer.textContent).toContain("Data powered by CoinGecko");
    expect(viewer.textContent).toContain(
      "On-chain data powered by GeckoTerminal",
    );
    const download = screen.getByTestId("bundle-download");
    expect(download.getAttribute("href")).toBe(
      "/evidence/claim-fixture-001.json",
    );
  });

  it("the JSON viewer renders the bundle and the copy island copies its canonical bytes", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    const b = bundle();
    render(
      createElement(EvidenceInspector, {
        claimId: "claim-fixture-001",
        bundle: b,
      }),
    );
    const pre = screen.getByTestId("bundle-json-pre");
    expect(JSON.parse(pre.textContent!)).toEqual(b);
    fireEvent.click(screen.getByTestId("copy-bundle-json"));
    await waitFor(() => expect(writeText).toHaveBeenCalledOnce());
    // the clipboard receives the canonical serialization — the hash input
    expect(JSON.parse(writeText.mock.calls[0][0] as string)).toEqual(b);
    expect((writeText.mock.calls[0][0] as string).length).toBeLessThan(
      JSON.stringify(b, null, 2).length,
    );
    await waitFor(() =>
      expect(screen.getByTestId("copy-bundle-json").textContent).toMatch(
        /copied/i,
      ),
    );
  });
});

describe("axe", () => {
  it("reports zero critical or serious violations on the rendered inspector", async () => {
    const { container } = render(
      createElement(EvidenceInspector, {
        claimId: "claim-fixture-001",
        bundle: bundle({ revision }),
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
