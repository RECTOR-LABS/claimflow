import { render, screen, cleanup, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import axe from "axe-core";
import type { AxeResults } from "axe-core";

// axe-core probes the canvas for its color metrics; jsdom has no 2D
// context and logs a "Not implemented" error on every probe.
HTMLCanvasElement.prototype.getContext = vi.fn(() => null);

import { apiFetch } from "@/lib/api/client";
import { requireEditor } from "@/lib/session";
import { createRepos, type Repos } from "@/lib/repositories/types";
import { FORMULA_VERSION } from "@/lib/cohort/freeze";
import WatchlistPage from "@/app/page";
import RwaPage from "@/app/rwa/[id]/page";
import ClaimPage from "@/app/claims/[claimId]/page";
import EvidencePage from "@/app/evidence/[claimId]/page";
import EditionPage from "@/app/editions/[week]/page";
import MethodologyPage from "@/app/methodology/page";
import EditorLoginPage from "@/app/editor/login/page";
import { GET as embedGET } from "@/app/embed/[claimId]/route";

vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  apiFetch: vi.fn(),
}));

vi.mock("@/lib/session", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/session")>()),
  requireEditor: vi.fn(),
}));

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  // LoginForm reads the app router; the sweep renders outside Next.
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }),
  // Next's redirect() aborts the render by throwing; the mock mirrors it.
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));

// WatchlistPage's reader-first front door no longer renders a budget panel;
// RwaPage still renders <BudgetWidget /> until the workspace task lands, and
// React cannot render the async server component in jsdom — so the sweep
// stubs it for the workspace route only (the widget itself is axe-checked
// against the real component in tests/component/methodology.test.ts).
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

// ——— seeded fixtures (visibly synthetic, the FE contract wire shapes) ——

const CLAIM_ID = "claim-a11y-001";
const RWA_ID = "synthetic-gold";
const NOW = "2026-12-06T12:03:00.000Z";

const watchlist = {
  rows: [
    {
      rwaId: RWA_ID,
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
      rwaId: "direxion-daily-semi-bull-3x-etf",
      slot: 3 as const,
      status: "no-claim" as const,
    },
  ],
};

const usage = {
  calls: [{ provider: "coingecko", endpoint: "/coins/markets", count: 42 }],
  remaining: 49_958,
  projection: { perCycle: 25, raw14d: 25_200, withContingency: 37_800 },
};

const rwas = {
  rwas: [
    { id: RWA_ID, symbol: "SYNGLD", name: "Synthetic Gold", assetType: "RWA" },
    {
      id: "synthetic-nvidia",
      symbol: "SYNNV",
      name: "Synthetic Nvidia",
      assetType: "RWA",
    },
    {
      id: "direxion-daily-semi-bull-3x-etf",
      symbol: "SYNSOI",
      name: "Synthetic SOXL",
      assetType: "RWA",
    },
  ],
};

const floors = [
  { key: "minVolumeUsd", label: "Min venue volume (24 h USD)", threshold: 10_000 },
  { key: "maxSpreadPct", label: "Max bid-ask spread (%)", threshold: 2 },
  { key: "maxTradeAgeMin", label: "Max trade age (min)", threshold: 15 },
  { key: "maxFetchAgeMin", label: "Max venue fetch age (min)", threshold: 5 },
];

const cohort = {
  rwaId: RWA_ID,
  cohortHash: "a11ycohorthash0000000000000000000000000000",
  baseHour: 14,
  formulaVersion: FORMULA_VERSION,
  createdAt: "2026-12-01T14:00:00.000Z",
  completeBucketCount: 168,
  issuers: ["coin-alpha", "coin-beta", "coin-gamma", "coin-target"],
  networks: [
    {
      coinId: "coin-target",
      networks: [{ network: "solana", address: "TgtA11y11111111111111111111111111111111" }],
    },
  ],
  floors,
  exclusions: [{ issuerId: "coin-late", reason: "VOLUME_FLOOR" }],
};

const point = (
  issuerId: string,
  bucketMs: number,
  divergence: number,
): {
  issuerId: string;
  bucketMs: number;
  cumulativeReturn: number;
  peerMedianReturn: number;
  divergence: number;
} => ({
  issuerId,
  bucketMs,
  cumulativeReturn: 0.0004 + divergence,
  peerMedianReturn: 0.0004,
  divergence,
});

