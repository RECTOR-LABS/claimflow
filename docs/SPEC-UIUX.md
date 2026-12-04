# ClaimFlow — UI/UX Specification (SPEC-UIUX)

**Version:** 1.0 (docs baseline) · **Scope:** information architecture, flows, screens, failure gallery, copy principles, attribution placement, accessibility, demo alignment
**Companions:** [`PRD.md`](PRD.md) · [`SPEC-BE.md`](SPEC-BE.md) · [`SPEC-FE.md`](SPEC-FE.md) · [`DESIGN-ADR.md`](DESIGN-ADR.md)

---

## 1. Design principles

1. **The claim is the unit of publication.** Every screen serves the one canonical `ClaimEdition`; the embed is distribution of that edition, not a second product. The watchlist (K = 3, `SPEC-BE.md` §3.5) is the *state of the evidence* across candidates — it is never a second publication surface; only the §9.5-selected edition publishes.
2. **Honest failure is the differentiator.** Judges reward visible rigor: a designed state per failure mode, no success theater, never cutting from a failed quote to polished success.
3. **Numbers are computed, prose is approved.** Computed values render immutable; the editor approves prose; the tool generates the edition.
4. **Citable at a glance.** The claim card is the marketing asset: it must look at home embedded in a newsletter — claim sentence first, numbers labeled, counterargument present, evidence one click away.
5. **Attribution near data, always.** CoinGecko/GeckoTerminal marks appear where the data they credit appears (`SPEC-FE.md` §7).

## 2. Information architecture

```
Public                          Editor (auth + CSRF)
├─ /  watchlist                 ├─ /editor/login
│   ├─ per-RWA evidence rows    ├─ /editor/watchlist    (ratify K = 3 dossier)
│   ├─ status + blockedReason   ├─ /editor/cohort        (ratify dossier per member)
│   └─ budget widget            ├─ /editor/issuers       (terms review)
├─ /rwa/{id}  workspace         ├─ /editor/claims/{id}   (approve/reject + rubric)
│   ├─ methodology summary      └─ /editor/editions/{w}  (prose-only approval)
│   ├─ RWA selector
│   ├─ cohort review
│   ├─ evaluation status
│   └─ API budget widget
├─ /claims/{id}  claim card
├─ /evidence/{id}  inspector (+ .json)
├─ /editions/{week}  weekly edition
├─ /embed/{id}  script-free embed
└─ /methodology  static reference
```

All public routes are views of the same one-target evaluation/publication; the watchlist is the aggregated front door over the K = 3 members (one "state of the evidence" row each), linking into the per-RWA workspaces. Navigation is flat: watchlist ↔ workspace ↔ claim card ↔ evidence ↔ edition, plus a persistent methodology link. The embed links out; it contains no site chrome.

## 3. Canonical user flow — the writer's five minutes (UX script)

This section (§3) is the canonical walkthrough script; the demo storyboard (§7) follows it:

1. **Open watchlist** — the `/` front door: the K = 3 members' "state of the evidence" rows (status, blocked reasons, candidate `|z|`), methodology link, current API budget across the watchlist.
2. **Select canonical RWA** — from a watchlist row into the per-RWA workspace; `/rwas/list` powers the selector; selection reveals canonical ID, asset type, token count, issuer count, networks.
3. **Build candidate cohort** — one token per issuer by highest fresh 24h USD volume; ≥ 4 issuers required; target must be Solana-deployed.
4. **Review eligibility** — issuer names, networks, current/pending multiplier status, unit-consistency status, exclusions **with reasons**.
5. **Fetch current snapshot** — markets, tickers, per-issuer history; freshness visible per coin.
6. **Freeze evaluation window** — cohort hash, base hour, formula version, source-call manifest written **before** calculation.
7. **Compute** — peer paths, leave-one-out median, divergence, median/MAD baseline, robust score, persistence.
8. **Independent verification** — $100 quote-only Jupiter order + RPC mint/supply/slot evidence, target only.
9. **Publication gates** — three agreeing snapshots, fresh venues, verified units, no pending corporate action.
10. **Review claim** — exact sentence, peer-path chart, source calls, quote difference, counterarguments, rejection reason if failed.
11. **Publish** — pinned (immutable) or latest-verified (versioned, own `asOf`).
12. **Weekly edition** — Monday 09:00 UTC draft: the §9.5-selected canonical claim, or the no-claim outcome covering all watchlist members, methodology, editor checklist; editor approves without touching numbers.
13. **Embed & reproduce** — reader opens embed → evidence link → recompute from the pinned projection.

