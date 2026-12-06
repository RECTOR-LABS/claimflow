import {
  render,
  screen,
  cleanup,
  fireEvent,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import axe from "axe-core";
import type { AxeResults } from "axe-core";

// Create elements without JSX: vitest compiles .ts (not .tsx) here, and the
// brief pins this exact filename.

// axe-core probes the canvas for its color metrics; jsdom has no 2D
// context and logs a "Not implemented" error on every probe.
HTMLCanvasElement.prototype.getContext = vi.fn(() => null);

// jsdom lacks ResizeObserver; Radix measures dialog content with it.
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  } as unknown as typeof ResizeObserver;
}

// jsdom lacks scrollIntoView; Radix scrolls dialogs into view.
if (typeof Element.prototype.scrollIntoView === "undefined") {
  Element.prototype.scrollIntoView = () => {};
}

import LoginPage from "@/app/editor/login/page";
import WatchlistPage from "@/app/editor/watchlist/page";
import CohortPage from "@/app/editor/cohort/page";
import IssuersPage from "@/app/editor/issuers/page";
import ClaimsReviewPage from "@/app/editor/claims/[claimId]/page";
import ClaimsIndexPage from "@/app/editor/claims/page";
import { LoginForm } from "@/components/editor/login-form";
import { DossierReview } from "@/components/editor/dossier-review";
import { TermsReviewTable } from "@/components/editor/terms-review-table";
import { ApiContractError, apiFetch } from "@/lib/api/client";
import { requireEditor } from "@/lib/session";
import { redirect } from "next/navigation";
import type * as ApiClientModule from "@/lib/api/client";
import type * as SessionModule from "@/lib/session";
import type * as NavigationModule from "next/navigation";
import type * as DossierRecordModule from "@/lib/editor/dossier-record";
import { claimsIndexRows } from "@/lib/editor/claims-index";
import type { ClaimsIndexRow } from "@/lib/editor/claims-index";
import type * as ClaimsIndexModule from "@/lib/editor/claims-index";

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));

vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof ApiClientModule>()),
  apiFetch: vi.fn(),
}));

vi.mock("@/lib/session", async (importOriginal) => ({
  ...(await importOriginal<typeof SessionModule>()),
  requireEditor: vi.fn(),
}));

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof NavigationModule>()),
  useRouter: () => ({ push: router.push, refresh: router.refresh }),
  // Next's redirect() aborts the render by throwing; the mock mirrors it.
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));

// The dossier of record is a committed artifact; page tests substitute
// fixtures so component markup is exercised against known values. The real
// module is asserted against the committed evidence in its own test below.
vi.mock("@/lib/editor/dossier-record", async (importOriginal) => ({
  ...(await importOriginal<typeof DossierRecordModule>()),
  dossierRecord: vi.fn(),
  ratifiedDossiers: vi.fn(),
}));

vi.mock("@/lib/editor/claims-index", async (importOriginal) => ({
  ...(await importOriginal<typeof ClaimsIndexModule>()),
  claimsIndexRows: vi.fn(),
}));

import { dossierRecord, ratifiedDossiers } from "@/lib/editor/dossier-record";
import type { DossierRecord } from "@/lib/editor/dossier-record";

// ——— fixtures (visibly synthetic, the §3.4 dossier of record shape) ——

const HOUR_MS = 3_600_000;

const PAXOS_SOLANA = "5aLhp9VnUEKcsdtkfsf2DUgpJfomx7GmYVny24dHUZoB";

const goldIssuers = [
  {
    issuerId: "paxos-ecosystem",
    name: "Paxos",
    coinId: "pax-gold",
    solanaAddress: PAXOS_SOLANA,
    qualifiedVolumeUsd: 612_000_000,
    floorsPassed: true,
  },
  {
    issuerId: "matrixdock-ecosystem",
    name: "Matrixdock",
    coinId: "matrixdock-gold",
    solanaAddress: null,
    qualifiedVolumeUsd: 0,
    floorsPassed: false,
  },
];

