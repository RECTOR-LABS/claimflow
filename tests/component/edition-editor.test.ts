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

// jsdom lacks ResizeObserver; Radix measures dialog/radio content with it.
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  } as unknown as typeof ResizeObserver;
}

// jsdom lacks scrollIntoView; cmdk scrolls the selected item into view.
if (typeof Element.prototype.scrollIntoView === "undefined") {
  Element.prototype.scrollIntoView = () => {};
}

import EditionPage from "@/app/editions/[week]/page";
import EditorEditionPage from "@/app/editor/editions/[week]/page";
import { ProseForm, EditionApprove } from "@/components/editor/prose-form";
import { RejectDialog } from "@/components/editor/reject-dialog";
import { OriginalityRubric } from "@/components/editor/originality-rubric";
import { CommandPalette } from "@/components/editor/command-palette";
import { ApiContractError, apiFetch } from "@/lib/api/client";
import { requireEditor } from "@/lib/session";
import { statusMessage } from "@/lib/status";
import { redirect } from "next/navigation";

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));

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
  useRouter: () => ({ push: router.push, refresh: router.refresh }),
  // Next's redirect() aborts the render by throwing; the mock mirrors it.
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));

// ——— fixtures (visibly synthetic, the EditionResponseSchema wire shape) ——

const CLAIM = {
  claimId: "claim-33-001",
  canonicalId: "wrapped-gold",
  issuerId: "issuer-goldwrap",
  issuerName: "Gold Wrapper Co",
  rwaName: "Gold",
  peerCount: 3,
  formulaVersion: "robust-z@1",
  cohortHash: "c0ffee33claimflow",
  baseHour: 14,
  asOf: "2026-12-03T12:00:00.000Z",
  completedAt: "2026-12-03T12:03:00.000Z",
  sign: "positive" as const,
  currentDivergence: 0.0042,
  medianDivergence: 0.0002,
  mad: 0.0001,
  robustScore: 3.4,
  persistenceCount: 3,
  evidenceGrade: "A" as const,
  counterarguments: ["One venue quotes wider than the others."],
  claimSentence:
    "At 2026-12-03T12:00 UTC, Gold Wrapper Co's cumulative path was 0.42% above the median path.",
};

const claimEdition = (
  over: Record<string, unknown> = {},
): Record<string, unknown> => ({
  weekStart: "2026-12-01",
  weekEnd: "2026-12-07",
  kind: "claim",
  draft: {
    cycleId: "cycle-2026-12-01",
    kind: "claim",
    claim: CLAIM,
    rejections: [{ rwaId: "nvidia", reason: "STALE" }],
    selectedFrom: [
      { claimId: CLAIM.claimId, z1dp: 3.4, cohortQualifiedVolumeUsd: 645_000_000 },
    ],
  },
  bodyMarkdown:
    "## Week 49\n\nThe path difference held at 0.42% above the median. " +
    "Price data provided by [CoinGecko](https://www.coingecko.com/en/api/).",
  reviewedBy: null,
  reviewedAt: null,
  publishedAt: null,
  canonicalUrl: null,
  ...over,
});

const noClaimEdition = (
  over: Record<string, unknown> = {},
): Record<string, unknown> => ({
  weekStart: "2026-12-01",
  weekEnd: "2026-12-07",
  kind: "no-claim",
  draft: {
    cycleId: "cycle-2026-12-01",
    kind: "no-claim",
    claim: null,
    rejections: [
      { rwaId: "gold", reason: "INSUFFICIENT_DATA" },
      { rwaId: "nvidia", reason: "STALE" },
      { rwaId: "direxion-daily-semi-bull-3x-etf", reason: "STALE" },
    ],
    selectedFrom: [],
  },
  bodyMarkdown: "",
  reviewedBy: null,
  reviewedAt: null,
  publishedAt: null,
  canonicalUrl: null,
  ...over,
});

const JSON_OK = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
  });

/** The double-submit CSRF pair the editor UI echoes (session.ts). */
const CSRF_COOKIE = "cf_csrf=csrf-token-33";

beforeEach(() => {
  vi.mocked(requireEditor).mockResolvedValue({ userId: "editor" });
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  router.push.mockReset();
  router.refresh.mockReset();
});

