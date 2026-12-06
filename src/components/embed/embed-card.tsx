import type { ClaimCardClassNames } from "@/components/claim-card/claim-card";
import type { ClaimPayload } from "@/lib/api/contracts";
import type { EvidenceBundleV1 } from "@/lib/evidence/bundle";
import { formatAge, formatBaseHour, formatPct, formatRobustScore } from "@/lib/format";
import { cn } from "@/lib/utils";

import { escapeHtml } from "@/components/embed/escape-html";
import { embedSvgChart } from "@/components/embed/svg-chart";

// The embed card (plan Task 32, SPEC-FE §1.5): the ClaimCard anatomy
// (Task 22) mirrored manually as server-rendered markup. This surface is a
// string builder, not a React component — Next's app routes are React
// Server Components, where react-dom/server is unsupported by design, and
// the embed must never carry client React or hydration markup anyway
// (zero-script contract, SPEC-FE §9). It imports nothing from the app's
// component tree or `components/ui`: every class it ships is styled by the
// generated, embed-scoped `public/embed/tokens.css` and the per-edition
// brand stylesheet `/embed/t/{claimId}` (the app's Tailwind CSS never loads
// here). Zero script, zero `style=`, zero animation: the document renders
// fully formed (§11.4).
//
// Computed values render through the shared formatters and only from the
// claim/bundle pair the route validated (PRD §11); the anatomy order is the
// ClaimCard's, fixed: sentence → sign+numbers → chart → context row →
// verification row → counterargument → attribution. The `classNames` escape
// hatch mirrors `<ClaimCard>`'s §1.5 prop, merged last via cn().

/** The synthetic-data extension slot (Task 36): the one permitted extra
 * key on a stored bundle, read raw before contract validation. */
export type EmbedBundleMeta = { synthetic?: boolean; label?: string };

export type EmbedCardInput = {
  claim: ClaimPayload;
  bundle: EvidenceBundleV1;
  /** The bundle's `_meta` slot; `synthetic: true` renders the watermark. */
  meta?: EmbedBundleMeta;
  /** Rendered verbatim as the stale banner when the newest evaluation for
   * this RWA is stale or found no claim (SPEC-FE §3). */
  staleBanner?: string;
  classNames?: ClaimCardClassNames;
};

function stat(label: string, value: string): string {
  return (
    `<div class="cf-embed__stat"><dt class="cf-embed__label">${escapeHtml(label)}</dt>` +
    `<dd class="cf-embed__value">${value}</dd></div>`
  );
}

function cell(label: string, value: string): string {
  return (
    `<div class="cf-embed__cell"><dt class="cf-embed__label">${escapeHtml(label)}</dt>` +
    `<dd class="cf-embed__context-value">${value}</dd></div>`
  );
}

