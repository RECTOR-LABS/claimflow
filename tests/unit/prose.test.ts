import { describe, expect, it } from "vitest";
import { formatPct, formatRobustScore } from "@/lib/format";
import type { EditionDraft } from "@/lib/pipeline/watchlist";
import type { ClaimCandidate } from "@/lib/pipeline/evaluate";
import { renderNoClaimEdition } from "@/lib/prose/no-claim";
import {
  PROHIBITED_TERMS,
  renderClaimSentence,
  renderWeeklyNote,
} from "@/lib/prose/templates";
import { statusMessage, type Status } from "@/lib/status";

// Prose module (plan Task 30, ADR-003, PRD §11): the renderers are
// template-only and deterministic — every number, timestamp, and issuer name
// is a literal substring of the computed claim/cycle JSON, prohibited
// editorial terms never appear, and the no-claim edition states the honest
// negative with the cycle's deterministic aggregates. No live service, no
// clock: the fixtures are stored-draft shapes exactly as Task 14 persists
// them (the shape EditionResponseSchema.draft serves).

const CLAIM: ClaimCandidate = {
  claimId: "claim-30-001",
  canonicalId: "wrapped-gold",
  issuerId: "wrapped-gold",
  issuerName: "Wrapper Gold",
  rwaName: "Gold",
  peerCount: 2,
  formulaVersion: "v1.2.0",
  cohortHash: "c0ffee30claimflow",
  baseHour: 14,
  asOf: "2026-12-07T12:00:00.000Z",
  completedAt: "2026-12-07T12:03:00.000Z",
  sign: "positive",
  currentDivergence: 0.0042,
  medianDivergence: 0.0002,
  mad: 0.0001,
  robustScore: 3.42,
  persistenceCount: 3,
  evidenceGrade: "A",
  status: "VERIFIED",
  counterarguments: [],
  claimSentence: renderClaimSentence({
    asOf: "2026-12-07T12:00:00.000Z",
    issuerName: "Wrapper Gold",
    divergence: 0.0042,
    peerCount: 2,
    rwaName: "Gold",
    robustScore: 3.42,
    persistenceCount: 3,
  }),
};

const CLAIM_DRAFT: EditionDraft = {
  cycleId: "cycle-2026-12-07",
  weekStart: "2026-12-07",
  kind: "claim",
  claim: CLAIM,
  rejections: [{ rwaId: "nvidia", reason: "INSUFFICIENT_DATA" }],
  selectedFrom: [
    { claimId: CLAIM.claimId, z1dp: 3.4, cohortQualifiedVolumeUsd: 500_000 },
  ],
};

const NO_CLAIM_REJECTIONS: { rwaId: string; reason: Status }[] = [
  { rwaId: "gold", reason: "INSUFFICIENT_DATA" },
  { rwaId: "nvidia", reason: "STALE" },
  { rwaId: "direxion-daily-semi-bull-3x-etf", reason: "STRUCTURAL_BREAK" },
];

const NO_CLAIM_DRAFT: EditionDraft = {
  cycleId: "cycle-2026-12-07",
  weekStart: "2026-12-07",
  kind: "no-claim",
  rejections: NO_CLAIM_REJECTIONS,
};

