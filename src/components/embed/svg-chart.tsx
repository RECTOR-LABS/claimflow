import type { EvidenceBundleV1 } from "@/lib/evidence/bundle";
import { median } from "@/lib/formula/median";

import { escapeHtml } from "@/components/embed/escape-html";

// The embed's divergence chart (plan Task 32, SPEC-FE §9): the target's
// divergence path as a server-rendered SVG polyline string. Recharts never
// enters the embed — the pinned bundle's buckets are recomputed into the
// series here, once per request, with no client JS. A missing or
// non-positive price anywhere fails the whole series closed: no missing
// value ever becomes zero, and an incomplete path renders nothing rather
// than a fabricated line.

export type EmbedDivergencePoint = { bucketMs: number; divergence: number };

const VIEW_WIDTH = 320;
const VIEW_HEIGHT = 96;
const PAD = 4;

/**
 * The per-bucket divergence series recomputed from the pinned bundle:
 * D_i(b) = R_target(b) − median_j≠i R_j(b), the §13.1 formula over the
 * bundle's own buckets with the bundle's own base bucket (index 0).
 */
export function bundleDivergenceSeries(
  bundle: EvidenceBundleV1,
): EmbedDivergencePoint[] {
  const { bucketMs, prices } = bundle.buckets;
  const target = bundle.cohort.targetIssuerId;
  const targetPrices = prices[target];
  if (targetPrices === undefined || bucketMs.length === 0) return [];

  const targetBase = targetPrices[0];
  if (targetBase === undefined || !(targetBase > 0)) return [];

  const peers = Object.entries(prices).filter(([id]) => id !== target);
  if (peers.length === 0) return [];

  const points: EmbedDivergencePoint[] = [];
  for (let i = 0; i < bucketMs.length; i++) {
    const tp = targetPrices[i];
    if (tp === undefined || !(tp > 0)) return [];
    const peerReturns: number[] = [];
    for (const [, series] of peers) {
      const base = series[0];
      const p = series[i];
      if (base === undefined || !(base > 0)) return [];
      if (p === undefined || !(p > 0)) return [];
      peerReturns.push(p / base - 1);
    }
    points.push({
      bucketMs: bucketMs[i] ?? 0,
      divergence: tp / targetBase - 1 - median(peerReturns),
    });
  }
  return points;
}

/**
 * The figure (chart + caption) for the bundle, or null when it cannot be
 * drawn honestly — an omitted chart, never a fabricated series.
 */
export function embedSvgChart(bundle: EvidenceBundleV1): string | null {
  const points = bundleDivergenceSeries(bundle);
  if (points.length < 2) return null;

  const divergences = points.map((p) => p.divergence);
  const min = Math.min(0, ...divergences);
  const max = Math.max(0, ...divergences);
  const range = max - min || 1;
  const x = (i: number) =>
    PAD + (i / (points.length - 1)) * (VIEW_WIDTH - 2 * PAD);
  const y = (d: number) =>
    PAD + (1 - (d - min) / range) * (VIEW_HEIGHT - 2 * PAD);
  const line = points
    .map((p, i) => `${x(i).toFixed(2)},${y(p.divergence).toFixed(2)}`)
    .join(" ");
  const zeroY = y(0).toFixed(2);
  const label = escapeHtml(
    `Divergence path for ${bundle.cohort.targetIssuerId} across ${points.length} hourly buckets, against the cohort median`,
  );

  return (
    `<figure class="cf-embed__figure" data-testid="embed-chart">` +
    `<svg class="cf-embed__chart" viewBox="0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}" role="img" aria-label="${label}">` +
    `<line class="cf-embed__chart-baseline" x1="${PAD}" x2="${VIEW_WIDTH - PAD}" y1="${zeroY}" y2="${zeroY}"/>` +
    `<polyline class="cf-embed__chart-line" points="${line}"/>` +
    `</svg>` +
    `<figcaption class="cf-embed__caption">Divergence path, hourly buckets — target against the cohort median.</figcaption>` +
    `</figure>`
  );
}
