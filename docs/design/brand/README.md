# ClaimFlow brand assets

The §12 logo set: a layered-evidence mark, a serif wordmark, and a horizontal
lockup — light and dark variants of each. All assets are hand-auditable SVG,
monochrome and `currentColor`-ready, drawn to read like the product: the
light-default editorial research journal (SPEC-UIUX §11.7, §12).

**Status: pending RECTOR approval (plan Task 40).** `previews.html` renders the
full set against both token themes; `previews-16px.png` is the committed 16px
legibility capture. No derived asset (favicon, og-image, badge) ships before
that approval.

## Assets

| File | Contents |
| --- | --- |
| `public/brand/mark.svg` | Layered-evidence mark — three offset claim layers, the top layer carrying a single check-rule accent. 24×24 grid. |
| `public/brand/wordmark.svg` | "ClaimFlow" as glyph outlines converted from Source Serif 4 Regular (the display face, §11.7), sentence-cased, tight tracking baked into the spacing. |
| `public/brand/lockup-horizontal.svg` | Mark + wordmark on one 24-unit baseline. |
| `public/brand/mark-dark.svg`, `wordmark-dark.svg`, `lockup-horizontal-dark.svg` | Same geometry with the dark-theme ink (`oklch(0.93 0.007 85)` → `#EAE8E3`) baked at the SVG root, so every `currentColor` child — mark paths and wordmark group alike — resolves to it in `<img>` documents on dark ground. The hex is the exact 8-bit sRGB conversion (Ottosson constants, cross-checked against colorjs.io and culori). |

## Construction

- **Mark** (`mark.svg`): three 12×12 rounded-rect layers (2px radius) offset +4
  diagonally on a 24×24 grid; the two back layers are authored as the visible
  partial outlines only, the front layer as a 2-unit ring, so each sheet stays
  distinct at 16px. The check rule is the only accent element.
- **Wordmark**: shaped with kerning and common ligatures (browser defaults) and
  converted to paths — no `<text>`, no webfont dependency; tracking is −1.8%
  per glyph break.
- **Lockup**: mark ink band 1–23, wordmark ink height 14 units, baselines
  shared at y=19, 2.5 units of clear space between the two elements.

## Usage rules (SPEC-UIUX §12)

1. **Monochrome first.** Every ink layer is `currentColor`. In the app, render
   inline and let the token file supply the ink (`color: var(--foreground)`,
   `--primary`, …). Never hardcode hex in app surfaces; the baked ink exists
   only inside the `-dark.svg` variants for `<img>` contexts.
2. **The accent layer is the only tintable element.** The check rule carries
   `class="cf-accent"`; tint it with CSS only (`.cf-accent { color: … }`),
   using the brand quad (`--primary`, `--primary-emphasis`) — never a new hue.
3. **Light and dark ship together.** Light variants are context-inked
   (`currentColor`); dark variants are pre-inked for `<img>` use. Use the
   matching pair per surface.
4. **16px legibility is a hard floor** for the mark (and, per §12, for the
   favicon monogram derived from it in Task 41). Do not redraw the geometry;
   scale the file as-is.
5. **No third-party marks mixed in.** CoinGecko / GeckoTerminal attribution
   marks stay separate and unmodified (`public/coingecko-mark.svg`,
   `public/gecko-terminal-mark.svg`, SPEC-UIUX §9); never merge, restyle, or
   place them inside the lockup.
6. **No gradients, drop shadows, or recoloring of the ink layers.** The wordmark
   is always one flat ink; status or data color lives in product UI, not in the
   logo.
7. **Clear space:** keep at least one mark-height of clear space around the
   lockup; do not set type inside that area.

## Review evidence

- `previews.html` — all six assets at 16px / 32px / native against both token
  themes, plus the brand-quad tint demo (static, no scripts). Alongside each
  symbol render, an `img` column embeds the committed files directly via
  relative `<img>` references, so file-level defects (baked ink, geometry)
  surface at the approval gate rather than being masked by the inline symbols.
- `previews-16px.png` — Playwright capture of `previews.html` (2× scale), the
  committed legibility evidence for the Task 40 gate.

## Approval record

```json
{
  "approvedBy": "RECTOR",
  "approvedAt": "2026-12-08",
  "variant": "as-revised — layered-evidence mark (a1294db) with the dark-ink fix baking ink at the svg root on dark variants (716d5b1); no further revision requested"
}
```

Recorded from RECTOR's decision of record in the lane slate
(`rector-asks.md`, 2026-12-08). Task 41–42 derived assets (favicon set,
og-image, README badge) were unblocked by this approval.