const dossier = (over: Record<string, unknown> = {}) => ({
  rwaId: "gold",
  symbol: "xau",
  name: "Gold",
  issuerCount: 2,
  solanaIssuerCount: 1,
  aggregateQualifiedVolumeUsd: 645_302_809,
  targetIssuerId: "paxos-ecosystem",
  eligible: true,
  issuers: goldIssuers,
  ...over,
});

const RATIFIED_FIXTURE = [
  dossier(),
  dossier({
    rwaId: "nvidia",
    symbol: "nvda",
    name: "Nvidia",
    aggregateQualifiedVolumeUsd: 216_000_000,
    targetIssuerId: "xstocks-ecosystem",
    issuers: [
      {
        issuerId: "xstocks-ecosystem",
        name: "xStocks",
        coinId: "nvda-xstocks",
        solanaAddress: "NVdAquadfk9Y9CKu3DemZXdDSrKnWp3wwThCTBeY4QCm",
        qualifiedVolumeUsd: 216_000_000,
        floorsPassed: true,
      },
    ],
  }),
  dossier({
    rwaId: "direxion-daily-semi-bull-3x-etf",
    symbol: "soxl",
    name: "Direxion Daily Semiconductor Bull 3X ETF",
    aggregateQualifiedVolumeUsd: 107_000_000,
    targetIssuerId: "ondo-tokenized-assets",
    issuers: [
      {
        issuerId: "ondo-tokenized-assets",
        name: "Ondo",
        coinId: "soxl-ondo",
        solanaAddress: "5aqn8RoSWKiZ9813aDKh6cUs3LnKGiTFuM9uYnkT3Vor",
        qualifiedVolumeUsd: 107_000_000,
        floorsPassed: true,
      },
    ],
  }),
];

const RECORD_FIXTURE: DossierRecord = {
  ratifiedAt: "2026-12-06T06:57:20Z",
  ratifier: "RECTOR",
  dossierHash: "2ea126997afb2c63333f94c23e2cce3712e682fe13ffe4ae4b6a067755c27479",
  judgePathRwa: "gold",
  members: ["gold", "nvidia", "direxion-daily-semi-bull-3x-etf"],
};

const CLAIM = {
  claimId: "claim-34-001",
  canonicalId: "gold",
  issuerId: "paxos-ecosystem",
  issuerName: "Paxos",
  rwaName: "Gold",
  peerCount: 3,
  formulaVersion: "return-path-v1",
  cohortHash: "c0ffee34claimflow",
  baseHour: 14,
  asOf: "2026-12-06T12:00:00.000Z",
  completedAt: "2026-12-06T12:03:00.000Z",
  sign: "positive" as const,
  currentDivergence: 0.0042,
  medianDivergence: 0.0002,
  mad: 0.0001,
  robustScore: 3.4,
  excessDivergence: 0.0031,
  persistenceCount: 3,
  evidenceGrade: "A" as const,
  status: "VERIFIED" as const,
  counterarguments: ["One venue quotes wider than the others."],
  claimSentence:
    "At 2026-12-06T12:00 UTC, Paxos's cumulative path was 0.42% above the median path.",
  evidenceUrl: "/evidence/claim-34-001.json",
};

const corporateAction = (over: Record<string, unknown> = {}) => ({
  issuerId: "paxos-ecosystem",
  currentMultiplier: 1,
  pendingMultiplier: 2,
  activationDateTime: new Date(Date.now() + HOUR_MS).toISOString(),
  sourceUrl: "https://example.com/xstocks-multipliers",
  fetchedAt: "2026-12-06T11:30:00.000Z",
  status: "pending",
  notes: "",
  ...over,
});

const storedCohort = (over: Record<string, unknown> = {}) => ({
  rwaId: "gold",
  cohortHash: "storedhash34storedhash34storedhash34sto",
  baseHour: 14,
  formulaVersion: "return-path-v1",
  createdAt: "2026-12-05T09:17:00.000Z",
  completeBucketCount: 168,
  issuers: ["pax-gold", "matrixdock-gold"],
  floors: [],
  exclusions: [],
  ...over,
});

const JSON_OK = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
  });

/** The double-submit CSRF pair the editor UI echoes (session.ts). */
const CSRF_COOKIE = "cf_csrf=csrf-token-34";