**Time budget:** a new writer reaches a publishable-or-honestly-negative edition in ≤ 5 minutes of interaction; the evidence bundle reproduces headlessly.

## 4. Screen inventory (designed states per screen)

| Screen | Must show | Failure/empty design |
|---|---|---|
| Watchlist (`/`) | Per-RWA "state of the evidence" rows — the K = 3 members, one row each: RWA, status (`monitoring` / `no-claim` / `claim-detected` / `blocked`), `blockedReason` with the exact datum, last cycle time, candidate `|z|` when detected, cycle budget (≤ 75 calls/cycle) | Every row renders a designed state (`SPEC-FE.md` §5); a blocked row names its §9.2 reason; no blank or generic row; all-members-blocked (e.g. `COINGECKO_REQUIRED`) renders the hard stop on every row |
| Workspace | Methodology summary, formula version, budget (calls by endpoint, remaining, 14-day projection across the whole watchlist), RWA selector, cohort table, evaluation status | Pre-ratification gate checklist; `COINGECKO_REQUIRED` hard-stop explainer; insufficient-cohort message with N-found/4-required and per-issuer exclusion reasons |
| Cohort review | Issuers, tokens, networks, Solana deployment marker, volume/spread vs floors, multiplier status, unit status | Excluded issuers named with reason codes; floors displayed inline |
| Evaluation detail | Peer-path table, divergence chart, baseline (m, MAD), robust score, persistence snapshots, source-call manifest | Per-status state (§5); stale coins aged visibly; no mixed-cohort series ever rendered |
| Claim card | Anatomy per `SPEC-FE.md` §4 | Any non-`VERIFIED` status renders its gallery state instead of a card |
| Evidence inspector | Bundle tree, hashes, per-field provenance, download, recomputation guide | Missing/`STALE_CACHE` bundle states; revision links with changed buckets |
| Weekly edition | Claim or no-claim outcome + rejection reason, methodology, attribution, editor checklist | Honest no-claim layout (§6) |
| Embed | Card anatomy, script-free, dark/light | Stale banner with visible age when newest evaluation is stale/missing |
| Methodology | Formula, units, cohort rules, gates, thresholds, prohibited terms | Static; versioned with `formulaVersion` |