// ——— 1. public edition page ——

describe("EditionPage", () => {
  it("edition page renders body markdown with attribution", async () => {
    vi.mocked(apiFetch).mockResolvedValue(claimEdition() as never);
    render(
      await EditionPage({ params: Promise.resolve({ week: "2026-12-01" }) }),
    );

    // the stored body markdown renders as HTML (marked + sanitized)
    expect(screen.getByRole("heading", { name: "Week 49" })).toBeTruthy();
    expect(screen.getByText(/The path difference held at 0\.42%/)).toBeTruthy();
    // attribution primitive present on the data surface (SPEC-FE §7)
    expect(
      screen.getByRole("link", { name: /Data powered by CoinGecko/ }),
    ).toBeTruthy();
    // the editorial checklist names the draft state honestly
    expect(
      screen.getByText(/Pending editorial review/),
    ).toBeTruthy();
    // the evidence link is mandatory on the edition (SPEC-FE §3.4)
    const evidence = screen.getByRole("link", { name: /Evidence bundle/ });
    expect(evidence.getAttribute("href")).toBe("/evidence/claim-33-001");
  });

  it("no claim week renders the state of the evidence aggregates", async () => {
    vi.mocked(apiFetch).mockResolvedValue(noClaimEdition() as never);
    render(
      await EditionPage({ params: Promise.resolve({ week: "2026-12-01" }) }),
    );

    // the honest negative renders from the prose module (bodyMarkdown empty)
    expect(
      screen.getByText(
        /The target did not meet the evidence bar this week\./,
      ),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", {
        name: "ClaimFlow weekly edition — 2026-12-01",
      }),
    ).toBeTruthy();

    // the BarList micro-viz carries the deterministic rejection tallies;
    // the visible row label is the typed sentence, never the §9.2 enum
    const viz = screen.getByTestId("state-of-evidence");
    expect(
      within(viz).getByText(statusMessage("INSUFFICIENT_DATA")),
    ).toBeTruthy();
    expect(within(viz).getByText(statusMessage("STALE"))).toBeTruthy();
    expect(within(viz).getByText("1 member outcome")).toBeTruthy();
    expect(within(viz).getByText("2 member outcomes")).toBeTruthy();
  });

  it("enum codes live in the tally rows' disclosures", async () => {
    vi.mocked(apiFetch).mockResolvedValue(noClaimEdition() as never);
    render(
      await EditionPage({ params: Promise.resolve({ week: "2026-12-01" }) }),
    );

    const rows = within(
      screen.getByTestId("state-of-evidence"),
    ).getAllByRole("listitem");
    // 3 rejections collapse into 2 deterministic tally rows
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      // presence: the enum code is exactly the disclosure's content
      const rowDetails = row.querySelector("details");
      expect(rowDetails).toBeTruthy();
      const code = within(rowDetails!).getByText(
        /^(INSUFFICIENT_DATA|STALE)$/,
      ).textContent;
      // absence by region: the visible row (clone minus its details
      // subtree) speaks the human sentence — the bare code is gone
      const clone = row.cloneNode(true) as HTMLElement;
      clone.querySelector("details")?.remove();
      expect(clone.textContent).not.toContain(code);
      // the hover title attribute is retired with the gallery voice
      expect(clone.querySelector("[title]")).toBeNull();
    }
  });

  it("unknown week renders the designed unavailable state, never a 500", async () => {
    vi.mocked(apiFetch).mockRejectedValue(
      new ApiContractError(
        "GET /api/editions/2030-01-05 failed with status 404",
      ),
    );
    render(
      await EditionPage({ params: Promise.resolve({ week: "2030-01-05" }) }),
    );
    expect(screen.getByText(/Edition unavailable/)).toBeTruthy();
  });

  it("axe reports zero critical or serious violations", async () => {
    vi.mocked(apiFetch).mockResolvedValue(claimEdition() as never);
    const { container } = render(
      await EditionPage({ params: Promise.resolve({ week: "2026-12-01" }) }),
    );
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

describe("EditionBody", () => {
  it("claim edition with a claim-less draft renders unavailable, never half an edition", async () => {
    const edition = claimEdition({ bodyMarkdown: "" });
    (edition.draft as Record<string, unknown>).claim = null;
    vi.mocked(apiFetch).mockResolvedValue(edition as never);
    render(
      await EditionPage({ params: Promise.resolve({ week: "2026-12-01" }) }),
    );
    // a malformed claim-kind draft fails closed to the designed state —
    // never a rendered "claim edition" without its claim, never a 500
    expect(screen.getByText(/Edition unavailable/)).toBeTruthy();
    expect(screen.queryByTestId("edition-body")).toBeNull();
  });
});


// ——— 2. editor edition page ——

describe("EditorEditionPage", () => {
  it("prose fields enabled computed fields disabled", async () => {
    // no stored prose: the editor page seeds the tool-generated note
    vi.mocked(apiFetch).mockResolvedValue(
      claimEdition({ bodyMarkdown: "" }) as never,
    );
    render(
      await EditorEditionPage({ params: Promise.resolve({ week: "2026-12-01" }) }),
    );

    // the prose textarea is editable and seeded with the tool-generated note
    // (the editor approves rendered prose, never authors numbers)
    const prose = screen.getByRole("textbox", { name: /Edition prose/ });
    expect(prose).toBeEnabled();
    expect(prose.textContent).toContain("ClaimFlow weekly edition — 2026-12-01");

    // every computed field renders read-only: disabled at the control
    for (const label of [
      "Week start",
      "Robust score, not a probability",
      "Cohort hash",
      "Evidence grade",
    ]) {
      expect(screen.getByRole("textbox", { name: label })).toBeDisabled();
    }
  });

  it("unauthenticated editor is redirected to the login screen", async () => {
    vi.mocked(requireEditor).mockResolvedValue(null);
    // Next's redirect() aborts the render by throwing; mirror it here.
    vi.mocked(redirect).mockImplementation(() => {
      throw new Error("NEXT_REDIRECT");
    });
    await expect(
      EditorEditionPage({ params: Promise.resolve({ week: "2026-12-01" }) }),
    ).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/editor/login");
  });

  it("claim edition with a claim-less draft renders the same unavailable state as the public page", async () => {
    const edition = claimEdition({ bodyMarkdown: "" });
    (edition.draft as Record<string, unknown>).claim = null;
    vi.mocked(apiFetch).mockResolvedValue(edition as never);
    render(
      await EditorEditionPage({ params: Promise.resolve({ week: "2026-12-01" }) }),
    );
    // the editor surface mirrors the public guard: the same malformed
    // payload gets the same designed state — nothing editable, no prose
    // form, no half an edition
    expect(screen.getByText(/Edition unavailable/)).toBeTruthy();
    expect(screen.queryByTestId("prose-form")).toBeNull();
    expect(screen.queryByTestId("edition-approve")).toBeNull();
  });

  it("axe reports zero critical or serious violations", async () => {
    vi.mocked(apiFetch).mockResolvedValue(claimEdition() as never);
    const { container } = render(
      await EditorEditionPage({ params: Promise.resolve({ week: "2026-12-01" }) }),
    );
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

// ——— 3. the approval action ——

describe("EditionApprove", () => {
  it("approve edition action posts and surfaces the canonical url", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      JSON_OK({
        edition: {
          ...claimEdition(),
          reviewedBy: "Morgan Aldridge",
          reviewedAt: "2026-12-06T09:00:00.000Z",
          publishedAt: "2026-12-06T09:00:00.000Z",
          canonicalUrl: "https://claimflow.rectorspace.com/editions/2026-12-01",
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    document.cookie = CSRF_COOKIE;

    render(
      createElement(EditionApprove, {
        week: "2026-12-01",
        publishedAt: null,
        canonicalUrl: null,
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: /Approve and publish/ }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("/api/editor/editions/2026-12-01/approve");
    expect(init.method).toBe("POST");
    expect(
      (init.headers as Record<string, string>)["x-csrf-token"],
    ).toBe("csrf-token-33");

    // the canonical url surfaces to the editor (ADR-014 origin)
    await waitFor(() => {
      expect(
        screen.getByText(/claimflow\.rectorspace\.com\/editions\/2026-12-01/),
      ).toBeTruthy();
    });
  });

  it("published edition renders the stamp instead of the action", () => {
    render(
      createElement(EditionApprove, {
        week: "2026-12-01",
        publishedAt: "2026-12-06T09:00:00.000Z",
        canonicalUrl: "https://claimflow.rectorspace.com/editions/2026-12-01",
      }),
    );
    expect(
      screen.queryByRole("button", { name: /Approve and publish/ }),
    ).toBeNull();
    expect(screen.getByText(/Published/)).toBeTruthy();
    expect(
      screen.getByText(/claimflow\.rectorspace\.com\/editions\/2026-12-01/),
    ).toBeTruthy();
  });
});

// ——— 4. prose form ——

describe("ProseForm", () => {
  it("save posts bodyMarkdown only with the csrf pair", async () => {
    const fetchMock = vi.fn().mockResolvedValue(JSON_OK({ edition: {} }));
    vi.stubGlobal("fetch", fetchMock);
    document.cookie = CSRF_COOKIE;

    render(
      createElement(ProseForm, {
        week: "2026-12-01",
        initialProse: "# ClaimFlow weekly edition — 2026-12-01",
      }),
    );
    const prose = screen.getByRole("textbox", { name: /Edition prose/ });
    fireEvent.change(prose, { target: { value: "# Revised prose" } });
    fireEvent.click(screen.getByRole("button", { name: /Save prose/ }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("/api/editor/editions/2026-12-01/prose");
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(String(init.body))).toEqual({
      bodyMarkdown: "# Revised prose",
    });
    expect(
      (init.headers as Record<string, string>)["x-csrf-token"],
    ).toBe("csrf-token-33");
    await waitFor(() => {
      expect(screen.getByText(/Prose saved/)).toBeTruthy();
    });
  });

  it("a designed error envelope surfaces its message", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: "PROSE_FIELD_FORBIDDEN",
            message: "Computed fields are immutable server-side and disabled in the UI.",
          },
        }),
        { status: 403, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    document.cookie = CSRF_COOKIE;

    render(
      createElement(ProseForm, { week: "2026-12-01", initialProse: "draft" }),
    );
    fireEvent.click(screen.getByRole("button", { name: /Save prose/ }));
    await waitFor(() => {
      expect(
        screen.getByText(/Computed fields are immutable server-side/),
      ).toBeTruthy();
    });
  });
});

// ——— 5. reject dialog ——

describe("RejectDialog", () => {
  it("reject dialog requires a reason code", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(JSON_OK({ ok: true, claimId: "claim-9", reason: "STALE" }));
    vi.stubGlobal("fetch", fetchMock);
    document.cookie = CSRF_COOKIE;

    render(createElement(RejectDialog, { claimId: "claim-9" }));
    fireEvent.click(screen.getByRole("button", { name: "Reject" }));

    const dialog = screen.getByRole("dialog");
    // the options are the §9.2 enum (VERIFIED excluded: it is the success state)
    expect(within(dialog).getByRole("radio", { name: "Reason STALE" })).toBeTruthy();
    expect(within(dialog).getByRole("radio", { name: "Reason NO_CLAIM" })).toBeTruthy();
    expect(
      within(dialog).queryByRole("radio", { name: "Reason VERIFIED" }),
    ).toBeNull();

    // no reason chosen → the destructive confirm stays disabled
    const confirm = within(dialog).getByRole("button", { name: /Reject claim/ });
    expect(confirm).toBeDisabled();

    fireEvent.click(within(dialog).getByRole("radio", { name: "Reason STALE" }));
    expect(confirm).toBeEnabled();

    fireEvent.click(confirm);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("/api/editor/claims/claim-9/reject");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ reason: "STALE" });
    expect(
      (init.headers as Record<string, string>)["x-csrf-token"],
    ).toBe("csrf-token-33");
  });
});

// ——— 6. originality rubric ——

describe("OriginalityRubric", () => {
  const answer = (question: number, score: number) => {
    fireEvent.click(
      screen.getByRole("radio", { name: `Question ${question}: score ${score}` }),
    );
  };

  it("rubric total is live and publish disabled under 8 or with any zero", () => {
    render(createElement(OriginalityRubric, { claimId: "claim-9" }));

    const publish = screen.getByRole("button", { name: /Publish claim/ });
    expect(publish).toBeDisabled();

    // 7/10, fully answered, no zeros — under the gate
    answer(1, 2);
    answer(2, 2);
    answer(3, 1);
    answer(4, 1);
    answer(5, 1);
    expect(screen.getByText(/Total 7\/10/)).toBeTruthy();
    expect(publish).toBeDisabled();

    // one zero with total 8 — still gated (a zero answer blocks publish)
    answer(3, 2);
    answer(4, 2);
    answer(5, 0);
    expect(screen.getByText(/Total 8\/10/)).toBeTruthy();
    expect(publish).toBeDisabled();

    // 8 clean — the gate opens
    answer(5, 1);
    expect(screen.getByText(/Total 9\/10/)).toBeTruthy();
    expect(publish).toBeEnabled();

    // 8 clean at the exact floor stays open
    answer(1, 1);
    expect(screen.getByText(/Total 8\/10/)).toBeTruthy();
    expect(publish).toBeEnabled();
  });

  it("publish posts the five answers with the csrf pair", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      JSON_OK({
        publication: { id: "pub-1" },
        originality: { claimId: "claim-9", answers: [2, 2, 2, 2, 1], total: 9 },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    document.cookie = CSRF_COOKIE;

    render(createElement(OriginalityRubric, { claimId: "claim-9" }));
    for (const [q, s] of [
      [1, 2],
      [2, 2],
      [3, 2],
      [4, 2],
      [5, 1],
    ] as const) {
      answer(q, s);
    }
    fireEvent.click(screen.getByRole("button", { name: /Publish claim/ }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("/api/editor/claims/claim-9/approve");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({
      answers: [2, 2, 2, 2, 1],
    });
  });
});

// ——— 7. command palette ——

describe("CommandPalette", () => {
  it("command palette opens with cmd k and lists routes", async () => {
    render(createElement(CommandPalette, { editorConfigured: true }));

    // the trigger advertises the shortcut
    const trigger = screen.getByTestId("command-palette-trigger");
    expect(trigger.textContent).toContain("⌘K");

    fireEvent.keyDown(document, { key: "k", metaKey: true, ctrlKey: false });
    const dialog = await screen.findByRole("dialog");

    // watchlist/workspace/claims/editor routes are listed with their group
    const options = within(dialog).getAllByRole("option");
    const labels = options.map((o) => o.textContent);
    expect(labels.some((t) => t?.includes("Watchlist"))).toBe(true);
    expect(labels.some((t) => t?.includes("Workspace: Gold"))).toBe(true);
    expect(labels.some((t) => t?.includes("Methodology"))).toBe(true);
    expect(labels.some((t) => t?.includes("Editor"))).toBe(true);

    // navigating closes the palette and pushes the route
    fireEvent.click(
      within(dialog).getByRole("option", { name: /Methodology/ }),
    );
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/methodology"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("alt+letter shortcuts navigate without typing into the filter", async () => {
    render(createElement(CommandPalette, { editorConfigured: true }));
    fireEvent.keyDown(document, { key: "k", metaKey: true, ctrlKey: false });
    const dialog = await screen.findByRole("dialog");
    fireEvent.keyDown(dialog, { key: "w", altKey: true });
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
  });

  it("hides the editor group when the editor is not configured", async () => {
    render(createElement(CommandPalette, { editorConfigured: false }));
    fireEvent.keyDown(document, { key: "k", metaKey: true, ctrlKey: false });
    const dialog = await screen.findByRole("dialog");

    // The public routes stay reachable; the editor workflow degrades away
    // entirely — no sign-in link that could never succeed.
    const options = within(dialog).getAllByRole("option");
    const labels = options.map((o) => o.textContent);
    expect(labels.some((t) => t?.includes("Watchlist"))).toBe(true);
    expect(labels.some((t) => t?.includes("Editor"))).toBe(false);
    expect(screen.queryByRole("option", { name: /Editor: sign in/ })).toBeNull();

    // The alt+<chip> jump map honors the same posture: the editor chips
    // (L, R, C, T, P, E) do nothing; a public chip still jumps.
    fireEvent.keyDown(dialog, { key: "l", altKey: true });
    expect(router.push).not.toHaveBeenCalledWith("/editor/login");
    fireEvent.keyDown(dialog, { key: "m", altKey: true });
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/methodology"));
  });
});
