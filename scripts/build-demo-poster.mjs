#!/usr/bin/env node
// Demo poster builder (plan Task 12): renders the designed stand-in first
// frame for the landing demo <video> and screenshots it to
// public/demo/claimflow-demo-poster.png (committed build artifact).
//
// Composition is the locked dark-field register (design.md, RECTOR-ratified
// 2026-12-09): near-black field oklch(0.165 0.014 275), one glass panel,
// the wordmark and the PRD §3.2 one-line differentiation sentence in large
// display-weight Space Grotesk, accent arriving as glow (the tokens.css
// .dark values, inlined — this is a build artifact, not shipped UI).
// When RECTOR's re-recorded demo lands, the file may be replaced by a true
// first frame; the <video> poster attribute stays.
//
// Usage: node scripts/build-demo-poster.mjs

import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";

const OUT = resolve("public/demo/claimflow-demo-poster.png");
mkdirSync(resolve("public/demo"), { recursive: true });

// tokens.css .dark register (design.md §2/§6)
const T = {
  background: "oklch(0.165 0.014 275)",
  foreground: "oklch(0.93 0.008 275)",
  foregroundSubtle: "oklch(0.73 0.010 275)",
  foregroundEmphasis: "oklch(0.98 0.006 275)",
  primary: "oklch(0.72 0.13 235)",
  primarySubtle: "oklch(0.30 0.05 235)",
  glassBg: "oklch(0.24 0.014 275 / 0.55)",
  glassBorder: "oklch(0.85 0.010 275 / 0.10)",
  glassHighlight: "oklch(0.95 0.008 275 / 0.16)",
  glowAccent:
    "0 0 0 1px oklch(0.72 0.13 235 / 0.30), 0 0 24px oklch(0.72 0.13 235 / 0.22)",
  glowAccentSoft: "0 0 48px oklch(0.72 0.13 235 / 0.12)",
};

// PRD.md §3.2 one-line differentiation, verbatim.
const DIFFERENTIATION =
  "ClaimFlow compiles cross-issuer RWA return-path dislocations into reproducible claims; it is not a tokenization/venue/holder matrix and not a peg monitor.";

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.setContent(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  rel="stylesheet"
  href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&display=swap"
/>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: 1280px; height: 720px; }
  body {
    background: ${T.background};
    color: ${T.foreground};
    font-family: "Space Grotesk", "Inter", system-ui, sans-serif;
    display: flex;
    align-items: center;
    justify-content: center;
    /* accent-wash register: glow arrives from the field, never a fill */
    background-image: radial-gradient(
      ellipse 80% 60% at 50% 0%,
      ${T.primarySubtle},
      transparent
    );
  }
  .card {
    width: 1080px;
    padding: 72px 88px;
    background: ${T.glassBg};
    border: 1px solid ${T.glassBorder};
    border-radius: 16px;
    box-shadow: inset 0 1px 0 ${T.glassHighlight}, ${T.glowAccent}, ${T.glowAccentSoft};
  }
  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 15px;
    font-weight: 500;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: ${T.foregroundSubtle};
  }
  .eyebrow .dot {
    width: 8px;
    height: 8px;
    border-radius: 9999px;
    background: ${T.primary};
    box-shadow: 0 0 12px ${T.primary};
  }
  .wordmark {
    margin-top: 20px;
    font-size: 72px;
    line-height: 1;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: ${T.foregroundEmphasis};
  }
  .wordmark .flow { color: ${T.primary}; }
  .sentence {
    margin-top: 28px;
    font-size: 34px;
    line-height: 1.3;
    font-weight: 500;
    letter-spacing: -0.01em;
    color: ${T.foregroundEmphasis};
    text-wrap: balance;
  }
  .sentence .contrast { color: ${T.foregroundSubtle}; }
</style>
</head>
<body>
  <div class="card">
    <span class="eyebrow"><span class="dot"></span>Demo recording · 2:51</span>
    <h1 class="wordmark">Claim<span class="flow">Flow</span></h1>
    <p class="sentence">
      ClaimFlow compiles cross-issuer RWA return-path dislocations into
      reproducible claims; <span class="contrast">it is not a
      tokenization/venue/holder matrix and not a peg monitor.</span>
    </p>
  </div>
</body>
</html>`);

  // Display face is part of the locked register; wait for the webfont (and
  // fall back to the system stack offline) before the frame is captured.
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: OUT });
  console.log(`captured ${OUT}`);
} finally {
  await browser.close();
}