const evaluation = {
  rwaId: RWA_ID,
  status: "VERIFIED" as const,
  claimId: CLAIM_ID,
  cohortHash: cohort.cohortHash,
  asOf: "2026-12-05T12:00:00.000Z",
  pathPoints: [
    point("coin-target", 0, 0.004),
    point("coin-alpha", 0, 0.0001),
    point("coin-target", 3_600_000, 0.0042),
    point("coin-alpha", 3_600_000, 0.0002),
  ],
  persistence: [
    { snapshotAt: "2026-12-05T10:00:00.000Z", divergence: 0.004, sign: "positive" as const },
    { snapshotAt: "2026-12-05T10:05:00.000Z", divergence: 0.0041, sign: "positive" as const },
    { snapshotAt: "2026-12-05T10:10:00.000Z", divergence: 0.0042, sign: "positive" as const },
  ],
  persistenceStatus: { count: 3, ok: true },
  baseline: { medianDivergence: 0.0002, mad: 0.0001 },
  score: { robustScore: 3.4, excessDivergence: 0.0031 },
  gate: { status: "VERIFIED" as const },
};

const claimPayload = {
  claimId: CLAIM_ID,
  canonicalId: RWA_ID,
  issuerId: "issuer-synthetic",
  issuerName: "Synthetic Gold Wrapper",
  rwaName: "Synthetic Gold",
  peerCount: 3,
  formulaVersion: FORMULA_VERSION,
  cohortHash: cohort.cohortHash,
  baseHour: 14,
  asOf: "2026-12-05T12:00:00.000Z",
  completedAt: "2026-12-05T12:03:00.000Z",
  sign: "positive" as const,
  currentDivergence: 0.0042,
  medianDivergence: 0.0002,
  mad: 0.0001,
  robustScore: 3.4,
  excessDivergence: 0.0031,
  persistenceCount: 3,
  evidenceGrade: "A" as const,
  status: "VERIFIED" as const,
  counterarguments: ["One synthetic venue quotes wider than the others."],
  claimSentence:
    "At 2026-12-05T12:00 UTC, Synthetic Gold Wrapper's cumulative path was 0.42% above the median path.",
  evidenceUrl: `/evidence/${CLAIM_ID}.json`,
  verification: {
    quoteDifference: -0.004,
    quoteTolerance: 0.011,
    rpcSlots: [314159265],
    decimalsAgree: true,
    venueDataAsOf: "2026-12-05T12:02:18.000Z",
  },
};

const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;
const BASE = Date.parse("2026-12-05T06:00:00.000Z");
const iso = (ms: number) => new Date(ms).toISOString();

const bundle = {
  schemaVersion: "1" as const,
  bundleHash: "b".repeat(64),
  claim: {
    claimId: CLAIM_ID,
    formulaVersion: FORMULA_VERSION,
    cohortHash: cohort.cohortHash,
    baseHour: 14,
    asOf: iso(BASE + 5 * HOUR_MS),
    completedAt: iso(BASE + 6 * HOUR_MS),
    sign: "positive" as const,
  },
  cohort: {
    canonicalId: RWA_ID,
    targetIssuerId: "coin-target",
    issuerTokenIds: [
      {
        coinId: "coin-target",
        issuerId: "issuer-synthetic",
        solanaAddress: "TgtA11y11111111111111111111111111111111",
      },
      { coinId: "coin-alpha", issuerId: "issuer-alpha" },
    ],
    exclusions: [{ issuerId: "coin-late", reason: "VOLUME_FLOOR" }],
  },
  buckets: {
    bucketMs: [BASE, BASE + HOUR_MS, BASE + 2 * HOUR_MS],
    prices: {
      "coin-target": [40, 41, 50],
      "coin-alpha": [100, 100.5, 101],
    },
  },
  computed: {
    currentDivergence: 0.0042,
    medianDivergence: 0.0002,
    mad: 0.0001,
    robustScore: 3.4,
    excessDivergence: 0.0031,
    persistence: [
      { snapshotAt: iso(BASE + 4 * HOUR_MS), divergence: 0.004, sign: 1 },
      {
        snapshotAt: iso(BASE + 4 * HOUR_MS + 5 * MINUTE_MS),
        divergence: 0.0041,
        sign: 1,
      },
      {
        snapshotAt: iso(BASE + 4 * HOUR_MS + 10 * MINUTE_MS),
        divergence: 0.0042,
        sign: 1,
      },
    ],
  },
  sourceCalls: [
    {
      provider: "coingecko",
      endpoint: "/coins/{id}/market_chart",
      sanitizedParams: { id: "coin-target", vs_currency: "usd", days: "7" },
      requestId: "req-a11y-001",
      fetchedAt: iso(BASE + 6 * HOUR_MS),
      httpStatus: 200,
      responseHash: "c".repeat(12),
      cacheStatus: "LIVE" as const,
      rateHeaders: null,
    },
    {
      provider: "coingecko",
      endpoint: "/coins/markets",
      sanitizedParams: { vs_currency: "usd" },
      requestId: "req-a11y-002",
      fetchedAt: iso(BASE - 30 * MINUTE_MS),
      httpStatus: 200,
      responseHash: "d".repeat(12),
      cacheStatus: "CACHED" as const,
      rateHeaders: null,
    },
  ],
  quoteCheck: {
    outUsdValue: 49.9,
    priceImpact: 0.0012,
    feeBps: 10,
    routePlanSummary: "2 hops",
    quoteFetchedAt: iso(BASE + 6 * HOUR_MS),
    tolerance: 0.05,
    difference: 0.002,
  },
  mintCheck: {
    mint: "TgtA11y11111111111111111111111111111111",
    ownerProgram: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
    decimals: 6,
    supplyRaw: "1000000000000",
    supplyUi: "1000000",
    accountSlot: 26_500_000,
    supplySlot: 26_500_001,
    rpcUrlLabel: "synthetic-rpc",
    status: "OK" as const,
  },
  corporateAction: [
    {
      issuerId: "issuer-synthetic",
      currentMultiplier: 1,
      pendingMultiplier: null,
      activationDateTime: null,
      sourceUrl: "https://synthetic.example/dossier",
      fetchedAt: iso(BASE + 6 * HOUR_MS),
      status: "CLEAR",
      notes: "No pending corporate action.",
    },
  ],
};

