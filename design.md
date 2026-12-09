# ClaimFlow — Locked Design System (Phase 1)

**Status:** RECTOR-ratified 2026-12-09 — "Bubblemaps register, derived original — no cloned assets."
**Direction of record:** ClaimFlow's visual language is LOCKED to a Bubblemaps-register surface: a polished, dark, chart-forward research console replacing the light "evidence-document" serif look. The register is **derived, never cloned**: bubblemaps.io was studied for its register only (near-black field, vivid multi-hue bubble-graph accents, glassy translucent surfaces, soft accent glows, rounded modern sans). No CSS, assets, brand marks, logos, or sampled colors were taken from it — vocabulary only (same discipline as the AGPL/dub precedent in ADR-013).

This document supersedes the visual-language parts of `SPEC-UIUX.md` §11.7 (the light-default editorial journal register is retired). The token **schema** — names, tier structure, `@theme inline` exposure, embed projection — is unchanged, so every existing consumer keeps reading declared tokens.

---

## 1. Register: "dark field, vivid evidence"

The page is a dark instrument panel over which evidence reads like a live chart. The signature composition: **content floats as glass panels on a near-black field, and status/accent color arrives as glow, not as flat fills** — a blocked row, a detected claim, and the budget strip each read at a glance by the color of their light.