beforeEach(() => {
  vi.mocked(requireEditor).mockResolvedValue({ userId: "editor" });
  vi.mocked(dossierRecord).mockReturnValue(RECORD_FIXTURE);
  vi.mocked(ratifiedDossiers).mockReturnValue(
    RATIFIED_FIXTURE as typeof RATIFIED_FIXTURE,
  );
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  router.push.mockReset();
  router.refresh.mockReset();
});

// ——— 1. the dossier of record (committed evidence) ——

describe("dossier of record", () => {
  it("resolves the ratified three from the committed Day-1 evidence", async () => {
    const actual = await vi.importActual<typeof DossierRecordModule>(
      "@/lib/editor/dossier-record",
    );
    const record = actual.dossierRecord();
    expect(record).not.toBeNull();
    expect(record?.members).toEqual([
      "gold",
      "nvidia",
      "direxion-daily-semi-bull-3x-etf",
    ]);
    const dossiers = actual.ratifiedDossiers();
    expect(dossiers.map((d) => d.rwaId)).toEqual([
      "gold",
      "nvidia",
      "direxion-daily-semi-bull-3x-etf",
    ]);
    expect(dossiers.every((d) => d.eligible)).toBe(true);
    // the §3.4 target of record for the judge-path member
    expect(dossiers[0]?.targetIssuerId).toBe("paxos-ecosystem");
  });
});

// ——— 2. login ——