const claimEdition = {
  weekStart: "2026-12-01",
  weekEnd: "2026-12-07",
  kind: "claim" as const,
  draft: {
    cycleId: "cycle-a11y-2026-12-01",
    kind: "claim" as const,
    claim: {
      claimId: CLAIM_ID,
      cohortHash: cohort.cohortHash,
      asOf: "2026-12-05T12:00:00.000Z",
      completedAt: "2026-12-05T12:03:00.000Z",
      sign: "positive" as const,
      currentDivergence: 0.0042,
      robustScore: 3.4,
      persistenceCount: 3,
      evidenceGrade: "A" as const,
      counterarguments: ["One synthetic venue quotes wider than the others."],
      claimSentence: claimPayload.claimSentence,
      rwaName: "Synthetic Gold",
      peerCount: 3,
      baseHour: 14,
      medianDivergence: 0.0002,
      mad: 0.0001,
    },
    rejections: [
      { rwaId: "synthetic-nvidia", reason: "STALE_CACHE" as const },
    ],
    selectedFrom: [
      { claimId: CLAIM_ID, z1dp: 3.4, cohortQualifiedVolumeUsd: 645_000_000 },
    ],
  },
  bodyMarkdown:
    "## Week 49\n\nThe path difference held at 0.42% above the median. " +
    "Price data provided by [CoinGecko](https://www.coingecko.com/en/api/).",
  reviewedBy: null,
  reviewedAt: null,
  publishedAt: null,
  canonicalUrl: null,
};

/** The apiFetch routing table one page render reads from. */
function serve(table: Record<string, unknown>): void {
  vi.mocked(apiFetch).mockImplementation(((path: string) => {
    const body = table[path];
    if (body === undefined) {
      throw new Error(`a11y fixture table has no entry for GET ${path}`);
    }
    return Promise.resolve(body);
  }) as never);
}

// ——— the embed document (route handler over seeded memory repos) ——

async function seedEmbedRepos(): Promise<Repos> {
  const repos = createRepos("memory");
  void repos.issuers.put({
    id: "issuer-synthetic",
    name: "Synthetic Gold Wrapper",
    termsUrl: "https://synthetic.example/terms",
    termsReviewStatus: "approved",
    reviewer: "reviewer",
    brandColor: "#2563eb",
    darkBrandColor: "#60a5fa",
  });
  void repos.cohorts.put({
    cohortHash: cohort.cohortHash,
    canonicalId: RWA_ID,
    issuerTokenIds: ["coin-target", "coin-alpha"],
    baseHour: 14,
    formulaVersion: FORMULA_VERSION,
    createdAt: "2026-12-01T14:00:00.000Z",
    completeBucketCount: 168,
  });
  await repos.claims.insert({
    claimId: CLAIM_ID,
    canonicalId: RWA_ID,
    issuerId: "issuer-synthetic",
    formulaVersion: FORMULA_VERSION,
    cohortHash: cohort.cohortHash,
    baseHour: 14,
    asOf: claimPayload.asOf,
    completedAt: claimPayload.completedAt,
    sign: "positive",
    currentDivergence: 0.0042,
    medianDivergence: 0.0002,
    mad: 0.0001,
    robustScore: 3.4,
    persistenceCount: 3,
    evidenceGrade: "A",
    status: "VERIFIED",
    counterarguments: ["One synthetic venue quotes wider than the others."],
  });
  await repos.evidence.put({
    claimId: CLAIM_ID,
    bundleJson: bundle,
    bundleHash: bundle.bundleHash,
    previousBundleHash: null,
    createdAt: claimPayload.completedAt,
  });
  await repos.watchlist.upsert({
    rwaId: RWA_ID,
    slot: 1,
    status: "claim-detected",
    lastCycleAt: NOW,
  });
  return repos;
}

