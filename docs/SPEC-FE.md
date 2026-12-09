# ClaimFlow — Frontend Specification (SPEC-FE)

**Version:** 1.0 (docs baseline) · **Scope:** pages, state, data-fetch contracts, failure states, editor UI, accessibility, tests
**Companions:** [`PRD.md`](PRD.md) · [`SPEC-BE.md`](SPEC-BE.md) · [`SPEC-UIUX.md`](SPEC-UIUX.md) · [`DESIGN-ADR.md`](DESIGN-ADR.md)

---

## 1. Frontend architecture and UI stack

Server-rendered-first React (Next.js 15 App Router, TypeScript — stack per `SPEC-BE.md` §1.1). Pages are server components fetching through the **internal read API only**. The browser never calls CoinGecko, Jupiter, or Solana RPC: the Analyst key is server-side (ADR-002/ADR-008), and every number the UI shows is a computed field that arrived from the evaluation service — the FE never derives, formats-with-logic, or re-computes a headline value.

### 1.1 UI stack (pinned)

| Layer | Choice | Version/pin |
|---|---|---|
| Component system | **shadcn/ui**, new-york-v4 registry style (copy-in source components we own) | `pnpm dlx shadcn@latest add …` at `new-york-v4`; Radix flavor is canonical |
| Primitives | **Radix UI** (`@radix-ui/react-*`) under every interactive shadcn component | current major |
| Styling | **Tailwind CSS v4**, CSS-first config: `@import "tailwindcss"`, `@theme inline` mapping, `@custom-variant dark (&:is(.dark *))` (class dark mode), `tw-animate-css` (not `tailwindcss-animate`) | v4.x |
| Variants/util | CVA (`class-variance-authority`) + `cn()` = `twMerge(clsx(...))` on every component | ^0.7 |
| Charts | shadcn `chart.tsx` (Recharts, `ChartContainer`/`ChartConfig`/`ChartStyle` series vars) | recharts ^3 |
| Icons | Lucide (`lucide-react`) — **never emoji as icons** | current |
| Toasts | sonner, bottom-center, `toast.promise` on every editor mutation | current |
| Command palette | `cmdk` via shadcn Command (⌘K over claims/watchlist/editor routes) | current |

Fonts: Inter (UI face) + one open-licensed display face on the display role (`SPEC-UIUX.md` §11). Cal Sans is explicitly excluded (Cal.com brand font).

### 1.2 Token architecture (Tailwind v4 `@theme inline`)

One `styles/tokens.css` is the single source of truth — deliberately structured so the embed scope shares it (cal.com embed pattern). It declares semantic CSS variables in `:root` and `.dark` (OKLCH), then exposes them through `@theme inline` so utilities resolve to runtime vars:

```css
@theme inline {
  --color-background: var(--background);   /* bg tiers: background / muted / subtle / emphasis / inverted */
  --color-foreground: var(--foreground);   /* content tiers: foreground / subtle / muted / emphasis */
  --color-border-*: var(--border-*);       /* subtle / default / emphasis */
  --color-primary: var(--primary);         /* brand quad: primary / primary-emphasis / primary-subtle / primary-text */
  --color-info / success / warning / destructive  /* subtle+emphasis pairs each */
  --color-chart-1 … --color-chart-7;       /* visualization series */
}
```

Consequences (binding): components read **only** CSS vars — no raw color utilities (`bg-neutral-800`-style literals are lint-banned); dark mode adds **zero** `dark:` overrides to components because both themes live in the token values (only the brand-inversion button, if any, may use explicit `dark:`). The embed route links the same token values as **same-origin external CSS** (shared `tokens.css` stylesheet — §1.4, §11.1; never inline: `style-src 'self'` blocks `<style>` blocks).

### 1.3 Component inventory (shadcn components per surface)