describe("prose", () => {
  it("every rendered number, timestamp, and issuer name string-matches the claim JSON", () => {
    const note = renderWeeklyNote(CLAIM_DRAFT);

    // The exact strings the computed JSON renders — and, one changed digit
    // at a time, proof the diff test discriminates: each near-miss is
    // absent, so any mutated number fails the contract.
    const divergencePct = formatPct(Math.abs(CLAIM.currentDivergence));
    const robustScore1dp = formatRobustScore(Math.abs(CLAIM.robustScore));
    const present = [
      `At ${CLAIM.asOf.slice(0, 16)} UTC`,
      `${CLAIM.issuerName}'s cumulative path`,
      divergencePct,
      `for the same ${CLAIM.rwaName}`,
      `${robustScore1dp}-robust-sigma`,
      `${CLAIM.persistenceCount} fresh snapshots agreed`,
      formatPct(Math.abs(CLAIM.medianDivergence)),
      formatPct(CLAIM.mad),
      `hour ${CLAIM.baseHour} UTC`,
      `\`${CLAIM.cohortHash}\``,
      `Evidence grade: ${CLAIM.evidenceGrade}`,
      `— ${CLAIM_DRAFT.weekStart}`,
      "[Read the methodology](/methodology)",
      "Price data provided by [CoinGecko](https://www.coingecko.com/en/api/)",
    ];
    for (const part of present) expect(note).toContain(part);

    const nearMisses = [
      `At 2026-12-07T12:01 UTC`,
      "Wrapper Silver's cumulative path",
      "0.43%",
      "0.03%",
      "0.02% absolute",
      "3.5-robust-sigma",
      "2 fresh snapshots agreed",
      "for the same Silver",
      "— 2026-12-14",
    ];
    for (const part of nearMisses) expect(note).not.toContain(part);

    // The stored claim sentence is quoted verbatim (the single source the
    // pipeline serves), and the editorial labeling holds.
    expect(note).toContain(CLAIM.claimSentence);
    expect(note).toContain("path difference");
    expect(note).toContain("divergence");
    expect(note).toContain("robust score, not a probability");
    // The pinned skeleton is title, sentence, divergence paragraph,
    // methodology link, attribution line — no unrequested section headings.
    expect(note).not.toContain("##");
  });

  it("prohibited terms never appear", () => {
    const note = renderWeeklyNote(CLAIM_DRAFT);
    const edition = renderNoClaimEdition(NO_CLAIM_DRAFT);
    for (const text of [note, edition, CLAIM.claimSentence]) {
      for (const term of PROHIBITED_TERMS) {
        expect(new RegExp(`\\b${term}\\b`, "i").test(text)).toBe(false);
      }
    }
  });

  it("claim sentence ends with the dislocation clause", () => {
    expect(
      CLAIM.claimSentence.endsWith(
        "This is a dislocation to investigate, not a trading instruction.",
      ),
    ).toBe(true);
    // The weekly note never appends to or truncates the sentence: the
    // rendered note keeps it as one contiguous paragraph.
    expect(renderWeeklyNote(CLAIM_DRAFT).indexOf(CLAIM.claimSentence)).toBeGreaterThan(-1);
  });

  it("no claim edition opens with the evidence bar statement and lists every member's rejection reason", () => {
    const edition = renderNoClaimEdition(NO_CLAIM_DRAFT);
    expect(edition.startsWith("The target did not meet the evidence bar this week.")).toBe(
      true,
    );
    for (const rejection of NO_CLAIM_REJECTIONS) {
      expect(edition).toContain(rejection.rwaId);
      // The gallery's voice: the member's reason copy, verbatim.
      expect(edition).toContain(statusMessage(rejection.reason));
    }

    // The row contract's single extra reason renders too — a member
    // skipped whole on the cycle budget is named, never dropped.
    const budgetEdition = renderNoClaimEdition({
      ...NO_CLAIM_DRAFT,
      rejections: [
        { rwaId: "gold", reason: "INSUFFICIENT_DATA" },
        { rwaId: "nvidia", reason: "CYCLE_BUDGET_REACHED" },
      ],
    });
    expect(budgetEdition).toContain("nvidia");
    expect(budgetEdition).toContain(
      "Cycle budget (≤ 75 calls) reached: the member is skipped whole — never partially evaluated.",
    );
  });

  it("state of the evidence block carries deterministic aggregates", () => {
    const edition = renderNoClaimEdition(NO_CLAIM_DRAFT);
    expect(edition).toContain("State of the evidence");
    // Deterministic facts from the stored cycle JSON: the outcome count
    // and the per-reason tallies.
    expect(edition).toContain("3 member outcomes");
    expect(edition).toContain("INSUFFICIENT_DATA — 1 member outcome");
    expect(edition).toContain("STALE — 1 member outcome");
    expect(edition).toContain("STRUCTURAL_BREAK — 1 member outcome");
    expect(edition).not.toContain("2 member outcomes");
    // Pure composition: the same draft renders byte-identically.
    expect(renderNoClaimEdition(NO_CLAIM_DRAFT)).toBe(edition);
    expect(renderWeeklyNote(CLAIM_DRAFT)).toBe(renderWeeklyNote(CLAIM_DRAFT));

    // The live pipeline pins epoch-ms: the note renders the human UTC hour,
    // never the raw number. The seed's plain hour keeps `hour 14 UTC` bytes.
    const epochNote = renderWeeklyNote({
      ...CLAIM_DRAFT,
      claim: { ...CLAIM, baseHour: 1796709600000 },
    });
    expect(epochNote).toContain("2026-12-08 06:00 UTC");
    expect(epochNote).not.toContain("1796709600000");

    // A different cycle's tally moves with its draft — the aggregates are
    // computed, never hardcoded.
    const twoStrikes = renderNoClaimEdition({
      ...NO_CLAIM_DRAFT,
      rejections: [
        { rwaId: "gold", reason: "STALE" },
        { rwaId: "nvidia", reason: "STALE" },
        { rwaId: "direxion-daily-semi-bull-3x-etf", reason: "STRUCTURAL_BREAK" },
      ],
    });
    expect(twoStrikes).toContain("STALE — 2 member outcomes");
    expect(twoStrikes).toContain("STRUCTURAL_BREAK — 1 member outcome");
    expect(twoStrikes).not.toContain("INSUFFICIENT_DATA —");

    // Fail closed at the seam: the wrong draft kind for a renderer is a
    // caller bug, never silently rendered.
    expect(() => renderWeeklyNote(NO_CLAIM_DRAFT)).toThrow(RangeError);
    expect(() => renderNoClaimEdition(CLAIM_DRAFT)).toThrow(RangeError);
    expect(() =>
      renderWeeklyNote({ ...CLAIM_DRAFT, claim: undefined }),
    ).toThrow(RangeError);
    expect(() =>
      renderNoClaimEdition({ ...NO_CLAIM_DRAFT, rejections: [] }),
    ).toThrow(RangeError);
  });
});