/** The embed card markup: one `.cf-embed` article, self-contained. */
export function embedCardMarkup(input: EmbedCardInput): string {
  const { claim, bundle, meta, staleBanner, classNames } = input;
  const shortCohortHash = claim.cohortHash.slice(0, 8);

  // (1) claim sentence — first content element, h1-priority
  let html =
    `<article class="${escapeHtml(cn("cf-embed", classNames?.card))}" data-testid="embed-card">` +
    `<h1 class="${escapeHtml(cn("cf-embed__sentence", classNames?.claimSentence))}" data-testid="embed-claim-sentence">` +
    `${escapeHtml(claim.claimSentence)}</h1>`;

  if (staleBanner !== undefined) {
    html +=
      `<p class="cf-embed__banner" data-testid="embed-stale-banner" role="status">` +
      `${escapeHtml(staleBanner)}</p>`;
  }

  // (2) sign + numbers — the sign is enum text with an arrow, never color-only
  const sign = claim.sign === "positive" ? "↑ positive" : "↓ negative";
  html +=
    `<dl class="cf-embed__stats">` +
    `<div class="cf-embed__stat"><dt class="cf-embed__label">Sign</dt>` +
    `<dd class="cf-embed__value">${escapeHtml(sign)}</dd></div>` +
    stat("Path divergence", escapeHtml(formatPct(claim.currentDivergence))) +
    stat("Excess divergence", escapeHtml(formatPct(claim.excessDivergence))) +
    stat(
      "Robust score, not a probability",
      escapeHtml(formatRobustScore(claim.robustScore)),
    ) +
    stat("Cohort peers", escapeHtml(String(claim.peerCount))) +
    stat("Persistence snapshots", escapeHtml(String(claim.persistenceCount))) +
    `</dl>`;

  // (2b) the pinned divergence path, server-rendered SVG
  html += embedSvgChart(bundle) ?? "";

  // (3) context row
  html +=
    `<dl class="cf-embed__context" aria-label="Claim context">` +
    cell("As of", `<time dateTime="${escapeHtml(claim.asOf)}">${escapeHtml(claim.asOf)}</time>`) +
    cell(
      "Completed",
      `<time dateTime="${escapeHtml(claim.completedAt)}">${escapeHtml(claim.completedAt)}</time>`,
    ) +
    cell("Base hour", formatBaseHour(claim.baseHour)) +
    cell("Formula", escapeHtml(claim.formulaVersion)) +
    cell(
      "Cohort hash",
      `<code class="cf-embed__code" title="${escapeHtml(claim.cohortHash)}">${escapeHtml(shortCohortHash)}</code>`,
    ) +
    cell(
      "Evidence",
      `<span class="cf-embed__grade">Evidence grade ${escapeHtml(claim.evidenceGrade)}</span>`,
    ) +
    `</dl>`;

  // (4) verification row — mirrored from VerificationRow (Task 22)
  html +=
    `<section class="${escapeHtml(cn("cf-embed__verification", classNames?.verificationRow))}" aria-label="Independent verification">`;
  const verification = claim.verification;
  if (verification === undefined) {
    html +=
      `<p class="cf-embed__muted">Independent verification unavailable: the pinned evidence bundle ` +
      `for this claim carries no recorded quote or mint check.</p>`;
  } else {
    const decimals = verification.decimalsAgree
      ? `<span class="cf-embed__pill">agree</span>`
      : `<span class="cf-embed__pill cf-embed__pill--warn">disagree</span>`;
    html +=
      `<dl class="cf-embed__verify-grid">` +
      cell(
        "Quote difference",
        `${escapeHtml(formatPct(verification.quoteDifference))} vs tolerance ${escapeHtml(formatPct(verification.quoteTolerance))}`,
      ) +
      cell("RPC slots", escapeHtml(verification.rpcSlots.join(" · "))) +
      cell("Decimals", decimals) +
      cell(
        "Venue freshness",
        escapeHtml(formatAge(verification.venueDataAsOf, claim.completedAt)),
      ) +
      `</dl>`;
  }
  html += `</section>`;

  // (5) counterargument block — always present, mirrored
  html +=
    `<section class="${escapeHtml(cn("cf-embed__counter", classNames?.counterargument))}" aria-label="Counterarguments">` +
    `<h2 class="cf-embed__heading">Counterargument</h2>`;
  if (claim.counterarguments.length > 0) {
    html += `<ul class="cf-embed__list">`;
    for (const entry of claim.counterarguments) {
      html += `<li>${escapeHtml(entry)}</li>`;
    }
    html += `</ul>`;
  } else {
    html +=
      `<p class="cf-embed__muted">Evaluation recorded no excluded venue or onchain ` +
      `counterargument for this cohort.</p>`;
  }
  html += `</section>`;

  // (6) evidence link + attribution + watermark
  html +=
    `<footer class="${escapeHtml(cn("cf-embed__footer", classNames?.attribution))}" data-testid="embed-attribution">` +
    `<a class="cf-embed__evidence-link" href="/evidence/${escapeHtml(claim.claimId)}">Evidence bundle</a>` +
    `<a class="cf-embed__attribution" href="https://www.coingecko.com/en/api/" target="_blank" rel="noopener noreferrer">` +
    `<img class="cf-embed__brand" src="/brand/coingecko-mark.svg" alt="CoinGecko" width="16" height="16">` +
    `<span>Data powered by CoinGecko</span></a>`;
  if (meta?.synthetic === true) {
    const label = meta.label ?? "Synthetic demonstration data";
    html += `<p class="cf-embed__watermark" data-testid="embed-watermark">${escapeHtml(label)}</p>`;
  }
  html += `</footer></article>`;

  return html;
}