| Surface | shadcn/ui components |
|---|---|
| Watchlist `/` | Card (KPI row: metric + delta Badge + baseline), Tracker strip per member (claim-stage progression), Badge (status enum + delta), Empty, Skeleton, Tooltip, Attribution primitives |
| Workspace `/rwa/{id}` | Tabs, Card, Table, Badge, Alert (budget/gate callouts), Progress, Separator, Select (RWA selector), Skeleton, sonner |
| Cohort review | Table (pinned columns), Badge (exclusion reasons), Alert (floor warnings), Tooltip |
| Evaluation detail | ChartContainer + AreaChart (divergence), ChartTooltipContent/ChartLegendContent, Table (peer paths), Tracker (persistence snapshots), Badge |
| Claim card | Card, Badge (evidence grade, status), Separator, Tracker (verification row), custom formula block (`font-mono tabular-nums`), Attribution |
| Evidence inspector | Accordion (bundle tree), Table (per-field provenance), Code/copy-button, Alert, Badge |
| Weekly edition | Typography-prose, Card, Alert (state-of-the-evidence), BarList (rejection/staleness breakdowns), Badge, Attribution |
| Embed `/embed/{id}` | **None imported** — server-rendered markup consuming the same CSS vars (§1.4); card anatomy mirrored manually |
| Methodology | Typography-prose, Table, Callout-style Alert |
| Editor flows | Field/FieldGroup form kit (shadcn composition rule — not raw Label+Input pairs), RadioGroup (rubric 0–2), Dialog (approve/reject + reason), Sheet (dossier review), Switch, sonner (`toast.promise`), Command (⌘K navigation), Kbd (shortcut chips in buttons) |

State trio everywhere lists appear: Skeleton (loading, wrapping real content shape), Empty (dashed-border empty screen per cal.com `EmptyScreen` pattern), status-specific Alert (failure gallery, `SPEC-FE.md` §5).

### 1.4 Interactions, motion, a11y (binding conventions)

- **Motion vocabulary:** named animations only (`fade-in-up`, `scale-in`, `slide-*-fade` with a 2px micro-offset), one shared easing `cubic-bezier(0.16, 1, 0.3, 1)`; never `transition: all`; never animate `width/height/top/left` — transform + opacity only. Every animation has a `prefers-reduced-motion` fallback that renders the end state.
- **Focus:** `:focus-visible` ring (`ring-2 ring-offset-1`) on **every** interactive element; keyboard operable end to end (`SPEC-FE.md` §8 unchanged and binding).
- **One primary button style** (brand-inverted); secondary/outline/danger as the only other CVA variants.
- **Layout:** capped centered container (`max-w-wrapper`); no card-inside-card nesting; no purple-blue gradients; no tracked-caps labels.
- **States:** 8-state control matrix per `SPEC-UIUX.md` §11.5; designed loading/empty/error per surface (`SPEC-FE.md` §5) — never spinner-forever, never blank.
- **Contrast:** WCAG AA text and UI components in both themes (§8); status never color-only (enum text + icon + color).

### 1.5 Embed theming implementation contract

The claim card IS an embed artifact (cal.com architecture, adopted per `DESIGN-ADR.md` ADR-013):

1. **Components read only CSS vars** — claim-card and all shared components contain no literal colors; they resolve `var(--primary)`, `var(--background)`, etc., so the same component tree renders themed in-app and in-embed.
2. **`tokens.css` shared with embed scope** — the embed page links the same token declarations (light defaults + `.dark` overrides) as **same-origin external CSS** (`/embed/tokens.css`, generated at publish; required by the embed CSP `style-src 'self'`, §11.1 — no inline `<style>` blocks); shadow-DOM-compatible by construction (vars on `:host`/root, never `document.documentElement` assumptions).
3. **Per-issuer/per-edition brand theming** — DB carries `brandColor`/`darkBrandColor` (hex) per issuer/edition; server validates/normalizes the hex, generates a small brand ramp (deterministic lighten/darken map), picks `--primary` (mid), `-emphasis`/`-subtle` (light/dark variants), and **auto-selects `--primary-text` (black or white) by WCAG luminance contrast ≥ 4.5:1**; injects these as CSS vars **on the embed scope only, via a per-edition external stylesheet** (`/embed/t/[claimId].css`, generated at publish — `style=` attributes are unwhitelistable under CSP, §11.1). A paste of any brand color can never break contrast.
4. **Escape hatch** — a `CustomClassNames`-style prop exposes named card regions (`card`, `claimSentence`, `verificationRow`, `counterargument`, `attribution`, …) so embedders restyle without forking; classes merge via `cn()` last.
5. **Script-free invariant unchanged** — theming is pure CSS-var injection at render; the embed remains zero-script (`SPEC-FE.md` §9).