Charts are deliberately minimal (descope #4): **one** divergence chart — server-rendered SVG in the embed, workspace-only client chart — plus the peer-path table. No rich dashboards.

## 5. Failure gallery (one designed state per `SPEC-BE.md` §9.2 row)

The product's differentiator made visible. Each state: **name** (status enum text), **explanation** (what failed, with the exact datum), **consequence** (publication blocked / paused / superseded), **next action**. Copy is plain, specific, and threshold-honest. The gallery applies per-RWA: a watchlist row blocked at any step renders its gallery state inline on the `/` front door, and the other members' rows are unaffected (failure isolation).

| Trigger | State copy pattern |
|---|---|
| < 4 eligible issuers | "Insufficient peer cohort: N issuers found; four required." + exclusion reasons + selector to try another RWA |
| No Solana deployment | `SOLANA_TARGET_REQUIRED` — "This issuer cannot support independent onchain verification." |
| < 100 complete buckets | "Insufficient common history: only N complete buckets. Missing buckets are never interpolated." |
| Stale coin (> 15 min) | STALE — age shown, persistence paused, "re-entry requires a new cohort freeze" |
| Stale/anomalous ticker | Venue excluded from quality score and **named**; if none qualified remains, issuer cannot support publication |
| Volume/spread floors | `LOW_LIQUIDITY` / `WIDE_SPREAD` with the actual value vs the visible threshold |
| Invalid datum | "Invalid market datum: {coin}.{field}" — no substitution, no forward-fill |
| Pending activation ≤ 24 h | `CORPORATE_ACTION_PENDING` — publication suppressed; > 24 h renders a warning with timestamp |
| Unit unverified | "Cannot prove that CoinGecko and Jupiter use the same UI unit." |
| Quote failure | `NO_ROUTE` / `CROSS_CHECK_FAILED` with actual difference vs tolerance; "no fallback to an older quote" |
| Quote value below minimum | `INSUFFICIENT_QUOTE_AMOUNT` — "The $100 check cannot be represented on this venue"; no publication, the check size is never rounded up |
| Cached series too old | `STALE_CACHE` — bundle inspectable with a visible age, but "a new live claim cannot be created from cached data" |
| Multiplier/unit change inside the window | `STRUCTURAL_BREAK` — issuer removed; "recompute only as a new cohort version; the path is never silently rebased" |
| No CoinGecko access | `COINGECKO_REQUIRED` — dependency-removal test outcome: "without the CoinGecko key there is no publishable output" (VERIFIED renders N/A here; it is the success state) |
| RPC failure | Mint verification failed — slot + reason |
| Upstream errors | `RATE_LIMITED` (pause + reset), `UPSTREAM_UNAVAILABLE` (retry budget exhausted), config errors with sanitized request ID |
| Schema drift | `SCHEMA_DRIFT {endpoint}.{field}` — "evaluation stopped for this endpoint version" |
| Revision pending | Old/new hashes + changed buckets, both versions linked |
| Editor numeric edit | Rejected + audited, shown inline |
| No-claim week | §6 below — first-class content |
| Watchlist row blocked | Same gallery state as the blocking §9.2 status, rendered inline on the member's row with the exact datum — never "member unavailable" |
| Cycle budget reached | "Cycle budget (≤ 75 calls) reached: {RWA} skipped this cycle" — the member is skipped whole, never partially evaluated |
| Two members detected | Watchlist shows both candidates' `|z|`; the §9.5 selection (strongest `|z|`, then cohort 24h volume) names the published edition — the rule is shown, not hidden |

## 6. No-claim is first-class

The modal honest output must read as **rigor, not absence**:

- The edition opens with the evidence-bar statement: "The target did not meet the evidence bar this week," followed by the rejection reason(s) in the gallery's voice.
- On an all-K-no-claim cycle, the no-claim edition covers every watchlist member with its own rejection reason; the watchlist view shows the same per-row state — the honest negative is consistent across surfaces.
- The **"state of the evidence"** block carries the week's aggregate, deterministic facts — structural breaks, stale venues, spread percentiles across each cohort, bucket counts — so a no-claim week still delivers shareable insight (deterministic, no invented claims).
- No padding with other issuers or marginal claims; no convergence hints; attribution and methodology sections render identically to a claim week.

## 7. Demo-storyboard alignment (≤ 180 s)

UI must make each storyboard beat **one screen deep** — no navigation hunting on camera:

| Beat | Screen | UI requirement |
|---|---|---|
| 0:00–0:20 problem/user | Watchlist + differentiation line | One-sentence differentiation visible above the fold; the K = 3 "state of the evidence" rows show breadth in one viewport (68-submission field ⇒ stated in first screen) |
| 0:20–0:45 select RWA | Watchlist row → workspace selector | Canonical ID, cohort, Solana markers, exclusions in one viewport |
| 0:45–1:10 eligibility gates | Cohort review | Unit/corporate-action statuses, base hour, bucket count visible without scrolling |
| 1:10–1:35 compute | Evaluation detail | Paths, median, divergence, robust score, three-snapshot persistence |
| 1:35–2:00 Solana proof | Verification panel | Quote route, `outUsdValue`, price impact, RPC slot, decimals/supply, actual difference — visually central (meaningful-use scoring) |
| 2:00–2:20 failure path | Gallery state | Forced stale/no-route/unit-unverified state blocking publication, **plus the Monday job generating the edition draft** |
| 2:20–2:40 publish | Edition + card | Card + weekly note, counterargument, attribution, evidence link |
| 2:40–2:55 reproduce | Evidence inspector | Recompute from pinned bundle; embed refresh shows it did not silently change |
| 2:55–3:00 close | README | Public repo, call budget, differentiation sentence |

Rule: the demo includes ≥ 1 rejected/no-claim path and never cuts from failure to success without explanation.

## 8. Honest-failure copy principles

1. **Name the datum.** "Venue X: `last_fetch_at` 23 min ago (> 5 min limit)" beats "venue quality low."
2. **Show thresholds.** Every gate that blocked shows its threshold and the observed value.
3. **Consequences, not apologies.** "Publication is blocked for this cohort version; a new freeze is required" — no "sorry for the inconvenience."
4. **Never bury drift.** Revisions, stale caches, and supersessions are displayed with links, ages, and hashes.
5. **Prohibited-terms discipline everywhere,** including error copy: dislocation/divergence/path difference; never mispricing/arbitrage/expected reversion/buy/sell.
6. **Synthetic labeling is visual.** Fixture-driven screens carry a visible "synthetic data" watermark — it must survive into screenshots.

## 9. Attribution placement (CoinGecko brand guide)

- Official logos only (brand-kit downloads, never sample images), unmodified.
- CoinGecko mark + "Data powered by CoinGecko" (or "Price data provided by CoinGecko") linked to `https://www.coingecko.com/en/api/`, adjacent to market data on: workspace, claim card, weekly edition, embed, evidence JSON viewer.
- GeckoTerminal mark + "On-chain data powered by / provided by" adjacent to onchain datasets (pools/holders/trades panels).
- Never removed or obscured; not repeated excessively within one section; present in video frames where practical.

## 10. Accessibility (WCAG 2.1 AA)

Same bar as `SPEC-FE.md` §8, from the design side: keyboard-complete flows; status never color-only (enum text + icon + color); AA contrast in both embed themes; 360px card without horizontal scroll; the claim sentence as first content element (screen-reader priority); tables with captions; focus visible on all interactive elements; no essential content behind animation or client JS.

## 11. Design language (adopted system)

Adopted design language, extracted and re-expressed from three reference products (see `DESIGN-ADR.md` ADR-013 for the stack decision and license discipline):

- **cal.com/cal.com** (MIT): semantic surface/text/border tiers, `@theme inline` token architecture shared with embeds, `EmptyScreen` + content-wrapping Skeleton trio, brand-color → CSS-var runtime injection with WCAG-auto brand text, `CustomClassNames` embedder escape hatch, `font-cal text-2xl` + `text-sm text-subtle` section-header unit, crisp 4px-base radii scale.
- **dub** (AGPL — patterns/values only, **no source copied**): 3-tier `bg/border/content` naming scheme, status scales, class dark mode with zero per-component `dark:` overrides, `cubic-bezier(0.16,1,0.3,1)` motion vocabulary with 2px micro-offsets, `fade-in-blur` page entrances, Button kbd-chip `shortcut` affordance, modal→drawer duality, URL-serialized filter system, keyboard-shortcut registry, `hover:ring-4 ring-border-subtle` soft hover ring.
- **Tremor Raw (Apache-2.0, copy-in allowed with retained headers) + shadcn/ui (MIT)**: KPI card anatomy (metric + delta Badge + baseline), Tracker strip, BarList, CategoryBar, `ChartContainer`/`ChartConfig` per-chart series vars, `tabular-nums` on every number, right-aligned formatted values, delta badges keyed to direction.

### 11.1 Semantic token vocabulary

Tiers are declared once in `tokens.css` (`:root` + `.dark`, OKLCH) and exposed via `@theme inline` (`SPEC-FE.md` §1.2). Utility names map 1:1 to tokens; **no raw color utilities anywhere**.

| Family | Tokens | Notes |
|---|---|---|
| Background | `background` / `muted` / `subtle` / `emphasis` / `inverted` | `emphasis` for skeletons + icon chips; `inverted` flips with theme |
| Content | `foreground` / `subtle` / `muted` / `emphasis` | headings `foreground-emphasis`; body `foreground`; descriptions `subtle`; placeholders/disabled `muted` |
| Border | `subtle` / `default` / `emphasis` | dividers `subtle`; inputs/cards `default`; hover/focus `emphasis` |
| Brand quad | `primary` / `primary-emphasis` / `primary-subtle` / `primary-text` | `primary-text` auto-picked black/white by WCAG ≥ 4.5:1 |
| Status pairs | `info` / `success` / `warning` / `destructive` — each `*-subtle` (washes, badges bg) + `*-emphasis` (badge text, CTAs) | status enum maps: `monitoring`=info, `claim-detected`=success, `blocked`/`no-claim`=warning/destructive per §9.2 reason severity; status is **never color-only** (enum text + icon) |
| Visualization | `chart-1` … `chart-7` (+ `muted` for empty frames) | divergence target vs peer-median series; per-chart scoped via `ChartStyle` |

Claim card register: **monochrome-first** — `background`/`foreground`/`border` + brand quad only; status pairs appear solely on the verification row and evidence grade. It must stay legible screenshotted into a newsletter.

### 11.2 Typography

- **Display face** (one open-licensed face, e.g. Satoshi — Cal Sans excluded as Cal.com brand font) on `--font-display`: every page heading, edition title, claim-sentence headline; used at `text-2xl` with `text-foreground-emphasis`.
- **UI face: Inter** on `--font-sans`: all body, controls, tables. Body `text-sm`; step/field descriptions `text-sm text-subtle`.
- **Numeric: `tabular-nums` mandatory** on every computed value, table cell, delta, chart axis; `font-mono tabular-nums` for the formula block and hashes. Content hierarchy leans on the 4-step content scale, not font-size inflation.
- Dense labels/kbd chips: `text-2xs` (0.625rem). Anti-aliased body; `::selection` tinted with `primary-subtle`.

### 11.3 Radii, borders, shadows

- Radii: base 4px; buttons/inputs 10px (`rounded-lg`/`rounded-[10px]`); cards and modals `rounded-2xl`; chips/badges `rounded-md`. Crisp, low-radius look (cal.com register) — the citation, not an app-store card.
- Borders 1px everywhere; `border-subtle` is the default UI hairline, `border-default` on inputs, `border-emphasis` on hover/focus.
- Shadows named, not random: `shadow-outline-gray-{rested,hover,active,focused}` rest→press→focus elevation scale on buttons/inputs; `shadow-dropdown` for menus/popovers; hover affordance is dub's **soft ring** (`hover:ring-4 hover:ring-border-subtle`), not a growing shadow.

### 11.4 Motion vocabulary

Named, reused animations — nothing ad hoc:

| Name | Spec | Where |
|---|---|---|
| `fade-in-up` | 600ms `cubic-bezier(.21,1.02,.73,1)`, translateY(2px→0) + opacity | page/section entrances; **the claim card reveal** (§11.6) |
| `fade-in-blur` | 500ms blur(4px→0) + opacity | edition/watchlist page entrances (marketing register only) |
| `scale-in` | 200ms scale(.96→1) + opacity | dialogs, popovers |
| `slide-*-fade` | 200ms, 2px offset | sheets, tooltips, drawers |
| `accordion-down/up` | 300ms on Radix `--radix-accordion-content-height` | evidence bundle tree |

Rules: one easing family (`cubic-bezier(0.16,1,0.3,1)` unless named otherwise); transform + opacity only — never `transition: all`, never animating width/height/top/left; **every animation declares a `prefers-reduced-motion` fallback** rendering the final state instantly. The embed contains no animation at all (script-free, static CSS).

### 11.5 State matrix (8 control states)

Every interactive control (Button, Input, Select, Tabs, Tracker block, filter chip) is designed across: **rested / hover / active / focused / disabled / loading / success / error** — via the named shadow scale, `border-emphasis` focus, `ring-border-subtle` hover, sonner-linked loading (spinner in-button for form submits), and status-pair washes for success/error. Loading/empty/error are designed **first-class moments**, not leftovers:

- **Loading:** Skeleton components wrap real content shape (never generic spinner rows); chart frames reserve `aspect-video bg-muted/50` before data (zero layout shift).
- **Empty:** one EmptyScreen pattern (dashed `border-subtle` card, emphasis-circle icon, display-face headline, one CTA) on every list surface.
- **Error:** the failure gallery (`§5`) — each is a designed moment. The **no-claim edition is the flagship**: "a state of the evidence" — evidence-bar statement, per-member rejection reasons, the week's aggregate facts (structural breaks, spread percentiles, bucket counts) laid out with the same typographic care as a claim edition. A week without a claim reads as rigor, not absence.
- **Error boundaries** per card/row (failure isolation): a blocked member's gallery state renders inline on its watchlist row; sibling rows are unaffected.

### 11.6 Signature moment — the claim card reveal

A published claim assembles itself as **one inspectable artifact**: on `/claims/{id}`, the card enters with `fade-in-up`, then the formula block, verification Tracker strip, `asOf`/`cohortHash` context row, and counterargument resolve in sequence (staggered 80ms; reduced-motion: all present immediately). The composition communicates the product thesis — formula → evidence → counterargument, nothing hidden — and the same card is copyable as a script-free embed. The reveal never delays content: the claim sentence is the first content element and visible without animation under `prefers-reduced-motion`. The **embed renders fully formed with no animation** (§11.4): no opacity-zero start, so newsletter screenshots and the no-JS contract can never show a blank or half-assembled card.

### 11.7 Cross-track register differentiation

Judging penalizes recipe reskins, so the four slate entries must be visibly divergent. ClaimFlow's register is the **light-default editorial research journal**: monochrome-first chrome, serif display face (e.g. Source Serif 4 or Newsreader) over Inter UI, crisp radii (base 4px / 10px buttons / 2xl cards), warm paper-tinted neutrals. Deliberate contrast with the other three entries: StockSense (light-default consumer, emerald/teal brand, friendly radii), TraceWhy (dark-default evidence document, black/white inversion + mono accents), LPVerdict (dark-default pure-black terminal). The token **SCHEMA** is shared across the slate; the token **VALUES** (brand hue, radius scale, type pairing, default theme) are per-repo and deliberately divergent — no two repos ship identical theme files.

### 11.8 Constraints carried forward

- The claim card is monochrome-first with one accent for status (§11.1); no marketing chrome on public claim surfaces — the card reads like a citation, not an ad.
- Embed themes: light/dark only via the shared token file; no other theming surface (issuer brand theming enters only through the §1.5 CSS-var injection contract).
- Charts deliberately minimal (descope #4 unchanged): one divergence chart + peer-path table; Tremor Tracker/BarList appear only as micro-viz (stage progression, rejection breakdowns), never as dashboard furniture.

## 12. Brand assets (normative)

Production domain: **https://claimflow.rectorspace.com** (Vercel Pro custom domain on LABS-1 — `docs/DESIGN-ADR.md` ADR-014). All brand assets reference this domain in canonical links, embeds, and og-image metadata.

**Direction.** The logo extends the §11 editorial register — the light-default research journal, monochrome-first. It must read like the product: a citation, not a tech-brand mark.

- **Wordmark:** "ClaimFlow" set in the display serif face (`--font-display`, §11 — the adopted face, e.g. Source Serif 4 or Newsreader), sentence-cased, tight tracking; `foreground` ink on transparent, no gradient, no drop shadow.
- **Mark:** a **layered-evidence glyph** — three stacked offset document/claim layers, the top layer carrying a single check-rule accent; crisp radii matching the base 4px scale; drawn on a geometric grid so it stays legible at 16px.
- Both elements are monochrome (single-color `currentColor`-ready SVG); the brand quad may tint the accent layer only.

**Deliverables** (implementation phase, before demo recording):

1. Primary SVG logo: standalone mark, standalone wordmark, and horizontal lockup — light and dark variants of each.
2. Monogram favicon ("CF" serif monogram in the mark's layer motif) as the fallback glyph.
3. Favicon set: SVG favicon, `favicon.ico` (16px + 32px), `apple-touch-icon.png` 180×180, maskable PWA icons 192×192 and 512×512.
4. og-image 1200×630 using the claim-card motif (§11.1): production URL, one claim sentence headline in the display serif, monochrome-first with the status accent.
5. README badge variant (lockup + edition status, shields-style width) for the repository header.

**Usage rules.** Monochrome-first everywhere; color enters only through the token file (`background`/`foreground`/`border` + brand quad) — never hardcoded hex. Legibility at 16px is a hard requirement for mark, monogram, and favicon. Light and dark variants ship together; the og-image and badges are light-default. No asset mixes in CoinGecko/GeckoTerminal marks (§9 attribution stays separate and unmodified).