- Base field: near-black, cool hue-275 blue-violet cast, chroma ≤ 0.02 (never pure #000).
- Accent: a single electric cyan-blue brand hue (hue 235) carries chrome and primary actions; the **bubble ramp** (`chart-1..7`) supplies the vivid multi-hue series vocabulary for data viz.
- Surfaces: glassy translucent cards — low-alpha fill, hairline translucent border, backdrop blur — over the field.
- Glow: soft, low-alpha accent shadows halo key moments (live status, detected claims, primary focus). Glow is decoration of emphasis, never the only signal (status is enum text + icon + color).

## 2. Token vocabulary (all OKLCH, `styles/tokens.css`)

Same schema and token names as §11.1. New values; new tokens added at the end of each block.

### Base field (dark, default — `.dark` block; `:root` carries the derived light counterpart so the embed keeps a light default)

| Token | Dark (locked) | Notes |
|---|---|---|
| `--background` | `oklch(0.165 0.014 275)` | the near-black field |
| `--muted` | `oklch(0.205 0.014 275)` | wells, skeleton base |
| `--subtle` | `oklch(0.245 0.015 275)` | icon chips, accents |
| `--emphasis` | `oklch(0.295 0.016 275)` | skeleton edges, chips |
| `--inverted` | `oklch(0.955 0.008 275)` | flips with theme |
| `--foreground` | `oklch(0.93 0.008 275)` | body |
| `--foreground-subtle` | `oklch(0.73 0.010 275)` | descriptions (AA on field) |
| `--foreground-muted` | `oklch(0.60 0.010 275)` | placeholders, labels |
| `--foreground-emphasis` | `oklch(0.98 0.006 275)` | headings |
| `--border-subtle` | `oklch(0.28 0.014 275)` | hairlines |
| `--border-default` | `oklch(0.34 0.014 275)` | inputs, cards |
| `--border-emphasis` | `oklch(0.46 0.015 275)` | hover/focus |

### Brand quad — electric cyan-blue

| Token | Dark value |
|---|---|
| `--primary` | `oklch(0.72 0.13 235)` |
| `--primary-emphasis` | `oklch(0.80 0.12 235)` |
| `--primary-subtle` | `oklch(0.30 0.05 235)` |
| `--primary-text` | `oklch(0.165 0.014 275)` (dark ink on bright accent, ≥ 4.5:1) |

### Status pairs — raised chroma, glass washes

`info` cyan-blue (hue 235), `success` green (150), `warning` amber (80), `destructive` red (25). Washes (`*-subtle`) are low-L translucent-field tones for badge/glass backgrounds; emphasis tones are bright enough to carry badge text on the wash and to glow. Exact values live in `tokens.css`; contrast AA verified in both themes.

### Bubble ramp (`chart-1..7`)

Vivid, mutually distinguishable series hues on the dark field: cyan-blue (target line), violet, magenta, green, amber, orange, sky. `chart-1` remains the divergence target series; `muted` frames empty charts.

### New surface tokens (this lock)

| Token | Purpose |
|---|---|
| `--glass-bg` | translucent panel fill (low-alpha field tint) |
| `--glass-bg-raised` | slightly brighter fill for hovered/featured panels |
| `--glass-border` | translucent hairline panel border |
| `--glass-highlight` | 1px top-edge inner highlight line |
| `--glow-accent` | soft accent halo shadow (key moments) |
| `--glow-accent-soft` | wider, dimmer halo (page washes, idle) |

`--glass-*` are per-theme (the light counterpart uses white-alpha glass over the light field).

## 3. Type pairing

- **Display: Space Grotesk** (`--font-display`, next/font, variable `--font-display-face`) — geometric modern sans for headings, edition titles, the claim-sentence headline; the register's "chart-forward" voice.
- **Body/UI: Inter** (`--font-sans`, unchanged).
- **Mono for hashes/codes/formula** (`font-mono tabular-nums`), unchanged.
- `tabular-nums` stays mandatory on every computed value.

## 4. Radii, borders, shadows

- Radii scale unchanged: base 4px, controls 10px, cards/panels 16px (`rounded-2xl`), chips `rounded-md`.
- Borders 1px everywhere; glass panels use `--glass-border`, inputs/cards `--border-default`, hover/focus `--border-emphasis`.
- Shadows replace the outline-gray scale with glow tokens: `--glow-accent` on focus of primary controls and live status moments, `--glow-accent-soft` for ambient washes. The dub-style soft hover ring (`hover:ring-4 ring-border-subtle`) is retained.

## 5. Motion set (unchanged names, reduced-motion everywhere)

The named vocabulary (`fade-in-up`, `fade-in-blur`, `scale-in`, `slide-*-fade`, `accordion-settle-*`, reveal stages) carries over verbatim: one easing family `cubic-bezier(0.16,1,0.3,1)`, transform/opacity only, never `transition: all`, every animation declaring a `prefers-reduced-motion` fallback that renders the end state instantly. The embed ships no animation (contract unchanged). New in this register: glows fade via opacity only; no blur/filter animation beyond the existing named `fade-in-blur`.

## 6. 8-state control matrix

Every interactive control stays designed across rested / hover / active / focused / disabled / loading / success / error: glass panel at rest; `--glass-bg-raised` + soft ring on hover; `border-emphasis` + `--glow-accent` focus ring (plus the global `:focus-visible` outline); status washes for success/error; sonner-linked loading; disabled at `--foreground-muted` on `--muted`. Loading/empty/error remain designed first-class moments (Skeleton wraps content shape; one EmptyScreen pattern; the failure gallery in gallery voice).

## 7. What stays (non-negotiable, unchanged by this re-skin)

- Information architecture: routes, the K = 3 "state of the evidence" rows, one-screen-deep demo beats.
- Honesty copy: fail-closed rows, every-failure-named gallery voice, "synthetic data" labeling, threshold-showing copy, prohibited-terms discipline.
- Attribution placement (CoinGecko/GeckoTerminal marks adjacent to their data).
- The differentiation sentence and demo-recording section content.
- The script-free embed contract: same-origin static CSS, no scripts, no `@font-face`, tokens projected from the same file. The embed keeps a light default (`:root` counterpart) with dark via `.dark .cf-embed`.
- All API/data behavior, editor/console logic (shared tokens only).

## 8. Phase 2 (inner surfaces)

`/rwa/{id}` workspace, cohort review, evaluation detail, claim card, evidence inspector, weekly edition, editor screens — re-skinned onto the locked tokens; brand assets (icon/og-image, currently serif-era) regenerated in the new register; `SPEC-UIUX.md`/`SPEC-FE.md` §11 text updated to cite this document.