Two client-side islands exist by design:

1. **Workspace interactivity** — RWA selector, editor forms, divergence chart (shadcn `chart.tsx` over Recharts — the permitted chart lib).
2. **Nothing else.** The embed route (`/embed/[claimId]`) is a server-rendered document with **zero scripts, zero cookies, zero third-party requests** — SVG rendered server-side, links for text/JSON versions.

Public pages are read-only, no login, no cookies. Editor actions run behind the authenticated editor session with CSRF.

## 2. Routes (page inventory)

| Route | Auth | Purpose |
|---|---|---|
| `/` (watchlist) | public | Per-RWA "state of the evidence" rows for the K = 3 watchlist (`SPEC-BE.md` §3.5): status, `blockedReason`, last cycle time, candidate `|z|` — one row per member, same closed status enum and publication behavior as every other surface |
| `/rwa/{id}` (workspace) | public | Methodology summary, formula version, API budget, RWA selector, cohort review, evaluation status |
| `/claims/{claimId}` (claim card) | public | The canonical claim card (§4) |
| `/evidence/{claimId}` + `/evidence/{claimId}.json` | public | Evidence inspector + pinned bundle download |
| `/editions/{week}` | public | Weekly written edition |
| `/embed/{claimId}` | public | Script-free responsive embed |
| `/methodology` | public | Formula, units, cohort rules, gates, thresholds — static |
| `/editor/*` (login, watchlist + cohort ratification, terms review, claim review, edition prose) | editor | Single-editor workflow |

All public routes are canonical views of the **same one-target evaluation/publication** — never separate products. The watchlist view (`/`) is the aggregated front door: it shows the K = 3 members' states and links into each per-RWA workspace; it never renders a second claim card. Only the §9.5-selected edition is a published claim surface. Each public page carries the canonical social-sharing URL of the one publication.

## 3. Data-fetch contracts

The FE consumes the read API of `SPEC-BE.md` §11. Contract rules:

1. **Status enum is the contract.** Every evaluation/publication response carries the closed status enum (`SPEC-BE.md` §9.2). The FE renders a designed state per value — no generic error page, no blank zero. The watchlist response (`GET /api/watchlist`) carries the same enum vocabulary: each row maps its `monitoring`/`no-claim`/`claim-detected`/`blocked` state, plus `blockedReason` (a §9.2 value), to a designed row state — a blocked member renders its specific reason, never an empty or generic row.
2. **Computed fields arrive final.** Percentages (2 dp), robust score (1 dp + "not a probability" label), volumes (24h USD) are formatted server-side in the payload or by a single shared formatter; FE components never re-derive a number from raw inputs.
3. **`asOf` and ages render everywhere.** Any surface showing a claim shows `asOf`; stale/last-good snapshots show visible age; the embed shows a stale banner when the newest evaluation is stale/missing while displaying the last publication.
4. **Evidence link is mandatory** on the card, edition, and embed — deep link to `/evidence/{claimId}`.
5. **Loading/empty/error** states are per-route skeleton → designed empty state → status-specific failure state (§5). The workspace budget widget renders from `/api/key-usage` with graceful degradation to "budget unavailable" (still labeled, still honest).

## 4. Claim card anatomy (canonical component)