describe("LoginForm", () => {
  it("posts the password and redirects to the watchlist on success", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(JSON_OK({ ok: true, csrfToken: "csrf-token-34" }));
    vi.stubGlobal("fetch", fetchMock);

    render(createElement(LoginForm));
    fireEvent.change(screen.getByLabelText("Editor password"), {
      target: { value: "correct horse battery staple" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("/api/editor/login");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({
      password: "correct horse battery staple",
    });
    await waitFor(() => {
      expect(router.push).toHaveBeenCalledWith("/editor/watchlist");
    });
  });

  it("surfaces the designed error copy on a wrong password", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(
          JSON.stringify({
            error: { code: "INVALID_CREDENTIALS", message: "Wrong editor password." },
          }),
          { status: 401, headers: { "content-type": "application/json" } },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    render(createElement(LoginForm));
    fireEvent.change(screen.getByLabelText("Editor password"), {
      target: { value: "nope" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(screen.getByTestId("login-status").textContent).toContain(
        "Wrong editor password.",
      );
    });
    expect(router.push).not.toHaveBeenCalled();
  });
});

describe("login page", () => {
  it("renders the sign-in form for an unauthenticated editor", async () => {
    vi.mocked(requireEditor).mockResolvedValue(null);
    render(await LoginPage());
    expect(screen.getByRole("heading", { name: "Editor sign-in" })).toBeTruthy();
    expect(screen.getByLabelText("Editor password")).toBeTruthy();
  });

  it("sends an authenticated editor to the watchlist console", async () => {
    await expect(LoginPage()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/editor/watchlist");
  });
});

// ——— 3. the session gate on every editor page ——

describe("unauthenticated editor pages redirect to the login screen", () => {
  it("watchlist", async () => {
    vi.mocked(requireEditor).mockResolvedValue(null);
    await expect(WatchlistPage()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/editor/login");
  });

  it("cohort", async () => {
    vi.mocked(requireEditor).mockResolvedValue(null);
    await expect(CohortPage()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/editor/login");
  });

  it("issuers", async () => {
    vi.mocked(requireEditor).mockResolvedValue(null);
    await expect(IssuersPage()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/editor/login");
  });

  it("claims review", async () => {
    vi.mocked(requireEditor).mockResolvedValue(null);
    await expect(
      ClaimsReviewPage({ params: Promise.resolve({ claimId: "claim-34-001" }) }),
    ).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/editor/login");
  });
});

// ——— 4. the dossier review ——

describe("DossierReview", () => {
  it("renders ranked order with floors and solana markers", () => {
    render(createElement(DossierReview, { dossiers: RATIFIED_FIXTURE }));

    const gold = screen.getByTestId("dossier-gold");
    const nvidia = screen.getByTestId("dossier-nvidia");
    const direxion = screen.getByTestId("dossier-direxion-daily-semi-bull-3x-etf");
    // rank order is document order: gold 1 → nvidia 2 → direxion 3
    expect(
      gold.compareDocumentPosition(nvidia) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      nvidia.compareDocumentPosition(direxion) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(within(gold).getByText("Rank 1")).toBeTruthy();
    expect(within(nvidia).getByText("Rank 2")).toBeTruthy();
    expect(within(direxion).getByText("Rank 3")).toBeTruthy();

    // the §3.4 dossier facts render per member
    expect(within(gold).getByText("$645M")).toBeTruthy();
    expect(within(gold).getByTestId("dossier-target").textContent).toBe(
      "paxos-ecosystem",
    );

    // floors pass and fail visibly, never color-only
    const passingRow = within(gold)
      .getByText("pax-gold")
      .closest("tr") as HTMLTableRowElement;
    expect(within(passingRow).getByText("pass")).toBeTruthy();
    const failingRow = within(gold)
      .getByText("matrixdock-gold")
      .closest("tr") as HTMLTableRowElement;
    expect(within(failingRow).getByText("below floor")).toBeTruthy();

    // solana deployment is a named marker carrying the address
    expect(within(passingRow).getByTitle(PAXOS_SOLANA)).toBeTruthy();
    expect(within(failingRow).getByText("no Solana deployment")).toBeTruthy();
  });

  it("ratify posts the three member ids in slot order", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        JSON_OK({
          rows: RATIFIED_FIXTURE.map((d, index) => ({
            rwaId: d.rwaId,
            slot: index + 1,
            status: "monitoring",
          })),
        }),
      );
    vi.stubGlobal("fetch", fetchMock);
    document.cookie = CSRF_COOKIE;

    render(createElement(DossierReview, { dossiers: RATIFIED_FIXTURE }));
    fireEvent.click(screen.getByTestId("ratify-watchlist"));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("/api/editor/watchlist/ratify");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>)["x-csrf-token"]).toBe(
      "csrf-token-34",
    );
    expect(JSON.parse(String(init.body))).toEqual({
      rwaIds: ["gold", "nvidia", "direxion-daily-semi-bull-3x-etf"],
    });
    await waitFor(() => {
      expect(screen.getByTestId("ratify-status").textContent).toContain(
        "gold",
      );
    });
    expect(router.refresh).toHaveBeenCalled();
  });

  it("ratify surfaces the designed error when the route refuses", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { code: "INVALID_BODY", message: "Exactly three ids are required." },
        }),
        { status: 400, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    document.cookie = CSRF_COOKIE;

    render(createElement(DossierReview, { dossiers: RATIFIED_FIXTURE }));
    fireEvent.click(screen.getByTestId("ratify-watchlist"));

    await waitFor(() => {
      expect(screen.getByTestId("ratify-status").textContent).toContain(
        "Exactly three ids are required.",
      );
    });
    expect(router.refresh).not.toHaveBeenCalled();
  });
});

// ——— 5. the watchlist console page ——

describe("WatchlistPage", () => {
  it("renders the record citation, the dossier review, and the recorded rows", async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      rows: [
        { rwaId: "gold", slot: 1, status: "claim-detected", candidateZ: 3.4 },
        { rwaId: "nvidia", slot: 2, status: "monitoring" },
      ],
    } as never);
    render(await WatchlistPage());

    expect(
      screen.getByRole("heading", { name: "Watchlist ratification" }),
    ).toBeTruthy();
    // the citation, not a dashboard: the record of ratification is named
    expect(screen.getByText(/ratified 2026-12-06T06:57:20Z by RECTOR/)).toBeTruthy();
    expect(screen.getByTestId("dossier-gold")).toBeTruthy();

    // the in-app record shows what the ratification produced
    const rowsRegion = screen.getByTestId("recorded-rows");
    expect(within(rowsRegion).getByText("gold")).toBeTruthy();
    expect(within(rowsRegion).getByText("claim-detected")).toBeTruthy();
    expect(within(rowsRegion).getByText("3.4")).toBeTruthy();
  });

  it("renders the designed state while nothing is recorded yet", async () => {
    vi.mocked(apiFetch).mockResolvedValue({ rows: [] } as never);
    render(await WatchlistPage());
    expect(screen.getByText(/Nothing is recorded yet/)).toBeTruthy();
  });

  it("renders the designed state when the dossier of record is unavailable", async () => {
    vi.mocked(dossierRecord).mockReturnValue(null);
    vi.mocked(apiFetch).mockResolvedValue({ rows: [] } as never);
    render(await WatchlistPage());
    expect(screen.getByText(/Dossier of record unavailable/)).toBeTruthy();
    expect(screen.queryByTestId("ratify-watchlist")).toBeNull();
  });

  it("axe reports zero critical or serious violations", async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      rows: [
        { rwaId: "gold", slot: 1, status: "monitoring" },
        { rwaId: "nvidia", slot: 2, status: "monitoring" },
        {
          rwaId: "direxion-daily-semi-bull-3x-etf",
          slot: 3,
          status: "blocked",
          blockedReason: "CYCLE_BUDGET_REACHED",
        },
      ],
    } as never);
    const { container } = render(await WatchlistPage());
    const { promise, resolve, reject } = Promise.withResolvers<AxeResults>();
    axe.run(
      container,
      { resultTypes: ["violations"] },
      (err, r) => (err ? reject(err) : resolve(r)),
    );
    const results = await promise;
    expect(
      results.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious",
      ),
    ).toEqual([]);
  });
});

