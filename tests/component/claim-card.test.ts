import { render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import axe from "axe-core";
import type { AxeResults } from "axe-core";

// axe-core probes the canvas for its color metrics; jsdom has no 2D
// context and logs a "Not implemented" error on every probe.
HTMLCanvasElement.prototype.getContext = vi.fn(() => null);

import { ClaimCard } from "@/components/claim-card/claim-card";
import { FormulaBlock } from "@/components/claim-card/formula-block";
import { VerificationRow } from "@/components/claim-card/verification-row";
import { CounterargumentBlock } from "@/components/claim-card/counterargument";
import ClaimPage from "@/app/claims/[claimId]/page";
import type { ClaimPayload } from "@/lib/api/contracts";
import { formatAge, formatPct, formatRobustScore } from "@/lib/format";
import { renderClaimSentence } from "@/lib/prose/templates";
import { ApiContractError, apiFetch } from "@/lib/api/client";

vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal()),
  apiFetch: vi.fn(),
}));

// Create elements without JSX: vitest compiles .ts (not .tsx) here, and the
// brief pins this exact filename.

const claim = (over: Partial<ClaimPayload> = {}): ClaimPayload => ({
  claimId: "claim-test-001",
  canonicalId: "wrapped-bitcoin",
  issuerId: "issuer-a",
  issuerName: "Wrapper A",
  rwaName: "Gold",
  peerCount: 4,
  formulaVersion: "v1.2.0",
  cohortHash: "c0ffee1234567890abcdef",
  baseHour: 14,
  asOf: "2026-12-05T12:00:00.000Z",
  completedAt: "2026-12-05T12:03:00.000Z",
  sign: "positive",
  currentDivergence: 0.0042,
  medianDivergence: 0.0002,
  mad: 0.0001,
  robustScore: 3.4,
  excessDivergence: 0.0031,
  persistenceCount: 3,
  evidenceGrade: "A",
  status: "VERIFIED",
  counterarguments: [
    "Venue Xdex: converted_volume.usd 8210 USD is below the 10000 USD floor.",
  ],
  claimSentence: renderClaimSentence({
    asOf: "2026-12-05T12:00:00.000Z",
    issuerName: "Wrapper A",
    divergence: 0.0042,
    peerCount: 4,
    rwaName: "Gold",
    robustScore: 3.4,
    persistenceCount: 3,
  }),
  evidenceUrl: "/evidence/claim-test-001.json",
  verification: {
    quoteDifference: -0.004,
    quoteTolerance: 0.011,
    rpcSlots: [314159265, 314159266],
    decimalsAgree: true,
    venueDataAsOf: "2026-12-05T12:02:18.000Z",
  },
  ...over,
});