Order matters (embed reuses this component exactly):

1. **Claim sentence** (computed template) — first thing read.
2. **Sign + numbers**: current path divergence, excess divergence, robust score (labeled "robust score, not a probability"), cohort count, persistence count.
3. **Context row**: `asOf`, `completedAt`, base hour, formula version, `cohortHash` (short), evidence grade.
4. **Verification row**: quote difference vs tolerance, RPC slot(s), decimals agreement, venue freshness.
5. **Counterargument block** — always present, never optional.
6. **Evidence link + attribution** (CoinGecko; GeckoTerminal where onchain data appears).

Forbidden on the card: probabilities, p-values, "safe/risky" badges, buy/sell language, convergence expectations. Editor prose fields are editable only in the editor; the card renders prose + immutable computed fields.

## 5. Failure and empty states (per status enum)

Every value of the status taxonomy (`SPEC-BE.md` §9.2) has a designed, named, user-visible state — this is the failure gallery of `SPEC-UIUX.md` §5. FE rules:

- No failure renders as a blank area, a zero, a dash without explanation, or a generic "something went wrong."
- Each state names **what** failed (e.g., "Insufficient peer cohort: N issuers found; four required"), **what happens next** (exclusion reasons; select another RWA), and, where applicable, **thresholds** (venue floors, spread ceiling) so limits are visible, not hidden.
- `RATE_LIMITED` / `UPSTREAM_UNAVAILABLE` states show the pause and the retry/budget context; no auto-retry storm from the client.
- `STALE` / `STALE_CACHE` / `REVISION_PENDING` states show ages, old/new version links, and the changed-bucket summary — drift is displayed, never hidden.
- `COINGECKO_REQUIRED` renders as a hard stop explaining indispensability.
- Empty workspace (no ratified cohort yet) explains the Day-1 gate status rather than looking broken.
- Watchlist rows (`/`) render every §9.2-derived state as its gallery state (`SPEC-BE.md` §3.5): `monitoring` shows pipeline progress, `no-claim` shows the rejection reason, `claim-detected` shows the candidate `|z|`, `blocked` names the exact `blockedReason` — no row is ever blank, and a member blocked by `COINGECKO_REQUIRED` renders the same hard stop on every row.

## 6. Editor UI

- **Computed fields are immutable twice over:** disabled in the UI **and** rejected server-side; any attempt is audited (`AuditEvent`).
- Prose-only editing for the weekly edition; explicit Approve / Reject (reason code required) for claims and editions.
- Originality rubric form: five questions × 0–2, live total; publish control disabled under 8/10 or any zero.
- Cohort ratification screen shows the selection dossier (issuers, floors, exclusions, Solana deployments) before freeze; terms review per issuer with reviewer + timestamp; corporate-action warnings (activation ≤ 24 h blocks; > 24 h warns). The editor first ratifies the K = 3 watchlist set (`POST /api/editor/watchlist/ratify`, dossier ranked per `SPEC-BE.md` §3.4), then freezes each member's cohort.
- The editor **approves**, never authors numbers: the edition draft is generated by the Monday job; the demo must show the tool generating it.

## 7. Attribution components

Reusable primitives, required on every data surface:

- `<CoinGeckoAttribution />` — official logo (unmodified, brand-kit asset), hyperlink `https://www.coingecko.com/en/api/`, text "Data powered by CoinGecko" / "Price data provided by CoinGecko", placed near the market data it credits.
- `<GeckoTerminalAttribution />` — official logo + "On-chain data powered by / provided by", near onchain datasets.
- Rendered on: workspace, claim card, weekly edition, embed, evidence inspector (including the JSON viewer), and video frames where practical. Never removed, obscured, or excessively repeated within one section.

## 8. Accessibility (WCAG 2.1 AA)

