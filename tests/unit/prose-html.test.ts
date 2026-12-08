// @vitest-environment node
import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { EditionBody } from "@/components/edition/edition-body";
import type { EditionPayload } from "@/lib/api/contracts";
import { renderEditionHtml } from "@/lib/prose/html";

// Edition prose sanitizer (SPEC-BE §14): the render path must work in the
// Node production runtime — no DOM, no jsdom window — and the boundary
// keeps the same posture as before: scripts, event handlers, styles, and
// non-http(s)/mailto links never survive. The node environment proves the
// runtime-safety (the earlier dompurify-over-jsdom pairing 500'd here).

const NO_CLAIM_EDITION: EditionPayload = {
  weekStart: "2026-12-07",
  weekEnd: "2026-12-14",
  kind: "no-claim",
  draft: {
    cycleId: "cycle_2026-12-08T21:35:26.658Z",
    kind: "no-claim",
    rejections: [
      { rwaId: "gold", reason: "SOLANA_TARGET_REQUIRED" },
      { rwaId: "nvidia", reason: "SOLANA_TARGET_REQUIRED" },
      { rwaId: "direxion-daily-semi-bull-3x-etf", reason: "SOLANA_TARGET_REQUIRED" },
    ],
  },
  bodyMarkdown: "",
  reviewedBy: null,
  reviewedAt: null,
  publishedAt: null,
  canonicalUrl: null,
};

describe("renderEditionHtml (node runtime)", () => {
  it("renders the pinned markdown surface", () => {
    const html = renderEditionHtml(
      "# Edition 2026-12-07\n\nA **divergence** of 0.42% above the median.\n\n- first\n- second\n\nSee [methodology](/methodology) and `robust score`.",
    );
    expect(html).toContain("<h1>");
    expect(html).toContain("<strong>divergence</strong>");
    expect(html).toContain("<ul>");
    expect(html).toContain("<code>robust score</code>");
  });

  it("strips scripts, event handlers, styles, and javascript: links", () => {
    const html = renderEditionHtml(
      'Hello <script>alert(1)</script> world <img src=x onerror=alert(1)> <a href="javascript:alert(1)">x</a> <style>body{}</style> <div onclick="x()">t</div>',
    );
    expect(html).not.toContain("<script");
    expect(html).not.toContain("alert(1)");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("onerror");
    expect(html).not.toContain("onclick");
    expect(html).not.toContain("<style");
    expect(html).not.toContain("javascript:");
    expect(html).toContain("Hello");
  });

  it("keeps http(s) links and drops other schemes", () => {
    const html = renderEditionHtml(
      '[ok](https://www.coingecko.com) [bad](ftp://example.com)',
    );
    expect(html).toContain('href="https://www.coingecko.com"');
    expect(html).not.toContain("ftp:");
  });

  it("renders the /editions body server-side through the sanitizer (no DOM)", () => {
    // The production render path: EditionBody → renderEditionHtml over the
    // prose module's tool-generated note (empty stored body). This is the
    // exact component the /editions/[week] route serves.
    const html = renderToString(EditionBody({ edition: NO_CLAIM_EDITION }));
    expect(html).toContain('data-testid="edition-prose"');
    expect(html).not.toContain("Edition unavailable");
    expect(html).not.toContain("<script");
    // The pinned methodology link survives sanitization with its href.
    expect(html).toContain('href="/methodology"');
  });
});