describe("login page axe", () => {
  it("axe reports zero critical or serious violations", async () => {
    vi.mocked(requireEditor).mockResolvedValue(null);
    const { container } = render(await LoginPage());
    const { promise, resolve, reject } = Promise.withResolvers<AxeResults>();
    axe.run(
      container,
      { resultTypes: ["violations"] },
      (err, r) => (err ? reject(err) : resolve(r)),
    );
    const results = await promise;
    expect(
      results.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious",
      ),
    ).toEqual([]);
  });
});

// ——— 6. the cohort ratification page ——

describe("CohortPage", () => {
  it("shows the stored cohort and the hash a freeze will pin", async () => {
    vi.mocked(apiFetch).mockImplementation((async (path: string) => {
      if (path === "/api/watchlist") {
        return {
          rows: [{ rwaId: "gold", slot: 1, status: "monitoring" }],
        } as never;
      }
      if (/^\/api\/rwas\/[^/]+\/cohort$/.test(path)) {
        return storedCohort() as never;
      }
      throw new ApiContractError(`GET ${path} failed with status 404`);
    }) as never);

    render(await CohortPage());

    const section = screen.getByTestId("cohort-gold");
    // pinned inputs render read-only (computed values, editor never authors)
    expect(within(section).getByText("14:00 UTC")).toBeTruthy();
    expect(within(section).getByText("paxos-ecosystem")).toBeTruthy();
    // the stored hash and the hash this freeze will pin both render
    expect(within(section).getByText(storedCohort().cohortHash)).toBeTruthy();
    expect(screen.getByTestId("freeze-cohort")).toBeTruthy();
    // fixture membership differs from the record's pinned set: the page
    // names the additive consequence instead of hiding it
    expect(within(section).getByText(/pins a new cohort hash/)).toBeTruthy();
    const cohortFetches = (vi.mocked(apiFetch).mock.calls as unknown as [string][]).filter(
      ([path]) => /^\/api\/rwas\/[^/]+\/cohort$/.test(path),
    );
    expect(cohortFetches).toHaveLength(1);
  });

  it("base hour renders the human UTC hour for an epoch-ms pin, never the raw number", async () => {
    vi.mocked(apiFetch).mockImplementation((async (path: string) => {
      if (path === "/api/watchlist") {
        return {
          rows: [{ rwaId: "gold", slot: 1, status: "monitoring" }],
        } as never;
      }
      if (/^\/api\/rwas\/[^/]+\/cohort$/.test(path)) {
        return storedCohort({ baseHour: 1796709600000 }) as never;
      }
      throw new ApiContractError(`GET ${path} failed with status 404`);
    }) as never);

    render(await CohortPage());

    const section = screen.getByTestId("cohort-gold");
    expect(within(section).getByText("2026-12-08 06:00 UTC")).toBeTruthy();
    expect(within(section).queryByText(/1796709600000/)).toBeNull();
  });

  it("renders the designed pre-freeze state when no cohort exists yet", async () => {
    vi.mocked(apiFetch).mockImplementation((async (path: string) => {
      if (path === "/api/watchlist") {
        return {
          rows: [{ rwaId: "gold", slot: 1, status: "monitoring" }],
        } as never;
      }
      throw new ApiContractError(`GET ${path} failed with status 404`);
    }) as never);

    render(await CohortPage());
    expect(screen.getByText(/No cohort is proposed yet/)).toBeTruthy();
    expect(screen.queryByTestId("freeze-cohort")).toBeNull();
  });

  it("renders the designed state while the watchlist is unrecorded", async () => {
    vi.mocked(apiFetch).mockResolvedValue({ rows: [] } as never);
    render(await CohortPage());
    expect(screen.getByText(/Ratify the watchlist first/)).toBeTruthy();
  });
});