async function renderEmbedDocument(): Promise<HTMLElement> {
  const repos = await seedEmbedRepos();
  const res = await embedGET(
    new Request(`http://localhost/embed/${CLAIM_ID}`),
    { params: Promise.resolve({ claimId: CLAIM_ID }) },
    { repos, healthProbe: async () => {} },
  );
  expect(res.status).toBe(200);
  // Parse the served document whole, but axe only its body: axe's
  // document-level rules (title, lang) read the shared jsdom window's own
  // document, not this parsed tree — environment artifacts, not real
  // findings. The document-level contract is asserted explicitly below.
  const doc = new DOMParser().parseFromString(await res.text(), "text/html");
  expect(doc.documentElement.getAttribute("lang")).toBe("en");
  expect(doc.title.length).toBeGreaterThan(0);
  return doc.body;
}

// ——— the sweep ——

type RouteSpec = {
  name: string;
  render: () => Promise<HTMLElement>;
  /** Render-presence guard: a silently empty render must not pass the gate.
   * Reads the route's own root, so route handlers (parsed documents) work. */
  probe: (root: HTMLElement) => unknown;
};

const ROUTES: RouteSpec[] = [
  {
    name: "/ (watchlist)",
    render: async () => {
      serve({ "/api/watchlist": watchlist });
      const { container } = render(await WatchlistPage());
      return container;
    },
    probe: () => {
      screen.getByRole("heading", { name: "ClaimFlow" });
      return screen.getByTestId("watchlist-summary");
    },
  },
  {
    name: "/rwa/[id] (workspace)",
    render: async () => {
      stub.budgetWidget = true;
      serve({
        "/api/rwas": rwas,
        [`/api/rwas/${RWA_ID}/cohort`]: cohort,
        [`/api/rwas/${RWA_ID}/evaluation`]: evaluation,
      });
      const { container } = render(
        await RwaPage({ params: Promise.resolve({ id: RWA_ID }) }),
      );
      return container;
    },
    probe: () => screen.getByRole("heading", { name: "Synthetic Gold" }),
  },
  {
    name: "/claims/[claimId] (claim card)",
    render: async () => {
      serve({ [`/api/claims/${CLAIM_ID}`]: claimPayload });
      const { container } = render(
        await ClaimPage({ params: Promise.resolve({ claimId: CLAIM_ID }) }),
      );
      return container;
    },
    probe: (root) => root.querySelector("[data-testid=claim-card]"),
  },
  {
    name: "/evidence/[claimId] (inspector)",
    render: async () => {
      serve({ [`/api/evidence/${CLAIM_ID}`]: bundle });
      const { container } = render(
        await EvidencePage({ params: Promise.resolve({ claimId: CLAIM_ID }) }),
      );
      return container;
    },
    probe: (root) => root.querySelector("[data-testid=publication-head]"),
  },
  {
    name: "/editions/[week] (weekly edition)",
    render: async () => {
      serve({ "/api/editions/2026-12-01": claimEdition });
      const { container } = render(
        await EditionPage({
          params: Promise.resolve({ week: "2026-12-01" }),
        }),
      );
      return container;
    },
    probe: () => screen.getByText(/path difference held at/),
  },
  {
    name: "/methodology",
    render: async () => {
      // The route is request-time now: it renders the real budget panel
      // over the usage fixture (the stub stays reserved for the workspace).
      serve({ "/api/key-usage": usage });
      const { container } = render(await MethodologyPage());
      return container;
    },
    probe: () => {
      screen.getByText("mispricing");
      return screen.getByText("37,800");
    },
  },
  {
    name: "/embed/[claimId] (embed document)",
    render: renderEmbedDocument,
    probe: (root) => root.querySelector("[data-testid=embed-claim-sentence]"),
  },
  {
    name: "/editor/login",
    render: async () => {
      vi.mocked(requireEditor).mockResolvedValue(null);
      const { container } = render(await EditorLoginPage());
      return container;
    },
    probe: () => screen.getByRole("heading", { name: "Editor sign-in" }),
  },
];