- **Keyboard operable end to end:** selector, editor forms, evidence download, embed links — visible focus, logical order, no traps.
- **Programmatic labels:** every input labeled; status conveyed by text (not color alone) — status enum text + icon + text color.
- **Contrast:** AA for text and UI components in both embed variants (dark/light).
- **360px claim card:** the card renders without horizontal scrolling at 360 CSS px (embed contract); tables collapse to stacked definition lists.
- **Motion/no-JS:** no essential content depends on animation or client JS; the embed works fully without scripts.
- **Screen-reader semantics:** one `h1` per page; the claim sentence is the first content element on the card; on the embed the plain headline and status line open the card ahead of the sentence `h1` (all inside the self-contained `.cf-embed` article); evidence tables have captions; `aria-live` only for editor validation.

## 9. Performance & embed constraints

- Embed payload target ≤ ~50 KB HTML (CSS delivered as same-origin external stylesheets per the embed CSP, §11.1); SVG chart rendered server-side (polyline of divergence path); no web fonts in the embed unless subset + `font-display: swap`.
- Public pages are static-friendly: ISR/streaming acceptable, but the embed must remain script-free.
- Budget widget and cohort tables degrade gracefully under fetch failure (labeled state, not spinner-forever).

## 10. FE test strategy

- **Component:** status-enum → designed-state mapping table (each of the §9.2 statuses renders its gallery state); claim card renders exact claim JSON strings (number-preservation test mirrors the BE prose diff test); attribution primitives present on every data surface; watchlist rows render each `monitoring`/`no-claim`/`claim-detected`/`blocked` state with its reason, and a `blocked` row never renders blank.
- **Snapshot/contract:** embed HTML contains zero `<script>` tags, zero cookie writes, includes attribution + evidence link + stale-banner logic; 360px layout snapshot.
- **A11y:** automated axe runs on all routes (zero critical/serious); keyboard-only walkthrough test of the writer flow and one editor flow.
- **Editor guard:** attempt to submit a computed-field edit → rejected server-side; UI assertions on disabled state.
- **Fixtures:** sanitized recorded payloads only; every fixture visibly labeled synthetic; no real keys anywhere.

## 11. Content Security Policy (per-surface matrix)

Visual register superseded by `design.md` (locked 2026-12-09); token schema unchanged.

Normative. Radix primitives inject runtime inline `style=` attributes (popper `--radix-*` positioning, RemoveScroll body padding) and Next 15 SSR inlines flight-data `<script>` tags — a bare strict CSP fails on the first real render. Policies are therefore split per surface:

### 11.1 Embed surface (`/embed/[claimId]`, `/evidence/[id].json`, widget HTML)

Fully static pre-rendered HTML + extracted external stylesheet; **no Radix components on this surface** — server-rendered markup only, already the contract (§1.5, §9):

```
default-src 'none'; img-src 'self'; style-src 'self'; script-src 'none';
connect-src 'none'; frame-ancestors *
```

(`script-src 'none'` may be omitted entirely — zero script — but stating it is preferred; it documents the invariant.) `frame-ancestors *` is required: the embed exists to be iframed.

**Test assertions (binding, §10):** embed HTML contains zero `<script>` tags, zero `style=` attributes, zero `<style>` elements. The embed's theme comes from the shared external stylesheet (`tokens.css` + brand-var scope), never inline.

### 11.2 App surfaces (editor console, watchlist, dashboards)

Production CSP via Next middleware nonce:

```
script-src 'self' 'nonce-{generated}' 'strict-dynamic';
style-src 'self' 'unsafe-inline';
connect-src 'self';
frame-ancestors 'none'; base-uri 'self'; form-action 'self'
```

`style-src 'unsafe-inline'` is **explicitly justified and intended**: Radix primitives write inline `style=` attributes at runtime (popper positioning, scroll lock) and Next injects framework styles; style injection is not script execution. Tailwind's production build extracts to external CSS files, so `style-src 'self'` is clean for stylesheets in prod — the `unsafe-inline` covers runtime style **attributes** only. `connect-src 'self'`: the app calls only its own API routes.