// ——— 7. the terms review table ——

const TERMS_ROWS = [
  {
    issuerId: "paxos-ecosystem",
    name: "Paxos",
    termsUrl: "https://example.com/terms/paxos-ecosystem",
    termsReviewedAt: "2026-12-05T09:00:00.000Z",
    termsReviewStatus: "approved",
    reviewer: "Morgan Aldridge",
  },
  {
    issuerId: "matrixdock-ecosystem",
    name: "Matrixdock",
    termsUrl: "https://example.com/terms/matrixdock-ecosystem",
    termsReviewedAt: null,
    termsReviewStatus: null,
    reviewer: null,
  },
];

describe("TermsReviewTable", () => {
  it("renders terms url, reviewer, and timestamp per issuer", () => {
    render(createElement(TermsReviewTable, { issuers: TERMS_ROWS }));

    const reviewedRow = screen
      .getByText("paxos-ecosystem")
      .closest("tr") as HTMLTableRowElement;
    const link = within(reviewedRow).getByRole("link", {
      name: "Terms of reference",
    });
    expect(link.getAttribute("href")).toBe(
      "https://example.com/terms/paxos-ecosystem",
    );
    expect(within(reviewedRow).getByText("Morgan Aldridge")).toBeTruthy();
    expect(
      within(reviewedRow).getByText("2026-12-05T09:00:00.000Z"),
    ).toBeTruthy();
    expect(
      within(screen.getByText("matrixdock-ecosystem").closest("tr") as HTMLTableRowElement)
        .getByText("not reviewed"),
    ).toBeTruthy();
  });

  it("records reviewer and timestamp when a review is posted", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      JSON_OK({
        issuer: {
          id: "matrixdock-ecosystem",
          name: "Matrixdock",
          termsUrl: "https://example.com/terms/matrixdock-ecosystem",
          termsReviewedAt: "2026-12-06T10:00:00.000Z",
          termsReviewStatus: "approved",
          reviewer: "Morgan Aldridge",
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    document.cookie = CSRF_COOKIE;

    render(createElement(TermsReviewTable, { issuers: TERMS_ROWS }));
    fireEvent.click(
      screen.getByRole("button", { name: "Approve terms for Matrixdock" }),
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("/api/editor/issuer/terms-review");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({
      issuerId: "matrixdock-ecosystem",
      status: "approved",
    });

    // the row now carries the reviewer and the timestamp the server stamped
    const row = screen
      .getByText("matrixdock-ecosystem")
      .closest("tr") as HTMLTableRowElement;
    await waitFor(() => {
      expect(within(row).getByText("Morgan Aldridge")).toBeTruthy();
    });
    expect(within(row).getByText("2026-12-06T10:00:00.000Z")).toBeTruthy();
    expect(within(row).getByText("approved")).toBeTruthy();
    expect(router.refresh).toHaveBeenCalled();
  });

  it("surfaces the designed error when the route refuses the review", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { code: "NOT_FOUND", message: "No such issuer." },
        }),
        { status: 404, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    document.cookie = CSRF_COOKIE;

    render(createElement(TermsReviewTable, { issuers: TERMS_ROWS }));
    fireEvent.click(
      screen.getByRole("button", { name: "Reject terms for Matrixdock" }),
    );

    await waitFor(() => {
      expect(screen.getByTestId("terms-status").textContent).toContain(
        "No such issuer.",
      );
    });
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it("adopts fresh server rows after a refresh instead of the stale optimistic stamp", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      JSON_OK({
        issuer: {
          id: "matrixdock-ecosystem",
          name: "Matrixdock",
          termsUrl: "https://example.com/terms/matrixdock-ecosystem",
          termsReviewedAt: "2026-12-06T10:00:00.000Z",
          termsReviewStatus: "approved",
          reviewer: "Morgan Aldridge",
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    document.cookie = CSRF_COOKIE;

    const view = render(createElement(TermsReviewTable, { issuers: TERMS_ROWS }));
    fireEvent.click(
      screen.getByRole("button", { name: "Approve terms for Matrixdock" }),
    );
    await waitFor(() => {
      expect(router.refresh).toHaveBeenCalled();
    });

    // the refreshed server page delivers the row as the server holds it —
    // here re-reviewed by a later editor — and the table adopts the fresh
    // props instead of keeping the optimistic stamp
    view.rerender(
      createElement(TermsReviewTable, {
        issuers: [
          ...TERMS_ROWS.filter((row) => row.issuerId !== "matrixdock-ecosystem"),
          {
            issuerId: "matrixdock-ecosystem",
            name: "Matrixdock",
            termsUrl: "https://example.com/terms/matrixdock-ecosystem",
            termsReviewedAt: "2026-12-06T11:30:00.000Z",
            termsReviewStatus: "rejected",
            reviewer: "Later Editor",
          },
        ],
      }),
    );

    const row = screen
      .getByText("matrixdock-ecosystem")
      .closest("tr") as HTMLTableRowElement;
    expect(within(row).getByText("rejected")).toBeTruthy();
    expect(within(row).getByText("Later Editor")).toBeTruthy();
    expect(within(row).getByText("2026-12-06T11:30:00.000Z")).toBeTruthy();
  });
});

// ——— 8. the claims review page ——

describe("ClaimsReviewPage", () => {
  const renderClaimsPage = async () =>
    render(
      await ClaimsReviewPage({
        params: Promise.resolve({ claimId: "claim-34-001" }),
      }),
    );

  it("renders the card with approve, reject, and rubric", async () => {
    vi.mocked(apiFetch).mockImplementation((async (path: string) => {
      if (path === "/api/claims/claim-34-001") return CLAIM as never;
      if (path === "/api/evidence/claim-34-001") {
        return { claim: { claimId: CLAIM.claimId }, corporateAction: [] } as never;
      }
      throw new ApiContractError(`GET ${path} failed with status 404`);
    }) as never);

    await renderClaimsPage();

    // the canonical card renders (Task 33 anatomy, editor-embedded)
    expect(screen.getByTestId("claim-card")).toBeTruthy();
    expect(screen.getByText(CLAIM.claimSentence)).toBeTruthy();

    // the originality rubric with its gated publish control
    expect(screen.getByTestId("originality-rubric")).toBeTruthy();
    expect(screen.getByTestId("publish-claim")).toBeTruthy();
    expect(
      (screen.getByTestId("publish-claim") as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(screen.getByTestId("rubric-total").textContent).toContain("0/10");

    // the reject control (reason code required in the dialog)
    expect(screen.getByTestId("reject-trigger")).toBeTruthy();
  });

  it("warns when a corporate action activates within 24 hours", async () => {
    vi.mocked(apiFetch).mockImplementation((async (path: string) => {
      if (path === "/api/claims/claim-34-001") return CLAIM as never;
      if (path === "/api/evidence/claim-34-001") {
        return {
          claim: { claimId: CLAIM.claimId },
          corporateAction: [corporateAction()],
        } as never;
      }
      throw new ApiContractError(`GET ${path} failed with status 404`);
    }) as never);

    await renderClaimsPage();
    const section = screen.getByLabelText("Corporate action");
    expect(within(section).getByText(/within 24 h/)).toBeTruthy();
    expect(within(section).getByText(/publication is suppressed/)).toBeTruthy();
  });

  it("notes a pending activation beyond 24 hours without the suppression copy", async () => {
    vi.mocked(apiFetch).mockImplementation((async (path: string) => {
      if (path === "/api/claims/claim-34-001") return CLAIM as never;
      if (path === "/api/evidence/claim-34-001") {
        return {
          claim: { claimId: CLAIM.claimId },
          corporateAction: [
            corporateAction({
              activationDateTime: new Date(Date.now() + 25 * HOUR_MS).toISOString(),
            }),
          ],
        } as never;
      }
      throw new ApiContractError(`GET ${path} failed with status 404`);
    }) as never);

    await renderClaimsPage();
    const section = screen.getByLabelText("Corporate action");
    expect(within(section).getByText(/beyond the 24 h window/)).toBeTruthy();
    expect(within(section).queryByText(/publication is suppressed/)).toBeNull();
  });

  it("renders no corporate-action section while no pending action is recorded", async () => {
    vi.mocked(apiFetch).mockImplementation((async (path: string) => {
      if (path === "/api/claims/claim-34-001") return CLAIM as never;
      if (path === "/api/evidence/claim-34-001") {
        return {
          claim: { claimId: CLAIM.claimId },
          corporateAction: [
            corporateAction({ pendingMultiplier: null, activationDateTime: null }),
          ],
        } as never;
      }
      throw new ApiContractError(`GET ${path} failed with status 404`);
    }) as never);

    await renderClaimsPage();
    expect(screen.queryByLabelText("Corporate action")).toBeNull();
  });

  it("renders the designed unavailable state for an unknown claim", async () => {
    vi.mocked(apiFetch).mockImplementation((async (path: string) => {
      throw new ApiContractError(`GET ${path} failed with status 404`);
    }) as never);

    await renderClaimsPage();
    expect(screen.getByText(/Claim unavailable/)).toBeTruthy();
    expect(screen.queryByTestId("claim-card")).toBeNull();
    // the console home the label implies, not the public front door
    expect(
      screen.getByText("Back to the watchlist").getAttribute("href"),
    ).toBe("/editor/watchlist");
  });
});

// ——— 9. the claims review index ——

const CLAIMS_INDEX_ROWS: ClaimsIndexRow[] = [
  {
    claimId: "claim_gold_abc123_1764955200000",
    status: "VERIFIED",
    completedAt: "2026-12-05T12:00:00.000Z",
  },
  {
    claimId: "claim_gold_def456_1764958800000",
    status: "STALE",
    completedAt: "2026-12-05T13:00:00.000Z",
  },
];

describe("ClaimsReviewIndexPage", () => {
  it("lists recent claims and links the verified ones into review", async () => {
    vi.mocked(claimsIndexRows).mockResolvedValue(CLAIMS_INDEX_ROWS);

    render(await ClaimsIndexPage());

    expect(screen.getByText("claim_gold_abc123_1764955200000")).toBeTruthy();
    expect(screen.getByText("VERIFIED")).toBeTruthy();
    const review = screen.getByTestId(
      "review-claim_gold_abc123_1764955200000",
    );
    expect(review.getAttribute("href")).toBe(
      "/editor/claims/claim_gold_abc123_1764955200000",
    );
    // a non-verified status is recorded state, not a review candidate
    expect(screen.getByText("STALE")).toBeTruthy();
    expect(screen.getByText("not a candidate")).toBeTruthy();
    expect(
      screen.queryByTestId("review-claim_gold_def456_1764958800000"),
    ).toBeNull();
  });

  it("renders the designed empty state while no claims are recorded", async () => {
    vi.mocked(claimsIndexRows).mockResolvedValue([]);

    render(await ClaimsIndexPage());
    expect(screen.getByText(/No claims on record/)).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("renders the designed unavailable state when the table cannot be read", async () => {
    vi.mocked(claimsIndexRows).mockRejectedValue(new Error("db unreachable"));

    render(await ClaimsIndexPage());
    expect(screen.getByText(/Claims unavailable/)).toBeTruthy();
    expect(screen.queryByText("not a candidate")).toBeNull();
  });

  it("redirects an unauthenticated editor to login", async () => {
    vi.mocked(requireEditor).mockResolvedValue(null);
    await expect(ClaimsIndexPage()).rejects.toThrow("NEXT_REDIRECT");
  });
});