const renderCard = (over: Partial<ClaimPayload> = {}) =>
  render(createElement(ClaimCard, { claim: claim(over) }));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("ClaimCard", () => {
  it("claim sentence is the first content element", () => {
    const { container } = renderCard();
    const card = container.querySelector("[data-testid=claim-card]");
    expect(card).not.toBeNull();
    const first = card!.firstElementChild;
    expect(first?.getAttribute("data-testid")).toBe("claim-sentence");
    // h1-priority: the sentence is the card's heading.
    expect(first?.tagName).toBe("H1");
    expect(first?.textContent).toContain("At 2026-12-05T12:00 UTC");
  });

  it("numbers string-match the claim json", () => {
    renderCard();
    const stat = (testid: string) =>
      document.querySelector(`[data-testid=${testid}]`)?.textContent ?? "";
    // Every numeric field renders through the shared formatter, so the
    // exact formatter output for the payload value is on the card.
    expect(stat("stat-divergence")).toBe(formatPct(0.0042));
    expect(stat("stat-excess")).toBe(formatPct(0.0031));
    expect(stat("stat-robust-score")).toBe(formatRobustScore(3.4));
    expect(stat("stat-peers")).toBe("4");
    expect(stat("stat-persistence")).toBe("3");
    // The sign renders as enum text, never color-only.
    expect(screen.getByTestId("claim-sign").textContent).toContain("positive");
  });

  it("robust score carries the not-a-probability label", () => {
    renderCard();
    const label = screen.getByText(/robust score, not a probability/i);
    expect(label).toBeTruthy();
  });

  it("context row keeps the human-readable context", () => {
    renderCard();
    const context = screen.getByTestId("context-row").textContent ?? "";
    expect(context).toContain("2026-12-05T12:00:00.000Z");
    expect(context).toContain("2026-12-05T12:03:00.000Z");
    expect(context).toContain("14:00 UTC");
    expect(context).not.toContain("v1.2.0");
    expect(context).not.toContain("c0ffee12");
    const grade = screen.getByTestId("evidence-grade");
    expect(grade.textContent).toBe("Evidence grade A");
  });

  it("base hour renders the human UTC hour for an epoch-ms pin, never the raw number", () => {
    renderCard({ baseHour: 1796709600000 });
    const context = screen.getByTestId("context-row").textContent ?? "";
    expect(context).toContain("2026-12-08 06:00 UTC");
    expect(context).not.toContain("1796709600000");
  });

  it("verification row shows quote difference tolerance decimals and freshness", () => {
    renderCard();
    const row = screen.getByTestId("verification-row").textContent ?? "";
    expect(row).toContain(formatPct(-0.004));
    expect(row).toContain(formatPct(0.011));
    expect(row).not.toContain("314159265");
    expect(row).toContain("agree");
    // Venue freshness: the venue-data age rendered against completion.
    expect(row).toContain(
      formatAge("2026-12-05T12:02:18.000Z", "2026-12-05T12:03:00.000Z"),
    );
  });

  it("technical line carries formula version cohort hash and rpc slots with the evidence link", () => {
    renderCard();
    const line = screen.getByTestId("technical-line").textContent ?? "";
    expect(line).toContain("v1.2.0");
    expect(line).toContain("c0ffee1234567890abcdef");
    expect(line).toContain("314159265");
    expect(line).toContain("314159266");
    const link = screen.getByTestId("technical-line").querySelector(
      'a[href="/evidence/claim-test-001"]',
    );
    expect(link).toBeTruthy();
  });

  it("technical line omits rpc slots when verification is absent", () => {
    renderCard({ verification: undefined });
    const line = screen.getByTestId("technical-line").textContent ?? "";
    expect(line).toContain("v1.2.0");
    expect(line).toContain("c0ffee1234567890abcdef");
    expect(line).not.toContain("314159265");
  });

  it("a missing verification payload renders the labeled unavailable state, never invented numbers", () => {
    renderCard({ verification: undefined });
    const row = screen.getByTestId("verification-row").textContent ?? "";
    expect(row).toContain("unavailable");
    expect(row).not.toContain("314159265");
  });

  it("counterargument block is always present", () => {
    const first = renderCard();
    expect(screen.getByTestId("counterargument").textContent).toContain(
      "Venue Xdex",
    );
    first.unmount();
    renderCard({ counterarguments: [] });
    expect(screen.getByTestId("counterargument").textContent).toContain(
      "no excluded venue",
    );
  });

  it("evidence link and attribution are present", () => {
    renderCard();
    // The pinned deep link goes to the inspector page, not the raw bundle.
    expect(screen.getByRole("link", { name: /Evidence bundle/ }).getAttribute("href")).toBe(
      "/evidence/claim-test-001",
    );
    expect(
      screen.getByRole("link", { name: /Data powered by CoinGecko/ }),
    ).toBeTruthy();
  });

  it("forbidden terms never render", () => {
    const { container } = renderCard();
    const text = container.textContent ?? "";
    // The single permitted occurrence of "probability" is inside the exact
    // robust-score label.
    const probabilityHits = text.toLowerCase().match(/probability/g) ?? [];
    expect(probabilityHits).toHaveLength(1);
    expect(text.toLowerCase()).toMatch(/robust score, not a probability/);
    for (const term of ["p-value", "safe", "risky", "buy", "sell"]) {
      expect(text.toLowerCase()).not.toContain(term);
    }
  });

  it("classNames prop applies custom region classes without stripping base token classes", () => {
    const { container } = render(
      createElement(ClaimCard, {
        claim: claim(),
        classNames: {
          card: "x-card",
          claimSentence: "x-sentence",
          verificationRow: "x-verification",
          counterargument: "x-counter",
          attribution: "x-attribution",
        },
      }),
    );
    const card = container.querySelector("[data-testid=claim-card]")!;
    expect(card.className).toContain("rounded-2xl");
    expect(card.className).toContain("x-card");
    const sentence = container.querySelector("[data-testid=claim-sentence]")!;
    expect(sentence.className).toContain("font-display");
    expect(sentence.className).toContain("x-sentence");
    const verification = container.querySelector("[data-testid=verification-row]")!;
    expect(verification.className).toContain("x-verification");
    const counter = container.querySelector("[data-testid=counterargument]")!;
    expect(counter.className).toContain("x-counter");
    const attribution = container.querySelector("[data-testid=claim-attribution]")!;
    expect(attribution.className).toContain("x-attribution");
  });

  it("reveal staggers blocks and is disabled under reduced motion", () => {
    const { container } = renderCard();
    const card = container.querySelector("[data-testid=claim-card]")!;
    // The card enters with the named fade-in-up animation.
    expect(card.className).toContain("motion-safe:animate-fade-in-up");
    // The §11.6 sequence: formula block → verification strip → context row →
    // counterargument, staggered 80 ms via the named reveal tokens whose
    // animation shorthand carries its own delay.
    const stages: [string, string][] = [
      ["formula-block", "motion-safe:animate-reveal-80"],
      ["verification-row", "motion-safe:animate-reveal-160"],
      ["context-row", "motion-safe:animate-reveal-240"],
      ["counterargument", "motion-safe:animate-reveal-320"],
    ];
    for (const [testid, stageClass] of stages) {
      const el = container.querySelector(`[data-testid=${testid}]`);
      expect(el, testid).not.toBeNull();
      expect(el!.className).toContain(stageClass);
    }
    // The claim sentence never animates and never delays.
    const sentence = container.querySelector("[data-testid=claim-sentence]")!;
    expect(sentence.className).not.toContain("animate-");
    expect(sentence.className).not.toContain("animation-delay");
    // Reduced-motion end state: every animation class is motion-gated, so
    // reduced-motion users get everything rendered immediately.
    for (const el of [card, ...stages.map(([testid]) => container.querySelector(`[data-testid=${testid}]`))]) {
      for (const cls of el!.className.split(/\s+/)) {
        if (cls.includes("animate-")) {
          expect(cls.startsWith("motion-safe:")).toBe(true);
        }
      }
    }
  });

  it("360px width classes are present on the card root", () => {
    const { container } = renderCard();
    const card = container.querySelector("[data-testid=claim-card]")!;
    expect(card.className).toContain("max-w-full");
    expect(card.className).toContain("break-words");
  });

  it("axe reports zero critical or serious violations on the rendered card", async () => {
    const { container } = renderCard();
    // Render-presence guard: a silently empty render must not pass the gate.
    expect(container.querySelector("[data-testid=claim-card]")).not.toBeNull();
    const { promise, resolve, reject } = Promise.withResolvers<AxeResults>();
    axe.run(
      container,
      { resultTypes: ["violations"] },
      (err, r) => (err ? reject(err) : resolve(r)),
    );
    const results = await promise;
    const blocking = results.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    expect(blocking).toEqual([]);
  });
});