async function axeViolations(
  root: HTMLElement,
): Promise<AxeResults["violations"]> {
  const { promise, resolve, reject } = Promise.withResolvers<AxeResults>();
  axe.run(root, { resultTypes: ["violations"] }, (err, r) =>
    err ? reject(err) : resolve(r),
  );
  const results = await promise;
  return results.violations.filter(
    (v) => v.impact === "critical" || v.impact === "serious",
  );
}

describe("public routes axe sweep", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.resetAllMocks();
    stub.budgetWidget = false;
  });

  for (const route of ROUTES) {
    it(`zero critical or serious violations on ${route.name}`, async () => {
      // The embed's stale-banner age needs a stable clock.
      vi.setSystemTime(new Date(NOW));
      const root = await route.render();
      expect(route.probe(root)).toBeTruthy();
      expect(await axeViolations(root)).toEqual([]);
    });
  }
});

// ——— keyboard walkthrough (watchlist tab order) ——

/** The page's focusable elements, in DOM (default tab) order. */
function focusables(root: HTMLElement): HTMLElement[] {
  const nodes = root.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), summary:not([tabindex="-1"])',
  );
  return [...new Set([...nodes])];
}

describe("watchlist keyboard walkthrough", () => {
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
    stub.budgetWidget = false;
  });

  it("tab order follows DOM order over the row links, attribution and methodology link", async () => {
    serve({ "/api/watchlist": watchlist });
    const { container } = render(await WatchlistPage());
    expect(screen.getByRole("heading", { name: "ClaimFlow" })).toBeTruthy();

    const focusable = focusables(container);
    // The walk has something to walk: every row link, plus the footer links.
    const rowLinks = focusable.filter((el) =>
      el.getAttribute("href")?.startsWith(`/rwa/`),
    );
    expect(rowLinks).toHaveLength(watchlist.rows.length);

    // Native disclosures are keyboard-reachable: every row's summary shows
    // up in the focusable scan, in DOM order, and each takes focus.
    const summaries = focusable.filter((el) => el.tagName === "SUMMARY");
    expect(summaries).toHaveLength(watchlist.rows.length);
    for (let i = 1; i < summaries.length; i += 1) {
      expect(
        summaries[i - 1].compareDocumentPosition(summaries[i]) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
    for (const summary of summaries) {
      expect(summary.textContent).toBe("Technical detail");
      summary.focus();
      expect(document.activeElement).toBe(summary);
    }

    // jsdom keeps closed-<details> content in the DOM but does not apply
    // visibility: open each disclosure before asserting its StatusState
    // gallery content.
    const rows = screen.getAllByTestId("reader-row");
    for (const rowEl of rows) {
      const details = rowEl.querySelector("details");
      if (!(details instanceof HTMLDetailsElement)) throw new Error("no disclosure");
      details.open = true;
    }
    const blockedRow = rows.find((el) =>
      el.textContent?.includes("synthetic-nvidia"),
    )!;
    expect(
      within(blockedRow).getByText("STALE_CACHE"),
    ).toBeTruthy();

    // Default tab order is document order: assert the collected order is
    // non-decreasing by document position (no DOM-order inversions).
    for (let i = 1; i < focusable.length; i += 1) {
      expect(
        focusable[i - 1].compareDocumentPosition(focusable[i]) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }

    // Walk focus through the page exactly as Tab does and confirm every
    // stop is reachable: rows first, then the attribution link, and finally
    // the persistent methodology link (the budget panel now lives on
    // /methodology, not on this page).
    const methodology = screen.getByRole("link", { name: "Methodology" });
    const attribution = screen.getByRole("link", {
      name: /Data powered by CoinGecko/,
    });
    expect(
      rowLinks[0].compareDocumentPosition(rowLinks[rowLinks.length - 1]) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      rowLinks[rowLinks.length - 1].compareDocumentPosition(attribution) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    for (const el of focusable) {
      el.focus();
      expect(document.activeElement).toBe(el);
    }
    // The walk ends on the last focusable element (the methodology link is
    // the final stop in the footer's DOM order).
    expect(document.activeElement).toBe(focusable[focusable.length - 1]);
    expect(attribution.compareDocumentPosition(methodology) &
      Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