describe("FormulaBlock", () => {
  it("substitutes the claim's computed values through the shared formatters", () => {
    const { container } = render(createElement(FormulaBlock, { claim: claim() }));
    const text = container.textContent ?? "";
    expect(text).toContain(formatPct(0.0042));
    expect(text).toContain(formatPct(0.0002));
    expect(text).toContain(formatPct(0.0001));
    expect(text).toContain(formatRobustScore(3.4));
    // The formula is monospace/tabular, not prose.
    const root = container.firstElementChild!;
    expect(root.className).toContain("font-mono");
    expect(root.className).toContain("tabular-nums");
  });
});

describe("VerificationRow", () => {
  it("decimals disagreement renders as text with its tone, never color-only", () => {
    render(
      createElement(VerificationRow, {
        verification: {
          quoteDifference: 0.002,
          quoteTolerance: 0.01,
          rpcSlots: [99],
          decimalsAgree: false,
          venueDataAsOf: "2026-12-05T12:02:18.000Z",
        },
        completedAt: "2026-12-05T12:03:00.000Z",
      }),
    );
    expect(screen.getByText("disagree")).toBeTruthy();
  });
});

describe("CounterargumentBlock", () => {
  it("renders every generated counterargument as a list item", () => {
    const items = [
      "Venue Xdex: converted_volume.usd 8210 USD is below the 10000 USD floor.",
      "Largest Solana pool 9xQQ holds a $1.2M reserve — 8.10% of the $14.9M qualified 24 h venue volume.",
    ];
    const { container } = render(
      createElement(CounterargumentBlock, { counterarguments: items }),
    );
    const rendered = container.querySelectorAll("li");
    expect(rendered).toHaveLength(2);
    expect(container.textContent).toContain("9xQQ");
  });
});

describe("ClaimsPage", () => {
  const params = Promise.resolve({ claimId: "claim-test-001" });

  it("a VERIFIED claim renders the card", async () => {
    vi.mocked(apiFetch).mockResolvedValue(claim());
    render(await ClaimPage({ params }));
    expect(screen.getByTestId("claim-card")).toBeTruthy();
    expect(screen.getByTestId("claim-sentence")).toBeTruthy();
  });

  it("non verified status renders gallery state instead of a card", async () => {
    vi.mocked(apiFetch).mockResolvedValue(claim({ status: "STALE_CACHE" }));
    render(await ClaimPage({ params }));
    expect(screen.queryByTestId("claim-card")).toBeNull();
    expect(screen.getByText("STALE_CACHE")).toBeTruthy();
    expect(screen.getByText(/publication is blocked/i)).toBeTruthy();
  });

  it("a missing claim renders the designed unavailable state", async () => {
    vi.mocked(apiFetch).mockRejectedValue(
      new ApiContractError("GET /api/claims/claim-test-001 failed with status 404"),
    );
    render(await ClaimPage({ params }));
    expect(screen.queryByTestId("claim-card")).toBeNull();
    expect(screen.getByRole("heading", { name: "Claim unavailable" })).toBeTruthy();
    expect(screen.getByText(/fails closed/i)).toBeTruthy();
  });

  it("axe reports zero critical or serious violations on the rendered page", async () => {
    vi.mocked(apiFetch).mockResolvedValue(claim());
    const { container } = render(await ClaimPage({ params }));
    expect(screen.getByTestId("claim-card")).toBeTruthy();
    const { promise, resolve, reject } = Promise.withResolvers<AxeResults>();
    axe.run(
      container,
      { resultTypes: ["violations"] },
      (err, r) => (err ? reject(err) : resolve(r)),
    );
    const results = await promise;
    const blocking = results.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    expect(blocking).toEqual([]);
  });
});
