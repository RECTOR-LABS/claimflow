# ClaimFlow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the ClaimFlow hackathon slice — a deterministic claim compiler for cross-issuer RWA return-path dislocations on Solana: K=3 ratified watchlist, fail-closed evaluation pipeline, one canonical edition per cycle (claim card, weekly note, counterargument, hash-pinned evidence bundle), script-free embed, single-editor publication flow — deployed at https://claimflow.rectorspace.com.

**Architecture:** Next.js 15 App Router (server-rendered-first) with six service boundaries (read API, evaluation, Solana verification, publication, editor, usage) per `SPEC-BE.md` §2. One cron worker (Vercel Schedules path targets) drives hourly snapshot+persistence, 6h discovery/reconciliation, 15-min budget audit, daily retention, Monday weekly draft. Postgres on Neon (Vercel Marketplace `neon` Free integration) via Drizzle with lease-based single-flight (a TTL lease table — safe over PgBouncer transaction pooling, unlike session-scoped `pg_advisory_lock`); evidence bundles are `evidence-schema@1` JSON served by a route and exported into the repo. The browser never touches CoinGecko, Jupiter, or Solana RPC.

**Tech Stack:** Next.js 15.5.x + React 19 + TypeScript strict · Tailwind CSS v4 (`@theme inline`, OKLCH semantic tokens) + shadcn/ui new-york-v4 (Radix) · zod ^4 · Drizzle ORM + postgres.js over Neon · `@solana/web3.js` ^1.98 (read-only) · Jupiter quote-only via plain `fetch` · iron-session ^9 · Vitest + fast-check + Testing Library + axe-core · Playwright (captures + a11y e2e) · pnpm 9.15.9 on Node 26.x.

**Spec:** `docs/PRD.md` · `docs/SPEC-BE.md` · `docs/SPEC-FE.md` · `docs/SPEC-UIUX.md` · `docs/DESIGN-ADR.md`. Authority order: PRD judge path (verbatim-frozen) > DESIGN-ADR RESOLVED/Accepted > SPEC-BE > SPEC-FE > SPEC-UIUX > README. The plan argues from these docs; executors read both.

## Slate sequencing

Four lanes run in parallel, one per repo, strictly sequential inside each lane. The one complimentary CoinGecko Analyst key (500 RPM, 500k calls, valid to 31 Dec 2026) is shared across the slate, so this lane's gate scripts serialize their own calls (≥3 s spacing, client ceiling 20 req/min per `SPEC-BE.md` §4.4) and honor 429 backoff — a sibling lane's traffic is absorbed by the same budget circuit-breaker, never worked around. This lane's date pressure: the D-GATE domain wiring (Task 27) must land before the first production deploy (Task 28 boundary); the scheduler must record ≥3 consecutive hourly cycles before submission evidence is cut (live from the Task 28 boundary); brand assets (Phase 6) precede all demo-dependent tasks (screenshots, shot list). No task here is gated on a sibling lane. Per the conventions' ordering rule, every task runnable without a RECTOR input (Phases 0–2) is numbered before the first gated task (Phase 3): the lane banks the whole server core and public surfaces while RECTOR is paged for the G3/G7 ratification, then runs the live gates, the batch-1 boundary, and the rest.

## Plan decisions

| Decision | Value chosen | Why |
|---|---|---|
| Node | 26.x (`.nvmrc` = `26`; `engines.node` = `~26`) | Matches the Vercel project setting (26.x) and the machine default; runtime confirmed at Task 28 boundary |
| Next.js | 15.5.x — exact patch resolved at scaffold (`v15.5.29` release observed 2026-12-04), recorded in the Task 1 report | Docs pin "Next.js 15"; newest 15.x line |
| React | 19.x as shipped by `create-next-app@15.5` | App Router default |
| pnpm | `9.15.9` in `"packageManager"` | Conventions |
| TypeScript | strict, latest 5.x at scaffold | Conventions |
| Drizzle | `drizzle-orm` + `postgres` (postgres.js) at runtime over pooled `DATABASE_URL`; `drizzle-kit` migrations over `DATABASE_URL_UNPOOLED` | Neon guidance verified 2026-12-04: pooled for app, direct/unpooled for migrations and session features |
| Solana SDK | `@solana/web3.js` ^1.98 (1.x line) | SPEC-BE §1.1 pins web3.js; 2.x is a different API (`@solana/kit`) |
| Sessions | `iron-session` ^9.0.1 (npm latest verified 2026-12-04); cookie name `cf_session`; password = `EDITOR_SESSION_SECRET` (≥32 chars) | §1.1 editor auth; API confirmed against the installed package README in Task 17 |
| Tests | Vitest + fast-check + @testing-library/react + axe-core; jsdom default environment | §1.1, §10, §13 |
| Playwright | dev-dep, chromium only; captures + a11y/e2e at boundaries (not in CI) | Shots + embed/a11y verification |
| Script runner | `tsx` dev-dep for `scripts/gate-*.ts` | Gate tooling is TS |
| Cron host | Vercel Schedules path targets — `vercel.json` `schedules` with `requestMethod: "GET"`, auth via `CRON_SECRET` Bearer header (verified against Vercel docs 2026-12-04); 6 entries: snapshot `5 * * * *`, discovery `17 */6 * * *`, revisions `35 */6 * * *`, usage `*/15 * * * *`, retention `30 3 * * *`, weekly `0 9 * * 1` (UTC) | One cron worker (ADR-002); path targets keep routes Cron-Job-compatible |
| Cron guard | Every cron route checks `Authorization: Bearer ${CRON_SECRET}` before any work; `CRON_SECRET` is controller-generated (`openssl rand -base64 32`) into the secret env + Vercel | Vercel path-target auth model |
| Display typeface | **Source Serif 4** (OFL, variable) via `next/font/google` on `--font-display`; **Inter** on `--font-sans` | SPEC-UIUX §11.7 register (serif display over Inter); Cal Sans excluded; Newsreader was the alternative |
| Token values | Warm-paper monochrome ink: light `--background oklch(0.977 0.005 85)`, `--foreground/--primary oklch(0.22 0.006 85)`, paper-on-ink `--primary-text`; dark theme defined, light is default; radii base 4px / 10px buttons / 2xl cards | Register §11.7 + "no two repos ship identical theme files" |
| Watchlist config shape | `WATCHLIST_1_ID..WATCHLIST_3_ID` env read by `src/config/watchlist.ts` → `{ members: { slot: 1\|2\|3, rwaId: string }[]; degraded: boolean }`; `degraded: true` when fewer than 3 present — fail-closed to single-RWA monitoring per `.env.example` | SPEC-BE §3.5 ("or equivalent" resolved to env vars) |
| Evidence storage | Published bundles stored in the `evidence_bundles` table and served by the `GET /api/evidence/[claimId]` route (immutable cache headers); middleware rewrites the public `/evidence/{claimId}.json` URL onto it; `scripts/export-evidence.ts` writes committed copies under `evidence/public/` at each boundary — the submitted edition's bundle is committed to the repo | Vercel runtime FS is not a static host; README §11 requires a repo-committed pinned bundle |
| Dev database | Neon development branch via the integration (`-e development`); no file-backed store | SPEC §1.1 allows file-backed dev but one store keeps lease-based single-flight honest |
| Budget-skip rendering | A member skipped on the cycle budget has its row set to `blocked` with `blockedReason: "CYCLE_BUDGET_REACHED"` (row-level value outside the closed publication enum — see Spec conflicts ruled) and the SPEC-UIUX §5 copy; `lastCycleAt` unchanged; skip also in cycle log + audit | SPEC-BE §3.5 ("blocked/budget reason") + SPEC-UIUX §5 copy outrank the "§9.2 value" wording; the §9.2 enum itself stays closed |
| G3 ratification record | Day-1 ratification is recorded in `evidence/day-1/g3-ratified.json` + env values; `POST /api/editor/watchlist/ratify` re-records it in-app when the editor surface exists (the route is built in Task 17; the editor screen that posts to it is Task 34) | SPEC §3.5 ratifies the set at Day-1; §11.2's API is the app-side record |
| Seed demo edition | `scripts/seed-demo.ts` generates one visibly synthetic-labeled seed edition (`claimId = seed-demo-001`, `_meta.synthetic: true` in the bundle, watermark on the card) from fixtures, run by the controller against production at the Task 38 boundary | Demo/screenshots need content; never presented as observed data (PRD §11) |
| Claim-sentence closing clause | "This is a dislocation to investigate, not a trading instruction." | PRD example uses "arbitrage" in negation; the prohibited-terms discipline (PRD §11) is enforced string-wise, so the template avoids the string entirely |
| Originality rubric | Stored per claim in `originality_scores` (5 questions × 0–2); approve endpoint enforces total ≥ 8 with no zero | §11.2 |
| xStocks multiplier endpoint | `CorporateActionCheck.sourceUrl` records the documented xStocks multiplier page; the exact API endpoint is `unverified — confirm first` in Task 25; unreachable ⇒ issuer classified with a manual-review note, never guessed | SPEC-BE §6 |
| Weekly draft timing | `0 9 * * 1` fires first on Monday 2026-12-14 — `scripts/run-weekly.ts` (Task 15) lets the Task 38 boundary generate the current week's draft on demand; `POST /api/editor/editions/{week}/approve` (Task 17) publishes it | Judge demo and screenshots need a real edition before the deadline |
| Initial cohort freeze | `runCycle` freezes a ratified member's cohort lazily (buildDossier + freezeCohort, baseHour from the window's buckets) when no `cohorts` row exists — the §3.4 step-7 freeze before calculation; the discovery job only proposes new cohort versions | SPEC §3.4 step 7 answers the Day-1 freeze; no RECTOR input needed |
| Two RPC slots | `MintCheck` carries `accountSlot` + `supplySlot` (SPEC §6 records a slot per call); `evidence-schema@1.mintCheck` carries both | SPEC §6 clarifies §7/§12 |
| zod | ^4.x — exact minor at scaffold, recorded in the Task 1 report; schemas use `z.looseObject` (`.passthrough()` deprecated in v4) | Conventions pin + Zod 4 changelog (verified 2026-12-04) |

## RECTOR-gated steps

| Task | Exact ask | What it unblocks |
|---|---|---|
| Task 23 (gates G3 + G7) | (1) Ratify the K=3 watchlist from `evidence/day-1/g3-dossier.md`: name the three canonical RWAs (ranked eligible candidates) and the judge-path RWA — the controller writes `WATCHLIST_1_ID..WATCHLIST_3_ID` into the secret env and Vercel (development/preview/production). (2) Name the independent reviewers — arithmetic, Solana, editorial (ADR §10 item 4 default: internal second reviewer for arithmetic/Solana; counterargument review by someone other than the original editor) | Gates G4–G6 (Tasks 24–26); cohort freeze; every evaluation/publication task; the live scheduler; publication approval flows (Tasks 29, 34); the demo review record. The roster is consumed by Task 29's publication gate and displayed by Task 31's inspector |
| Task 27 (D-GATE) | Attach `claimflow.rectorspace.com` to the project's production in the Vercel project's Domains settings (assigned to Production) and create the Cloudflare CNAME record the project shows — or pre-authorize the controller to run `vercel alias set` (unverified — confirm first that it pins the domain to the Production Branch) | Task 28 and every later boundary's production checks; canonical URLs in og-image/evidence/attribution |
| Task 40 | Approve the brand mark + wordmark (previews under `docs/design/brand/`) or request one revision | Tasks 41–42: favicon set, og-image, README badge — every asset derived from the mark |
| Lane setup (B.4 ask, not task-numbered) | Ratify the DESIGN-ADR §10 defaults: claim family (item 1), editorial stance/prohibited terms (item 2), publication scope public-immediately (item 6), deterministic-only prose (item 7). Item 8's demo-storyboard sign-off happens before video recording. Provision the Neon Postgres database through the Vercel Marketplace `neon` integration on the Free plan, connected to the project for production, preview and development (installing accepts the Marketplace terms); RECTOR then pastes the **pooled** `DATABASE_URL` from the Neon console into `~/Documents/secret/claimflow/.env`. Supply `SOLANA_RPC_URL` (read-only provider + label), optional `JUPITER_API_KEY` (free Portal key), `EDITOR_PASSWORD`. Controller syncs each non-secret-context value to Vercel production+preview without printing it | The whole build (the §10 ratification is the PRD §13 precondition); Tasks 2, 24–26 (live gates), 7 (db), 15 (cron), 17 (editor login), all deployments |

Note for the slate-level ask: whether one Analyst key may serve four track entries is confirmed by RECTOR with CoinGecko support upstream of G1 for the whole slate (ADR-008 portfolio caveat).

## Spec conflicts ruled

| Conflict (§ vs §) | Ruling | Authority |
|---|---|---|
| `.env.example` L23 `STORAGE_CREDENTIALS` (generic object/relational creds) vs conventions fixing Postgres to the Neon integration's injected names | `STORAGE_CREDENTIALS` is removed; the code reads `DATABASE_URL` (pooled) + `DATABASE_URL_UNPOOLED` + `PG*`/`NEON_PROJECT_ID`, added to `.env.example` with the integration comment | PLAN-CONVENTIONS (integration names are the names the code reads) + DESIGN-ADR §10 item 5 (RESOLVED: Neon) |
| SPEC-UIUX §11.2 display-face example "e.g. Satoshi" (a sans) vs §11.7 register + §12 brand direction ("display serif face… Source Serif 4 or Newsreader") | Serif display face wins: Source Serif 4 | SPEC-UIUX §11.7 + §12 (the register and brand sections are the binding ones; §11.2's "e.g." is an example list, and SPEC-FE §1.1 defers to §11) |
| SPEC-BE §1.1 "Postgres (Neon/Supabase free tier)" vs conventions fixing one Marketplace integration | Neon only, via the `neon` Vercel-Managed integration, Free plan | PLAN-CONVENTIONS (tier and provisioning fixed; docs' Neon pin preserved) |
| SPEC-BE §1.1 cron host unspecified + findings L145 "Vercel Cron, or Fly.io if cron isolation is preferred" vs ADR-002 push-to-deploy Vercel | Vercel Schedules path targets on the same deployment; no second host | DESIGN-ADR ADR-002 (one cron worker, single deploy) |
| SPEC-BE §3.5 "ratified via `POST /api/editor/watchlist/ratify`" vs Day-1 gate timing (the editor API is built mid-build) | Day-1 ratification is RECTOR's decision recorded in gate evidence + env; the endpoint re-records it in-app once built | SPEC §3.5 text ("ratified by RECTOR at Day-1") — the API is the record, not the decision |
| SPEC-BE §1.1 "evidence bundles as static JSON (repo/object store)" vs Vercel's read-only runtime FS | Bundles live in `evidence_bundles` (DB) + route handler; committed export copies satisfy the "committed to this repository" requirement | README §11 (the pinned bundle is committed) + SPEC-FE §11.1 (embed CSP applies to the JSON surface) |
| SPEC-FE §9 "no web fonts in the embed unless subset + `font-display: swap`" vs the frozen §11.1 embed CSP (`default-src 'none'`, no `font-src`) — self-hosted woff2 would be blocked, and adding `font-src 'self'` amends a frozen matrix | Embed display face is the system serif stack (`Georgia, 'Times New Roman', serif`), explicitly permitted by §9; the `font-src 'self'` amendment is **recorded as a docs-of-record amendment pending RECTOR ratification** (tracewhy precedent), not applied | SPEC-FE §9 + §11.1 (frozen); amendment pending RECTOR |
| ADR-002 "Postgres advisory-lock single-flight" vs Neon's PgBouncer transaction pooling (session-scoped `pg_advisory_lock` breaks: unlock can land on a different session; a held session violates scale-to-zero) | Single-flight is a TTL lease table (`singleflight_leases`, holder renewal at TTL/2, 10-min TTL, 60 s wait bound) | Neon connection guidance (verified 2026-12-04) > ADR-002 wording; the single-flight semantics ADR-002 owns are preserved |
| SPEC-BE §11.1 lists `GET /evidence/{claimId}.json` as a route vs App Router (`page.tsx` and `route.ts` cannot share `/evidence/[claimId]`) | Public URL preserved verbatim; `GET /api/evidence/[claimId]` serves it and middleware rewrites `/evidence/:path*.json` onto it (headers evaluated pre-rewrite) | README §11 (download URL) + Next App Router constraint |
| SPEC-BE §7 `MintCheck` "records `rpcSlot`" (singular) vs two RPC calls (`getAccountInfo` + `getTokenSupply`) | `MintCheck` carries `accountSlot` and `supplySlot`; `evidence-schema@1.mintCheck` carries both | SPEC-BE §6 (both slots recorded) clarifies §7/§12 |
| SPEC-BE §3.5 `blockedReason` "(§9.2 status value)" vs §3.5 "skipped this cycle with a `blocked`/budget reason" + SPEC-UIUX §5's cycle-budget gallery copy | `blockedReason` admits one row-level value outside the closed 18-value publication enum: `"CYCLE_BUDGET_REACHED"` (the §9.2 enum itself stays closed; no publication behavior attaches) | SPEC-BE §3.5 + SPEC-UIUX §5 (both rows authoritative; the enum closure is preserved by scoping the addition to the row contract) |

## Global Constraints

Exact values, copied verbatim from the docs of record. Every task implicitly includes this section.

- Deadline 2026-12-15 23:59 UTC. Canonical production origin: `https://claimflow.rectorspace.com` (ADR-014). `PUBLIC_BASE_URL` carries it in production; no localhost/staging URL in judge-facing surfaces.
- Exactly one complimentary CoinGecko Analyst key (`COINGECKO_API_KEY`, base `https://pro-api.coingecko.com/api/v3`, header `x-cg-pro-api-key`), server-side only; never printed, logged, committed, or screenshotted; webhooks forbidden — all scheduling is REST polling (ADR-004).
- CoinGecko client: 20 req/min sustained, 200/min burst ceiling, ≤ 4 concurrent upstream requests; errors count toward the budget; retry ONLY transient `429`/`5xx`, exponential backoff with full jitter, ≤ 3 attempts; never retry `400`/`401`/`403`/`1020`; exhaustion ⇒ `RATE_LIMITED` stops the whole evaluation; 5xx after retry budget ⇒ `UPSTREAM_UNAVAILABLE`.
- Budget: ≤ 25 external calls per evaluation per RWA (23 CoinGecko + 2 Jupiter), ≤ 75 per cycle; a member that would exceed is skipped whole, never partially evaluated; `/key` polled 15-min + after each run; 14-day projection ~25,200 (≈37,800 with 50% contingency) must stay < 60,000 (gate G8) and < 8% of 500,000.
- Jupiter: keyless ≤ 1 req/2.1 s, keyed ≤ 1 req/s; quote-only `GET /swap/v2/order` — `inputAmount = floor((100 / P_i(t)) × 10^d)`, `outputMint = EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`, `swapMode=ExactIn`, `slippageBps=50`, **no `taker`**; `τ = max(0.01, spreadFraction + 0.005 + abs(priceImpact)/100)`; no transaction ever built, signed, simulated, or submitted.
- Formula: `ε = 0.0001`; MAD scale 1.4826; gates `|z| ≥ 3` AND excess ≥ 0.0025 (25 bp); persistence = 3 consecutive same-sign snapshots ≥ 5 min apart on one `cohortHash`, reset on missing/stale/invalid snapshot, sign change, or any cohort-hash change; ≥ 100 complete buckets required (≥ 144 ⇒ evidence grade A); a bucket is complete only when every issuer has a valid price — never interpolated or forward-filled.
- Venue floors: `converted_volume.usd ≥ 10,000`, `bid_ask_spread_percentage ≤ 2`, `is_stale=false`, `is_anomaly=false`, `last_traded_at` ≤ 15 min, `last_fetch_at` ≤ 5 min of `completedAt`.
- Cache TTLs (`SPEC-BE.md` §4.3): `/rwas/list` 24 h · cohort detail 6 h · `/coins/markets` 60–90 s · `market_chart` 15 min · tickers 60 s · pool/token info 5 min · trades 60 s · Jupiter `/order` never cached · `/key` 15 min + after each run. Every cached response carries `fetchedAt`, `asOf`, `cacheStatus` (`LIVE`/`CACHED`/`STALE_CACHE`), response hash; `STALE_CACHE` cannot create a new live claim.
- Status taxonomy closed: exactly the 18 `SPEC-BE.md` §9.2 values, each with a user-visible message and publication behavior (the watchlist **row** contract additionally admits the single `blockedReason` value `"CYCLE_BUDGET_REACHED"` — the publication enum itself stays closed); `SCHEMA_DRIFT` stops evaluation for that endpoint version watchlist-wide; `COINGECKO_REQUIRED` fails closed across the entire watchlist; no missing value becomes zero.
- Editorial policy (PRD §11): prohibited terms in published copy — *mispricing, arbitrage, fair value gap, expected reversion, buy, sell*; required vocabulary — *dislocation, divergence, path difference*; robust score always labeled "robust score, not a probability"; computed values immutable server-side AND disabled in UI; every mutation writes an `AuditEvent`.
- Embed (`/embed/[claimId]`, evidence JSON): zero `<script>`, zero `style=` attributes, zero `<style>` elements; ≤ ~50 KB HTML; no horizontal scroll at 360 px; CSP `default-src 'none'; img-src 'self'; style-src 'self'; script-src 'none'; connect-src 'none'; frame-ancestors *`. App surfaces CSP: `script-src 'self' 'nonce-{generated}' 'strict-dynamic'; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`.
- Solana read-only (ADR-005): `getAccountInfo` + `getTokenSupply` with `rpcSlot` recorded; decimals disagreement ⇒ `UNIT_UNVERIFIED`; only the allowlisted RPC host (the `SOLANA_RPC_URL` host) is called.
- Neon Free via the Marketplace `neon` integration: runtime over pooled `DATABASE_URL`, migrations over `DATABASE_URL_UNPOOLED`; single-flight via the TTL lease table (never session-scoped `pg_advisory_lock` — it breaks under PgBouncer transaction pooling); one retry on a cold-connection failure; no keep-alive pings; limits designed against: 100 CU-hours/month, 1 GB storage, 5 GB egress/month, scale-to-zero after 5 min — expected peak: ≈ 40 CU-hours/month (720 hourly runs × ~3 min of 0.25-CU compute), ≪ 100 MB storage (18 tables + bundles), ≪ 1 GB egress; measured usage recorded at the Task 28 boundary. Tests and CI never call a live service — memory repositories + recorded sanitized fixtures only.
- Prose is template-only (ADR-003): every number/timestamp/issuer name string-matches computed JSON, enforced by a CI diff test; the editor approves, never authors numbers.
- Register (SPEC-UIUX §11.7, verbatim): "ClaimFlow's register is the **light-default editorial research journal**: monochrome-first chrome, serif display face (e.g. Source Serif 4 or Newsreader) over Inter UI, crisp radii (base 4px / 10px buttons / 2xl cards), warm paper-tinted neutrals." Must not: emerald/teal, a dark default, dashboard furniture (Tremor only as micro-viz). `sloplint` genre: `editorial`.
- Anti-slop floor binding (ADR-013 §5 + SPEC-FE §1.4): every color/font through declared tokens; never `transition: all`; transform/opacity-only animation with a `prefers-reduced-motion` fallback on every animation; `:focus-visible` on every interactive element; one primary button style; capped centered container; no card-inside-card, no purple-blue gradients, no tracked-caps labels; WCAG 2.1 AA both themes; status never color-only. Every UI task ends with `node /Users/rector/.agents/skills/hallmark/scripts/sloplint.mjs <changed src paths> --scope app --genre editorial` → zero `FAIL`.
- Motion: one easing family `cubic-bezier(0.16, 1, 0.3, 1)`; named animations only; the embed contains no animation at all.
- Toolchain: pnpm 9.15.9; Node 26.x; TypeScript strict; 2-space indent; ESLint + Prettier; scripts `test` (vitest run), `lint`, `typecheck` (`tsc --noEmit`), `build`; CI runs install `--frozen-lockfile`, lint, typecheck, test, build with no secrets.
- Git: work happens on `feat/claimflow-build` in `.worktrees/feat-claimflow-build`; batch boundaries merge PRs into `main` (`--merge`, never squash); plans never call `vercel link`; no signing, broadcasting, or mainnet funding in any task; Conventional Commits, English, no AI attribution anywhere.

## Review Focus

The five failure modes this spec implies that are most likely to bite a reader of a published claim, each pinned to the test that owns it:

1. **Cross-issuer unit collapse** — raw vs scaled UI amounts, decimals disagreement between CoinGecko token info, `getTokenSupply`, and the Jupiter quote; a multiplier change inside the window silently comparing pre/post units. Expect `UNIT_UNVERIFIED` / `STRUCTURAL_BREAK`, never a computed number. Pinned: `tests/unit/pipeline.test.ts` scenarios `unit mismatch between providers blocks with UNIT_UNVERIFIED` and `multiplier change inside the window yields STRUCTURAL_BREAK` (Task 12).
2. **Incomplete buckets leaking into the math** — a missing hour interpolated, forward-filled, or averaged; a base hour computed on partial data. Expect exclusion and `INSUFFICIENT_DATA` below 100 buckets. Pinned: `tests/unit/formula-path.test.ts` — `missing bucket is excluded never interpolated`, `base hour is the earliest complete bucket`, `under 100 complete buckets is INSUFFICIENT_DATA count` (Task 4).
3. **Persistence leakage across cohort or sign changes** — a persistence count surviving a `cohortHash` change, a sign flip, or a stale snapshot. Expect reset to zero. Pinned: `tests/unit/formula-score.test.ts` — `sign change resets persistence`, `cohort hash change resets persistence`, `stale snapshot resets persistence`, `three same-sign snapshots five minutes apart on one hash pass` (Task 10).
4. **Rendered numbers drifting from computed JSON** — prose, claim card, or embed showing a reformatted/derived number, timestamp, or issuer name. Expect exact string match with the claim JSON. Pinned: `tests/unit/prose.test.ts` — `every rendered number timestamp and issuer name string-matches the claim JSON`, `prohibited terms never appear` (Task 30), mirrored on the card and embed (Tasks 22, 32).
5. **A watchlist row rendering blank or generic** — any of the four row states (or any §9.2-derived `blockedReason`) falling back to an empty/undefined row. Expect a designed state with the exact datum. Pinned: `tests/component/watchlist-states.test.ts` — `every row state renders a designed state`, `blocked row never renders blank`, `all-members-blocked renders the hard stop on every row` (Task 19).

---


## Phase 0 — Day-1 gates (pre-data): toolchain, key, schemas, dossier, budget

Runnable steps for the pre-data `SPEC-BE.md` §3.1 gates (G1, G2, G3 dossier, G8) plus the toolchain they need. Gate scripts are tooling under `scripts/`, never product code; evidence lands sanitized under `evidence/day-1/` and is committed. The remaining live gates (G3 ratification, G4–G6, D-GATE) run in Phase 3 — every task runnable without a RECTOR input is numbered before them (conventions ordering rule).

### Task 1: Toolchain bootstrap

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore`, `vitest.config.ts`, `.nvmrc`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `.github/workflows/ci.yml`, `tests/setup.ts`
- Modify: `.gitignore` (no change needed here — `.worktrees/` already added in the plan commit)

**Interfaces:**
- Produces: npm scripts `dev`, `build`, `start`, `lint`, `typecheck` (`tsc --noEmit`), `test` (`vitest run`); `packageManager: "pnpm@9.15.9"`; `engines.node: "~26"`; import alias `@/*`; test setup file importing `@testing-library/jest-dom/vitest`.

- [ ] **Step 1: Scaffold Next.js into a temp dir and merge into the docs-only repo**

```bash
WORKTREE="$(git rev-parse --show-toplevel)"   # capture FIRST — the lane worktree this task executes in, never the primary checkout
rm -rf /tmp/cf-scaffold && mkdir -p /tmp/cf-scaffold
(cd /tmp/cf-scaffold && pnpm dlx create-next-app@15.5 app --ts --app --src-dir --eslint --tailwind --import-alias "@/*" --use-pnpm --yes)
cd "$WORKTREE"
cp /tmp/cf-scaffold/app/package.json /tmp/cf-scaffold/app/tsconfig.json /tmp/cf-scaffold/app/next.config.ts /tmp/cf-scaffold/app/postcss.config.mjs /tmp/cf-scaffold/app/eslint.config.mjs .
cp -R /tmp/cf-scaffold/app/src ./src && rm -rf /tmp/cf-scaffold
```
Expected: `src/app/{layout,page,globals.css}` exist; `docs/` untouched.

- [ ] **Step 2: Pin the toolchain in `package.json`** — set `name: "claimflow"`, `"packageManager": "pnpm@9.15.9"`, `"engines": { "node": "~26" }`, scripts `typecheck`/`test` per the Interfaces block; install the full pinned set now (exact versions = latest at scaffold, recorded in the Task 1 report; later bumps justified in the ledger) — runtime: `zod`, `drizzle-orm`, `postgres`, `@solana/web3.js`, `iron-session`; dev: `vitest`, `fast-check`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`, `axe-core` (runs in jsdom), `drizzle-kit`, `tsx`, `sharp`, `sharp-ico`, `marked`, `dompurify`, `prettier` (`@playwright/test` is installed in Task 22, the task that owns the capture tooling). Write `vitest.config.ts` (environment `jsdom`, setupFiles `tests/setup.ts`, include `tests/**/*.test.{ts,tsx}`, exclude `tests/e2e/**`) and `.nvmrc` containing `26`. Record the resolved versions of `next`, `react`, `typescript`, `vitest` in the task report (`pnpm list --depth 0`).

- [ ] **Step 3: Write CI** — `.github/workflows/ci.yml`: on `push` to `main` and `pull_request`; steps: checkout (`actions/checkout@v6` with `fetch-depth: 0`), `pnpm/action-setup@v4` with version `9.15.9`, `setup-node@v4` node `26` with pnpm cache, secret scanning via the **OSS gitleaks binary** (not `gitleaks-action` — the action needs `GITLEAKS_LICENSE` for organization repos and runs on removed Node 20): download the pinned release `gitleaks 8.15.3` linux x64 tarball, `chmod +x gitleaks`, then on pull_request `./gitleaks git --redact --no-banner --log-opts="origin/main.."` and on push to `main` `./gitleaks git --redact --no-banner` (`SPEC-BE.md` §14; no licence, no secret); then `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`. No secrets in the workflow.

- [ ] **Step 4: Install and verify green**

```bash
pnpm install
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```
Expected: all four exit 0; `pnpm test` reports "no test files found" as a passing empty run (`--passWithNoTests` set in `vitest.config.ts`).

- [ ] **Step 5: Commit**

```bash
git add package.json pnpm-lock.yaml tsconfig.json next.config.ts postcss.config.mjs eslint.config.mjs .prettierrc.json .prettierignore vitest.config.ts .nvmrc src tests .github
git commit -m "chore: scaffold Next.js 15 toolchain (vitest, strict TS, CI)"
```

### Task 2: Gate G1 — Analyst key liveness and receipt

**Files:**
- Create: `evidence/day-1/g1-analyst-key.json`

**Interfaces:**
- Consumes: `COINGECKO_API_KEY` from the secret env (already provisioned per conventions).
- Produces: nothing downstream reads this file; it is the G1 receipt.

- [ ] **Step 1: Run the key check and record the sanitized receipt** (SPEC §3.1 G1 pass criterion: "key receipt recorded before build")

```bash
mkdir -p evidence/day-1
curl -s -H "x-cg-pro-api-key: $(grep '^COINGECKO' ~/Documents/secret/claimflow/.env | cut -d= -f2)" \
  https://pro-api.coingecko.com/api/v3/key \
| jq '{checkedAt: (now | todate), plan, rate_limit_request_per_minute, monthly_call_credit, current_remaining_monthly_calls}' \
| tee evidence/day-1/g1-analyst-key.json
```
Expected output: HTTP 200 with `rate_limit_request_per_minute` ≥ 500 and `monthly_call_credit` ≥ 500,000 — the Analyst entitlements. The `plan` field is a free-form string (CoinGecko's own OpenAPI example reads `"Other"`); gate on the entitlement fields, not the plan string. The key itself never appears in output.

- [ ] **Step 2: Fail action.** If the call 401s, or the entitlements fall short (rate limit < 500 or monthly credit < 500,000): stop — "no build without confirmed access" (SPEC §3.1). Report BLOCKED; the controller holds the lane for RECTOR. *(Controller ruling, 2026-12-04: the original `plan == "analyst"` string check was a wrong serialization assumption — the key returns `"plan": "Other"` with full Analyst entitlements; see the lane ledger and `evidence/day-1/g1-analyst-key.json`.)*

- [ ] **Step 3: Commit**

```bash
git add evidence/day-1/g1-analyst-key.json && git commit -m "chore(gates): record G1 Analyst key receipt"
```

### Task 3: Gate G2 — Live endpoint schema capture (the five core zod schemas)

**Files:**
- Create: `src/lib/cg/schemas.ts` (schemas for `/rwas/list`, `/rwas/{id}`, `/coins/markets`, `/coins/{id}/market_chart`, `/rwas/{id}/tickers`), `scripts/gate-schema-capture.ts`, `evidence/day-1/g2-schema-capture.json`
- Test: `tests/unit/cg-schemas.test.ts`

**Interfaces:**
- Produces (consumed by Tasks 5, 8, 24, 25): zod schemas exported as `RwaListSchema`, `RwaDetailSchema`, `CoinsMarketsSchema`, `MarketChartSchema`, `RwasTickersSchema`, each `z.infer` types `RwaList`, `RwaDetail`, `MarketRow[]`, `MarketChart`, `TickerPage`, plus `export type Ticker = z.infer<typeof TickerSchema>` — the ticker item schema is split out of `TickerPage` so later tasks consume `Ticker` directly. Load-bearing fields exactly per `SPEC-BE.md` §4.1: `RwaDetail` requires `tokens[].id`, `tokens[].platforms` (record network→address), `tokens[].issuer_details.{id,name}`; `MarketRow` requires `id`, `current_price`, `total_volume`, `last_updated`; `MarketChart` requires `prices`, `market_caps`, `total_volumes`; `TickerPage` requires per-ticker `coin_id`, `converted_last.usd`, `converted_volume.usd`, `bid_ask_spread_percentage`, `last_traded_at`, `last_fetch_at`, `is_anomaly`, `is_stale`, `market` (depth fields optional). *(Controller correction, 2026-12-04: `trust_score` was removed from this list — the `/rwas/{id}/tickers` endpoint does not send it (live capture hard-stop), CoinGecko's OpenAPI defines it only on the sibling `/coins/{id}/tickers` model, and no consumer exists (SPEC-BE §4.1 does not list it).)* Built with `z.looseObject({…})` so unknown extra fields pass through (Zod 4 — `.passthrough()` is deprecated), missing/mistyped load-bearing fields throw.

- [ ] **Step 1: Write the failing test** — `tests/unit/cg-schemas.test.ts` iterates the five fixture files under `fixtures/cg/` (`rwas-list.json`, `rwas-detail.json`, `coins-markets.json`, `market-chart.json`, `rwas-tickers.json`), asserting `Schema.parse(JSON.parse(...))` succeeds and the `_meta` header of every fixture carries the label `synthetic-data: recorded sanitized fixture; never presented as observed market data` (SPEC §13.3). Named tests: `rwas list fixture parses`, `rwa detail fixture parses with issuer_details and platforms`, `markets fixture parses with current_price total_volume last_updated`, `market chart fixture parses with prices`, `tickers fixture parses with venue floor fields`.

- [ ] **Step 2: Run the test to verify it fails** — `pnpm test tests/unit/cg-schemas.test.ts`. Expected: FAIL — fixture files do not exist.

- [ ] **Step 3: Write the schemas** — `src/lib/cg/schemas.ts` with exactly the Interfaces above.

- [ ] **Step 4: Capture live schemas** (≥3 s spacing between calls, well under the 20 req/min ceiling)

```bash
pnpm tsx scripts/gate-schema-capture.ts
```
The script: loads `COINGECKO_API_KEY` via `requireEnv`, calls the five endpoints in order (`/rwas/list?asset_type=stock`, `/rwas/{id}` with `tokens=true&tokenized_market_data=true` for the capture id — pinned rule: the first id in the list whose `asset_type` is `stock`, alphabetical; `/coins/markets?vs_currency=usd&ids=<coinId>` and `/coins/{id}/market_chart?vs_currency=usd&days=7&interval=hourly` take the **coin id** resolved from the capture RWA's `tokens[].id` (alphabetical first token) — each `tokens.id` is also a coin id per SPEC-BE §4.1, and the literal RWA id returns `[]`/404 on these two endpoints; hard-stop if markets returns zero rows; `/rwas/{id}/tickers?depth=true&dex_pair_format=symbol` takes the RWA id), validates each response with its schema (a validation failure is a hard stop, never "captured anyway"), writes each sanitized fixture with the `_meta` header, and writes `evidence/day-1/g2-schema-capture.json`: `{ endpoint: { ok, fieldCount, capturedAt, responseHash } }` (no raw payloads in evidence). *(Controller correction, 2026-12-04: the coin-id parameter semantics above replace the earlier ambiguous `<id>` reading — live capture confirmed.)*

- [ ] **Step 5: Run the test to verify it passes** — `pnpm test tests/unit/cg-schemas.test.ts`. Expected: PASS, 5 tests. **Fail action (G2):** "Stop-and-fix; endpoint substitutions are not allowed" — report BLOCKED.

- [ ] **Step 6: Commit**

```bash
git add src/lib/cg/schemas.ts scripts/gate-schema-capture.ts fixtures/cg tests/unit/cg-schemas.test.ts evidence/day-1/g2-schema-capture.json
git commit -m "feat(gates): capture G2 live CoinGecko schemas as sanitized fixtures"
```

### Task 4: Bucket math module (base hour, complete buckets)

**Files:**
- Create: `src/lib/formula/path.ts`
- Test: `tests/unit/formula-path.test.ts`

**Interfaces:**
- Produces (consumed by Tasks 10, 12, 13, 24): `HOUR_MS = 3_600_000`; `type PricePoint = { coinId: string; bucketMs: number; priceUsd: number; sourceHash: string }`; `bucketOf(tsMs: number): number` (floor to UTC hour); `buildBuckets(perIssuer: ReadonlyMap<string, PricePoint[]>): BucketSeries` where `type BucketSeries = { baseHour: number | null; complete: Bucket[]; incompleteCount: number }` and `type Bucket = { bucketMs: number; prices: ReadonlyMap<string, number> }`; `selectBaseHour(series: BucketSeries): number | null` (the earliest complete bucket — every-issuer-valid by construction); `completeBucketCount(series: BucketSeries): number`.

- [ ] **Step 1: Write the failing tests** — `tests/unit/formula-path.test.ts` with the named tests and assertions: `bucketOf floors to the UTC hour` (`bucketOf(1_700_000_065_000)` equals `1_699_999_200_000`; assert the result satisfies `result % HOUR_MS === 0`); `missing bucket is excluded never interpolated` (issuer B missing one hour ⇒ that bucket absent from `complete`, `incompleteCount` is 1, no invented price anywhere); `base hour is the earliest complete bucket`; `under 100 complete buckets is INSUFFICIENT_DATA count` (`completeBucketCount` on a 99-bucket series returns 99 — the gate test in Task 24 asserts the threshold); `prices keep full precision` (no rounding of `priceUsd`).

- [ ] **Step 2: Run to verify red** — `pnpm test tests/unit/formula-path.test.ts`. Expected: FAIL (module missing).

- [ ] **Step 3: Implement `src/lib/formula/path.ts`** — pure functions, no I/O, 2-space indent.

- [ ] **Step 4: Run to verify green** — `pnpm test tests/unit/formula-path.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/formula/path.ts tests/unit/formula-path.test.ts
git commit -m "feat(formula): hourly bucket construction and base-hour selection"
```

### Task 5: Gate G3 dossier — computed cohort selection (§3.4) + G8 budget projection

**Files:**
- Create: `src/lib/cohort/select.ts`, `src/lib/cohort/venues.ts`, `src/lib/cohort/freeze.ts`, `src/lib/budget/projection.ts`, `scripts/gate-select-dossier.ts`, `scripts/gate-budget-projection.ts`, `evidence/day-1/g3-dossier.json`, `evidence/day-1/g3-dossier.md`, `evidence/day-1/g8-budget-projection.json`
- Test: `tests/unit/cohort-select.test.ts`, `tests/unit/cohort-freeze.test.ts`, `tests/unit/budget-projection.test.ts`, `tests/unit/venues.test.ts`

**Interfaces:**
- Consumes: `RwaListSchema`/`RwaDetailSchema`/`CoinsMarketsSchema`/`RwasTickersSchema` (Task 3).
- Produces (consumed by Tasks 23–26 and 12): `type CandidateDossier = { rwaId: string; symbol: string; name: string; issuerCount: number; solanaIssuerCount: number; aggregateQualifiedVolumeUsd: number; targetIssuerId: string | null; eligible: boolean; reason?: string; issuers: { issuerId: string; name: string; coinId: string; solanaAddress: string | null; qualifiedVolumeUsd: number; floorsPassed: boolean }[] }`; `buildDossier(rwaId, deps: { detail: (id: string) => Promise<RwaDetail>; markets: (ids: string[]) => Promise<MarketRow[]>; tickers: (rwaId: string) => Promise<TickerPage> }): Promise<CandidateDossier>` implementing §3.4 steps 2–6 (group by `issuer_details.id`; one token per issuer = highest fresh `total_volume`, ties by `coinId` ascending; Solana deployment check; venue floors from `src/lib/cohort/venues.ts` — created here: `VENUE_FLOORS = { minVolumeUsd: 10_000, maxSpreadPct: 2, maxTradeAgeMin: 15, maxFetchAgeMin: 5 }`, `qualifiedVolume(tickers: Ticker[], completedAt: Date): number`, and `classifyVenue(ticker: Ticker, completedAt: Date): { qualified: boolean; reason?: "LOW_LIQUIDITY" | "WIDE_SPREAD" | "STALE_VENUE" }` (floors exactly per Global Constraints; `is_stale`/`is_anomaly` tickers excluded from venue evidence)); `rankCandidates(dossiers: CandidateDossier[]): CandidateDossier[]` (eligible first, then aggregate qualified 24 h USD volume descending, ties by `rwaId` ascending — deterministic). In `freeze.ts` (ADR-007): `FORMULA_VERSION = "return-path-v1"`; `type FrozenCohort = { canonicalId: string; targetIssuerId: string; issuerIds: string[]; baseHour: number; formulaVersion: string; cohortHash: string }`; `freezeCohort(input: { canonicalId: string; targetIssuerId: string; issuerIds: string[]; baseHour: number; formulaVersion?: string }): FrozenCohort` — `cohortHash = sha256(stableStringify({ issuerIds: sorted, targetIssuerId, baseHour, formulaVersion }))` written before any calculation. And `projectBudget(members: number, perEvalCalls: number, cyclesPerDay: number, days: number, contingency: number): { perCycle: number; raw14d: number; withContingency: number }`.

- [ ] **Step 1: Write the failing tests** — `tests/unit/cohort-select.test.ts` with synthetic fixture objects: `duplicate issuer token ids are rejected pre-cohort` (two tokens with the same `issuer_details.id` and same `coinId` ⇒ dossier ineligible, reason recorded); `one token per issuer by highest fresh volume ties by coinId ascending`; `fewer than four issuers is ineligible`; `no solana-deployed target is ineligible with SOLANA_TARGET_REQUIRED`; `ranking is deterministic and volume-descending`. `tests/unit/venues.test.ts`: `volume below floor is LOW_LIQUIDITY` (converted_volume 9,999 ⇒ not qualified, reason `LOW_LIQUIDITY`); `spread above 2 percent is WIDE_SPREAD`; `last_traded_at older than 15 minutes is STALE_VENUE`; `is_stale and is_anomaly tickers are always excluded`. `tests/unit/cohort-freeze.test.ts`: `cohort hash is stable for the same inputs`; `membership base hour or formula version change yields a new hash`; `issuer ids are sorted before hashing`. `tests/unit/budget-projection.test.ts`: `known answer` — `projectBudget(3, 25, 24, 14, 0.5)` equals `{ perCycle: 75, raw14d: 25200, withContingency: 37800 }`.

- [ ] **Step 2: Run to verify red** — `pnpm test tests/unit/cohort-select.test.ts tests/unit/cohort-freeze.test.ts tests/unit/venues.test.ts tests/unit/budget-projection.test.ts`. Expected: FAIL (modules missing).

- [ ] **Step 3: Implement** `src/lib/cohort/select.ts`, `src/lib/cohort/venues.ts`, `src/lib/cohort/freeze.ts`, and `src/lib/budget/projection.ts`.

- [ ] **Step 4: Run to verify green** — `pnpm test tests/unit/cohort-select.test.ts tests/unit/cohort-freeze.test.ts tests/unit/venues.test.ts tests/unit/budget-projection.test.ts`. Expected: PASS.

- [ ] **Step 5: Run the live gates.** `scripts/gate-select-dossier.ts`: fetch `/rwas/list` (filter `asset_type` to `stock|commodity|etf`), fetch `/rwas/{id}?tokens=true&tokenized_market_data=true` per candidate with ≥3 s spacing, pre-filter to candidates with ≥4 issuers having ≥1 `solana` platform address, fetch `/coins/markets` in ≤250-id batches and `/rwas/{id}/tickers` only for those shortlisted candidates (bounds the call cost), emit `evidence/day-1/g3-dossier.json` (all candidates) + `g3-dossier.md` (the ranked eligible shortlist with per-issuer floors, network addresses, projected budget per member). `scripts/gate-budget-projection.ts`: reads `evidence/day-1/g1-analyst-key.json`, asserts `withContingency: 37800 < 60000` (G8 pass criterion) and `37800 ≤ 0.08 × monthly_call_credit`, writes `g8-budget-projection.json`. Pass criterion (G3 precondition): the dossier lists ≥ 3 eligible candidates. **Fail actions:** G8 fail ⇒ "Reduce cadence or K, not gates" — BLOCKED to RECTOR; fewer than 3 eligible candidates ⇒ G3's "stop and re-rank" — BLOCKED to RECTOR.

- [ ] **Step 6: Commit**

```bash
git add src/lib/cohort src/lib/budget scripts/gate-select-dossier.ts scripts/gate-budget-projection.ts tests/unit/cohort-select.test.ts tests/unit/cohort-freeze.test.ts tests/unit/venues.test.ts tests/unit/budget-projection.test.ts evidence/day-1
git commit -m "feat(gates): G3 cohort dossier, cohort freeze, G8 budget projection"
```


## Phase 1 — Server core (SPEC-BE)

Contracts, data, providers, pipeline, evidence, jobs, APIs — fixtures and memory repositories only, no RECTOR input.

### Task 6: Shared contracts — env, status taxonomy, formatters

**Files:**
- Create: `src/lib/env.ts`, `src/lib/status.ts`, `src/lib/format.ts`, `src/config/watchlist.ts`
- Test: `tests/unit/env.test.ts`, `tests/unit/status.test.ts`, `tests/unit/format.test.ts`

**Interfaces:**
- Produces (consumed by nearly every later task): in `src/lib/env.ts` — `requireEnv(name: string): string` (throws `MissingEnvError` naming the variable; reads only server-side process.env) and `optionalEnv(name: string): string | undefined`. In `src/config/watchlist.ts` — `type WatchlistConfig = { members: { slot: 1 | 2 | 3; rwaId: string }[]; degraded: boolean }`; `watchlistConfig(): WatchlistConfig` reading `WATCHLIST_1_ID..WATCHLIST_3_ID` (`degraded: true` when fewer than 3 are set — fail-closed to single-RWA monitoring per `.env.example`). In `src/lib/status.ts` — `STATUS_VALUES` (exactly the 18 §9.2 values: `VERIFIED, SOLANA_TARGET_REQUIRED, INSUFFICIENT_DATA, INSUFFICIENT_QUOTE_AMOUNT, STALE, STALE_CACHE, LOW_LIQUIDITY, WIDE_SPREAD, STRUCTURAL_BREAK, CORPORATE_ACTION_PENDING, UNIT_UNVERIFIED, NO_ROUTE, CROSS_CHECK_FAILED, RATE_LIMITED, UPSTREAM_UNAVAILABLE, SCHEMA_DRIFT, COINGECKO_REQUIRED, NO_CLAIM`), `type Status`, `type WatchlistRowStatus = "monitoring" | "no-claim" | "claim-detected" | "blocked"`, `watchlistRowStatus(s: Status): WatchlistRowStatus` (`VERIFIED` → `claim-detected`, `NO_CLAIM` → `no-claim`, everything else → `blocked`; `monitoring` is set only by the scheduler while a run is in flight), `statusMessage(s: Status): string` (user-visible copy per §9.2/§5 — `STALE`'s message states that persistence pauses and re-entry requires a new `cohortHash`), plus `type WatchlistRow = { rwaId: string; slot: 1 | 2 | 3; status: WatchlistRowStatus; blockedReason?: Status | "CYCLE_BUDGET_REACHED"; lastCycleAt?: string; candidateZ?: number }`, `publicationBehavior(s: Status): "publish" | "suppress" | "stop-all"` (`VERIFIED` → publish; `COINGECKO_REQUIRED`, `SCHEMA_DRIFT`, `RATE_LIMITED`, `UPSTREAM_UNAVAILABLE` → stop-all; the rest → suppress). In `src/lib/format.ts` — `formatPct(fraction: number): string` (2 dp, e.g. `formatPct(0.012345) === "1.23%"`), `formatRobustScore(z: number): string` (1 dp, e.g. `formatRobustScore(3.26) === "3.3"`), `formatUsd(v: number): string` (24 h USD), `formatAge(fromIso: string, toIso: string): string` ("23 min ago").

- [ ] **Step 1: Write the failing tests** — `tests/unit/status.test.ts`: `status values are exactly the closed taxonomy` (deep-equals the 18-value array above); `watchlist row mapping` (`VERIFIED`→`claim-detected`, `NO_CLAIM`→`no-claim`, `SOLANA_TARGET_REQUIRED`→`blocked`, `COINGECKO_REQUIRED`→`blocked`); `every status has a non-empty message` (all 18 mapped, none undefined). `tests/unit/format.test.ts`: the three exact assertions in the Interfaces block + `formatAge(23 minutes) is "23 min ago"`. `tests/unit/env.test.ts`: `missing variable throws MissingEnvError naming it`; `watchlist config fails closed to degraded` (unset env ⇒ `degraded: true`, zero members).

- [ ] **Step 2: Verify red** — `pnpm test tests/unit/env.test.ts tests/unit/status.test.ts tests/unit/format.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement the four modules.**

- [ ] **Step 4: Verify green** — all three files PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/env.ts src/lib/status.ts src/lib/format.ts src/config/watchlist.ts tests/unit
git commit -m "feat(contracts): closed status taxonomy, env access, watchlist config, formatters"
```

### Task 7: Data model, repositories, lease single-flight, migrations

**Files:**
- Create: `src/lib/db/schema.ts`, `src/lib/db/index.ts`, `src/lib/repositories/types.ts`, `src/lib/repositories/memory.ts`, `src/lib/repositories/drizzle.ts`, `drizzle.config.ts`
- Test: `tests/unit/repositories.test.ts`

**Interfaces:**
- Produces (consumed by Tasks 8–17): Drizzle tables for every `SPEC-BE.md` §7 entity — `canonical_rwas`, `watchlist_entries` (`rwaId`, `slot`, `cohortHash?`, `status` ∈ row enum, `blockedReason?`, `lastCycleAt?`, `updatedAt`), `issuers` (+ `brandColor`, `darkBrandColor` for embed theming), `issuer_tokens`, `corporate_action_checks`, `cohorts` (`canonicalId`, `issuerTokenIds`, `cohortHash`, `baseHour`, `formulaVersion`, `createdAt`, `completeBucketCount`), `source_calls`, `price_points`, `path_points`, `quote_checks`, `mint_checks`, `claims`, `publications`, `editions`, `claim_editions`, `audit_events` (append-only: no update/delete API), `provider_cache` (`key`, `payload` jsonb, `fetchedAt`, `asOf`, `cacheStatus`, `responseHash`), `usage_events` (`cycleId`, `rwaId?`, `provider`, `endpoint`, `ok`, `at`), `originality_scores`, `evidence_bundles` (`claimId`, `bundleJson` jsonb, `bundleHash`, `previousBundleHash`, `createdAt`), and `singleflight_leases` (`key` PK, `holder` uuid, `expiresAt`). Repository interfaces in `src/lib/repositories/types.ts` — every repository type is exported and spelled out: `export type NeonDB = NodePgDatabase<typeof schema>`; `createRepos(kind: "memory" | "drizzle", db?: NeonDB): Repos` where `export type Repos = { watchlist: WatchlistRepo; cohorts: CohortRepo; claims: ClaimRepo; publications: PublicationRepo; editions: EditionRepo; audits: AuditRepo; cache: CacheRepo; usage: UsageRepo; sourceCalls: SourceCallRepo; evidence: EvidenceRepo; paths: PathsRepo }` with `export type CacheRepo = { get(key): Promise<CacheEntry | null>; put(entry): Promise<void> }`, `UsageRepo = { count(args): Promise<void>; since(cycleId): Promise<UsageRow[]> }`, `SourceCallRepo = { append(call): Promise<void>; nonPublicationOlderThan(days): Promise<SourceCall[]> }`, `PathsRepo = { append(snapshot: PersistenceSnapshot): Promise<void>; last(n: number, cohortHash: string): Promise<PersistenceSnapshot[]> }`, `WatchlistRepo = { upsert(entry): Promise<void>; all(): Promise<WatchlistRow[]>; setStatus(rwaId: string, status: WatchlistRowStatus, blockedReason?: WatchlistRow["blockedReason"], at?: string): Promise<void> }`, plus `audits.append(event)`, `claims.insert(candidate)`, `claims.byId(claimId)`, `evidence.put(bundle)` / `evidence.getByClaimId(claimId)`; and `export type Publication = typeof publications.$inferSelect` (the return type `publishClaim`/`PublishPort` reference). Single-flight in `drizzle.ts`: `withLease<T>(db: NeonDB, key: string, ttlMs: number, fn: () => Promise<T>): Promise<T>` — a **TTL lease row, not `pg_advisory_lock`**: session-scoped advisory locks break under Neon's PgBouncer transaction pooling (the unlock can land on a different session) and hold a connection open across the evaluation's HTTP calls. Claim = atomic `INSERT … ON CONFLICT (key) DO UPDATE SET holder, expiresAt = now() + ttl WHERE singleflight_leases.expiresAt < now() RETURNING`; no row returned ⇒ a live lease exists → poll every 2 s up to `maxWaitMs = 60_000`, then `SingleFlightBusyError`; on completion/failure delete the row where `holder` matches; **the holder renews the lease at TTL/2 while `fn` runs** (`UPDATE … SET expiresAt WHERE key = $1 AND holder = $2`), so a worst-case retry schedule (long `Retry-After` backoffs) cannot outlive the 10-minute TTL; a crashed holder's lease still self-heals at expiry. The memory repos implement the identical contract with an in-process mutex so the contract test runs the same.

- [ ] **Step 1: Write the failing contract tests** — `tests/unit/repositories.test.ts` runs one suite against `createRepos("memory")`: `watchlist row is fail-closed` (upsert with no status is rejected at the type/boundary — a row always carries an exact state); `claim insert and byId round-trip`; `cache put get honors fetchedAt`; `audit append is append-only` (no update method exists — assert `typeof (repos.audits as Record<string, unknown>).update === "undefined"`); `lease serializes concurrent critical sections` (two concurrent `withLease` calls over a shared counter yield sequential increments); `expired lease is taken over` (holder A never releases; after TTL the next claim succeeds); `long-running holder renews its lease`; `wait gives up after maxWaitMs` (60 s, then `SingleFlightBusyError`); `holder mismatch never deletes another holder's lease`.

- [ ] **Step 2: Run to verify red** — `pnpm test tests/unit/repositories.test.ts`. Expected: FAIL (schema and repositories missing).
- [ ] **Step 3: Implement** `src/lib/db/schema.ts`, `src/lib/db/index.ts`, `src/lib/repositories/types.ts`, `src/lib/repositories/memory.ts`, `src/lib/repositories/drizzle.ts` (schema + both repo kinds + the lease).
- [ ] **Step 4: Run to verify green** — `pnpm test tests/unit/repositories.test.ts`. Expected: PASS.

- [ ] **Step 5: Write `drizzle.config.ts`** (schema `src/lib/db/schema.ts`, out `drizzle/`, `dbCredentials.url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL`) and generate + apply the migration against the Neon development branch. **Live-service exception:** this migrate is the one non-gate step that touches a live service (the Neon development branch) — the implementer addendum's Day-1-gate rule is explicitly waived for it:

```bash
pnpm drizzle-kit generate --name init
pnpm drizzle-kit migrate
```
Expected: `drizzle/0000_init.sql` written; migrate exits 0. CI never migrates (no live service).

- [ ] **Step 6: Commit**

```bash
git add src/lib/db src/lib/repositories drizzle drizzle.config.ts tests/unit/repositories.test.ts
git commit -m "feat(db): drizzle schema, memory+drizzle repositories, lease single-flight"
```

### Task 8: CoinGecko client — cache, retry, budget hooks, onchain schemas

**Files:**
- Create: `src/lib/cg/cache-policy.ts`, `src/lib/cg/client.ts`, `src/lib/cg/schemas-onchain.ts`
- Test: `tests/unit/cg-client.test.ts`, `tests/unit/cg-schemas-onchain.test.ts`

**Interfaces:**
- Consumes: Task 3 schemas; `CacheRepo` (Task 7).
- Produces (consumed by Tasks 12, 14–16): `CACHE_TTL_MS` per §4.3 (`rwasList: 24h, cohortDetail: 6h, coinsMarkets: 75s (60–90s band, pinned 75), marketChart: 15min, tickers: 60s, onchainPoolInfo: 5min, onchainTrades: 60s, key: 15min`); `class RateLimiter` (20/min sustained, 200/min burst, ≤ 4 concurrent — semaphore + sliding window); `type CacheMeta = { fetchedAt: string; asOf: string; cacheStatus: "LIVE" | "CACHED" | "STALE_CACHE"; responseHash: string }`; `type Cached<T> = { data: T; meta: CacheMeta }`; `class SchemaDriftError extends Error { endpoint: string; field: string }`; `class UpstreamError extends Error { httpStatus: number; kind: "RATE_LIMITED" | "UPSTREAM_UNAVAILABLE" | "CONFIG"; requestId?: string }`; `class CoinGeckoClient` with constructor `{ apiKey, baseUrl = "https://pro-api.coingecko.com/api/v3", limiter, cache, usage, fetchImpl? }` — `usage` is the minimal port `{ count(provider: string, endpoint: string, ok: boolean): void }` (Task 9's `UsageRecorder` satisfies it; no ordering dependency), and methods each returning `Cached<T>`: `rwaList()`, `rwaDetail(id)`, `markets(ids)`, `marketChart(coinId, days = 7)`, `tickers(rwaId, page?)`, `onchainPools(address)`, `onchainInfo(address)`, `onchainTrades(address)`, `key()`. Onchain zod schemas in `schemas-onchain.ts` per §4.1 verified fields: pools (`address`, `reserve_in_usd`, `volume_usd`, `transactions`, `pool_created_at`), info (`decimals`, `coingecko_coin_id`, `holders.count`, `mint_authority`, `freeze_authority`, `gt_verified`), trades (`block_timestamp`, `tx_hash`, `price_from_in_usd`, `price_to_in_usd`, `is_anomalous`), key (`rate_limit_request_per_minute`, `monthly_call_credit`, `current_total_monthly_calls`, `current_remaining_monthly_calls`).

- [ ] **Step 1: Write the failing tests.** `tests/unit/cg-client.test.ts` (fetchImpl injected, cache = memory repos): `second call within ttl is CACHED with no network call` (spy count 1, `meta.cacheStatus === "CACHED"`); `fetch failure with stale cache returns STALE_CACHE`; `429 retries with backoff up to three attempts then throws RATE_LIMITED` (fake timers); `5xx exhausts retry budget then throws UPSTREAM_UNAVAILABLE`; `400 401 403 and 1020 are never retried` (table: each throws `UpstreamError kind "CONFIG"` with exactly 1 fetch); `errors count toward the budget` (`usage.count` called on failure too); `missing load-bearing field throws SchemaDriftError with endpoint and field`; `concurrency never exceeds four` (tracked by the limiter's in-flight counter with 10 parallel fake calls). `tests/unit/cg-schemas-onchain.test.ts`: parse inline synthetic onchain objects written in the test (the live-shape fixtures are recorded at Task 26, whose gate step re-parses them with these schemas) — `pool info and trades schemas parse synthetic shapes` (a pool with `reserve_in_usd`/`volume_usd`, an info with `decimals`/`holders.count`/`mint_authority`, a trade with `block_timestamp`/`tx_hash`/`is_anomalous`); a missing `decimals` in info throws.

- [ ] **Step 2: Verify red** — expected FAIL (client missing; `schemas-onchain.ts` missing ⇒ the schema test fails first).

- [ ] **Step 3: Implement** client + limiter + TTL map + onchain schemas. Cache semantics: within TTL → serve cached (`CACHED`); beyond TTL → refetch, on success `LIVE`, on failure serve cached marked `STALE_CACHE`. Every cache entry stores `fetchedAt`, `asOf`, `responseHash`.

- [ ] **Step 4: Verify green** — both files PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/cg tests/unit/cg-client.test.ts tests/unit/cg-schemas-onchain.test.ts
git commit -m "feat(cg): rate-limited cached client with retry policy and onchain schemas"
```

### Task 9: Usage service — per-member and per-cycle budget circuit breaker

**Files:**
- Create: `src/lib/budget/usage.ts`, `src/lib/cg/source-call.ts`
- Test: `tests/unit/usage.test.ts`

**Interfaces:**
- Consumes: `UsageRepo`, `SourceCallRepo` (Task 7); `projectBudget` (Task 5).
- Produces (consumed by Tasks 12, 14–16; implements the minimal `{ count }` port Task 8 injects): `class UsageRecorder` — constructor `(repo: UsageRepo, opts: { perMember?: 25; perCycle?: 75 })`; `startCycle(cycleId: string)`, `startMember(rwaId: string)`, `count(provider: string, endpoint: string, ok: boolean)`, `memberCount(rwaId: string): number`, `cycleCount(): number`, `breakerOpen(): boolean` (true when the 14-day projection ≥ 60,000 or `/key` remaining < projected need), `projection(): { perCycle: number; raw14d: number; withContingency: number }`; `class BudgetExceededError extends Error { scope: "member" | "cycle" }` thrown by `count` when a ceiling would be crossed. `recordSourceCall(repo, entry: Omit<SourceCall, "id">)` (sanitized params — auth headers and query credentials redacted; §4.5 fields exactly).

- [ ] **Step 1: Write the failing tests** — `25 calls per member ceiling throws BudgetExceededError scope member`; `cycle ceiling of 75 throws scope cycle`; `skipped member is never partially evaluated` (after the throw, `memberCount` shows the calls made and the caller records a skip — pipeline contract tested in Task 12); `breaker opens at 60000 projection`; `errors increment usage` (`count(provider, endpoint, false)` raises the same counters); `projection matches known answer` (3 members × 25 × 24 × 14 → 75 / 25200 / 37800).

- [ ] **Step 2: Run to verify red** — `pnpm test tests/unit/usage.test.ts`. Expected: FAIL (modules or components missing).
- [ ] **Step 3: Implement** the modules/components per the Interfaces block.
- [ ] **Step 4: Run to verify green** — `pnpm test tests/unit/usage.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/budget/usage.ts src/lib/cg/source-call.ts tests/unit/usage.test.ts
git commit -m "feat(budget): usage recorder with member and cycle circuit breakers"
```

### Task 10: Formula module — median, robust score, persistence, evidence grade

**Files:**
- Create: `src/lib/formula/constants.ts`, `src/lib/formula/median.ts`, `src/lib/formula/score.ts`, `src/lib/formula/grade.ts`
- Test: `tests/unit/formula-median.test.ts`, `tests/unit/formula-score.test.ts`, `tests/unit/formula-grade.test.ts`, `tests/unit/formula-property.test.ts`

**Interfaces:**
- Consumes: `BucketSeries` (Task 4).
- Produces (consumed by Tasks 12–14): `EPSILON = 0.0001`, `MAD_SCALE = 1.4826`, `Z_GATE = 3`, `EXCESS_GATE = 0.0025`, `MIN_BUCKETS = 100`, `GRADE_A_BUCKETS = 144` in `constants.ts`. `median(xs: number[]): number` (even n → mean of the two middle values; empty → `NaN` never returned — throws on empty). `cumulativeReturns(series: BucketSeries): Map<string, { bucketMs: number; r: number }[]>` (`R_i(b) = P_i(b)/P_i(b0) − 1`). `divergenceAgainstPeers(returns: Map<string, …>, targetIssuerId: string): { bucketMs: number; peerMedian: number; divergence: number }[]` (`M_-i(b)` leave-one-out median, `D_i(b) = R_i(b) − M_-i(b)`). In `score.ts`: `robustBaseline(divergences: number[]): { m: number; s: number }` (`m = median(D)`, `s = median(|D − m|)`); `robustScore(d: number, m: number, s: number, epsilon = EPSILON): number` (`(d − m)/(1.4826·s + ε)`); `excessDivergence(d: number, m: number): number` (`|d − m|`); `persistenceStatus(snapshots: { snapshotAt: number; divergence: number; cohortHash: string }[], currentSign: number, minGapMs = 300_000): { count: number; ok: boolean; resetReason?: "MISSING" | "STALE" | "SIGN_CHANGE" | "HASH_CHANGE" }`. In `grade.ts`: `evidenceGrade(input: { completeBuckets: number; issuerCount: number; qualifiedVenueVolumeUsd: number; quoteDifference: number; tolerance: number }): "A" | "B" | null` — A: ≥ 144 buckets, ≥ 5 issuers, ≥ $50,000, `|difference| ≤ 0.0075`; B: ≥ 100, ≥ 4, ≥ $10,000, `|difference| ≤ tolerance`; otherwise null.

- [ ] **Step 1: Write the failing known-answer tests (§13.1)** — median of `[0.01, 0.03, 0.02]` equals `0.02`; `leave-one-out median excludes the target` (changing the target's own value never changes `peerMedian`); `constant divergence scores zero via the epsilon floor` (`robustScore(d, d, 0)` equals `0`, no NaN/Infinity); `divergence is target minus peers`; `sign change resets persistence`; `cohort hash change resets persistence`; `stale snapshot resets persistence`; `three same-sign snapshots five minutes apart on one hash pass` (`ok: true, count: 3`; two snapshots 4 min apart ⇒ `ok: false`); `grade A requires 144 buckets five issuers fifty thousand and 075 percent`; `grade B boundaries` (100/4/$10k/within tolerance); `no grade when quote difference exceeds tolerance` (null).

- [ ] **Step 2: Write the failing property tests (§13.2)** — fast-check: `median is order-independent` (shuffled arrays, same median); `no NaN or Infinity reaches serialization` (arbitrary finite arrays through the full pipeline of `robustBaseline`+`robustScore`); `timestamps never move backward within a run` (arbitrary snapshot sequences through `persistenceStatus` keep non-decreasing `snapshotAt` in the output contract).

- [ ] **Step 3: Verify red** — `pnpm test tests/unit/formula-median.test.ts tests/unit/formula-score.test.ts tests/unit/formula-grade.test.ts tests/unit/formula-property.test.ts`. Expected: FAIL.

- [ ] **Step 4: Implement** `src/lib/formula/constants.ts`, `src/lib/formula/median.ts`, `src/lib/formula/score.ts`, `src/lib/formula/grade.ts`.
- [ ] **Step 5: Run to verify green** — `pnpm test tests/unit/formula-median.test.ts tests/unit/formula-score.test.ts tests/unit/formula-grade.test.ts tests/unit/formula-property.test.ts`. Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/lib/formula tests/unit/formula-median.test.ts tests/unit/formula-score.test.ts tests/unit/formula-grade.test.ts tests/unit/formula-property.test.ts
git commit -m "feat(formula): robust score, persistence resets, evidence grade"
```

### Task 11: Jupiter quote-only and Solana read-only contracts (modules)

**Files:**
- Create: `src/lib/jupiter.ts`, `src/lib/solana.ts`
- Test: `tests/unit/jupiter.test.ts`, `tests/unit/solana.test.ts`

**Interfaces:**
- Produces (consumed by Tasks 12 and 26): in `src/lib/jupiter.ts` — `USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"`, `QUOTE_NOTIONAL_USD = 100`; `quoteInputAmount(priceUsd: number, decimals: number): number` (floor of `(100/P)×10^d`; throws `InsufficientQuoteAmountError` when ≤ 0 — never rounded up); `quoteTolerance(spreadFraction: number | null, priceImpact: number): number` (max of 0.01, spread+0.005+|impact|/100); `type QuoteResult = { ok: true; outUsdValue: number; priceImpact: number; feeBps: number; routePlanSummary: string; quoteFetchedAt: string; tolerance: number; difference: number } | { ok: false; status: "NO_ROUTE" | "CROSS_CHECK_FAILED" | "INSUFFICIENT_QUOTE_AMOUNT"; detail: string }`; `fetchQuoteOrder(input: { inputMint: string; priceUsd: number; decimals: number; spreadFraction: number | null; apiKey?: string; fetchImpl?: typeof fetch }): Promise<QuoteResult>` — plain `fetch` to `GET https://api.jup.ag/swap/v2/order` with the optional `x-api-key` header (Swap API V2 — verified 2026-12-04 against developers.jup.ag; never cached). In `src/lib/solana.ts` — `type MintCheck = { mint: string; ownerProgram: string | null; decimals: number | null; supplyRaw: string | null; supplyUi: string | null; accountSlot: number | null; supplySlot: number | null; rpcUrlLabel: string; status: "OK" | "MINT_VERIFICATION_FAILED" | "UNIT_UNVERIFIED"; reason?: string }` (both RPC slots recorded, per SPEC-BE §6); `verifyMint(mint: string, rpcUrl: string, opts?: { fetchImpl?: typeof fetch }): Promise<MintCheck>` (`getAccountInfo` then `getTokenSupply`); `parseScaledUiAmount(accountData: unknown): { multiplier: number; newMultiplier?: number; newMultiplierEffectiveTimestamp?: string } | null` (Token-2022 `ScaledUiAmount` extension; never infers unexposed fields); `assertRpcHostAllowed(rpcUrl: string): { host: string; label: string }` (https-only; the host is the single-element allowlist derived from `SOLANA_RPC_URL`; `label` = `RPC_URL_LABEL` env, falling back to the host string — the documented provider label of SPEC-BE §6, kept distinct from the host).

- [ ] **Step 1: Write the failing tests.** `tests/unit/jupiter.test.ts`: `input amount is floor of 100 over price scaled by decimals` — `quoteInputAmount(150, 2)` equals `66` (100/150×100 = 66.66); `zero or negative input amount is INSUFFICIENT_QUOTE_AMOUNT` (never rounded up); `tolerance is spread plus half a percent plus price impact floored at one percent` — `quoteTolerance(0.004, 0.3)` equals `0.012` (0.004 + 0.005 + 0.003), `quoteTolerance(null, 0)` equals `0.01`; `request carries ExactIn slippageBps 50 USDC output and no taker` (fetch spy asserts the query params and absence of `taker`); `quote beyond tolerance is CROSS_CHECK_FAILED with actual difference`. `tests/unit/solana.test.ts`: `null account is MINT_VERIFICATION_FAILED with slot`; `decimals disagreement is UNIT_UNVERIFIED`; `both rpc slots are recorded`; `scaled UI amount extension is parsed never invented`; `non-https rpc url is rejected` (`assertRpcHostAllowed("http://…")` throws).

- [ ] **Step 2: Run to verify red** — `pnpm test tests/unit/jupiter.test.ts tests/unit/solana.test.ts`. Expected: FAIL (modules missing).
- [ ] **Step 3: Implement** `src/lib/jupiter.ts` and `src/lib/solana.ts` (read-only; `@solana/web3.js` Connection with an injected fetch for tests).
- [ ] **Step 4: Run to verify green** — `pnpm test tests/unit/jupiter.test.ts tests/unit/solana.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/jupiter.ts src/lib/solana.ts tests/unit/jupiter.test.ts tests/unit/solana.test.ts
git commit -m "feat(solana): quote-only Jupiter and read-only Solana verification contracts"
```

### Task 12: Evaluation pipeline — single-flight, gates, status fall-out

**Files:**
- Create: `src/lib/pipeline/evaluate.ts`, `src/lib/pipeline/gates.ts`, `src/lib/pipeline/counterarguments.ts`, `src/lib/persistence/run.ts`, `src/lib/prose/templates.ts` (claim-sentence template only)
- Test: `tests/unit/pipeline.test.ts`

**Interfaces:**
- Consumes: everything from Tasks 4, 5, 6, 8–11.
- Produces (consumed by Tasks 14–15, and the claim payload of Task 16): `type EvalDeps = { db: NeonDB; repos: Repos; client: CoinGeckoClient; fetchQuoteOrder: typeof fetchQuoteOrder; verifyMint: typeof verifyMint; now: () => Date; rpcUrl?: string; jupiterApiKey?: string }`; `evaluateMember(rwaId: string, slot: number, deps: EvalDeps): Promise<EvaluationOutcome>` where `EvaluationOutcome = { rwaId: string; status: Status; claim?: ClaimCandidate; detail?: string; skippedWhole?: boolean }`; `ClaimCandidate` = the §7 `Claim` shape pre-publication (immutable computed fields, `counterarguments: string[]`, **plus `claimSentence: string`** rendered by `renderClaimSentence(claim)` from the template module created here — Task 16's claim payload carries it; Task 30 formalizes the templates with the number-preservation diff test and adds the weekly-note and no-claim renderers). The pinned template: `"At {asOfTime} UTC, {issuerName}'s cumulative path since the shared base hour was {divergencePct} {below|above} the median path of {peerCount} other wrappers for the same {rwaName} — a {robustScore1dp}-robust-sigma departure from its own seven-day divergence pattern. {persistenceCount} fresh snapshots agreed, and an independent $100 Solana quote agreed within tolerance. This is a dislocation to investigate, not a trading instruction."` (every `{…}` substituted from computed JSON via `formatPct`/`formatRobustScore`; `PROHIBITED_TERMS` exported here). Flow pinned in order: budget reserve → freshness (`last_updated` > 15 min ⇒ `STALE`, persistence pause) → cohort resolve (frozen cohort from `cohorts` repo; discovery job owns refresh; a candidate whose `termsReviewStatus` is not `approved` is excluded before freeze per §7.1) → chart fetch + `buildBuckets` → < 100 complete ⇒ `INSUFFICIENT_DATA` → formula (Task 10) → venue classification (`LOW_LIQUIDITY`/`WIDE_SPREAD`) → corporate action (`CORPORATE_ACTION_PENDING`: activation ≤ 24 h suppresses; > 24 h warns; an xStocks multiplier activation within the documented ±15-minute interaction pause of `completedAt` also suppresses, §6) → `client.onchainInfo(target.solanaAddress)`: its `decimals` is the quote's `d` and must agree with `getTokenSupply.decimals` (§5.1 first unit check; mismatch ⇒ `UNIT_UNVERIFIED`) → gates → on pass: `fetchQuoteOrder` + `verifyMint` (`UNIT_UNVERIFIED`, `NO_ROUTE`, `CROSS_CHECK_FAILED`, `INSUFFICIENT_QUOTE_AMOUNT`) → then `client.onchainPools` + `client.onchainTrades`, and all three onchain results plus the venue classification and quote result feed `buildCounterarguments({ pools, trades, info, venues, quote, mint }): string[]` in `src/lib/pipeline/counterarguments.ts` (pure; pinned rules: one entry per excluded venue with its exact datum, one for the largest pool's share of qualified volume, one for the nearest excluded trade) — populating `ClaimCandidate.counterarguments` → `ClaimCandidate` + persistence update → audit + SourceCalls with `asOf` (oldest load-bearing `fetchedAt`) and `completedAt` (newest). Within-window `CACHED` data may support the claim when every other gate passes; beyond-window `STALE_CACHE` cannot create a new live claim (§4.3). `applyGates(input: { z: number; excess: number; persistenceOk: boolean; venuesQualified: boolean; unitsVerified: boolean; corporateActionClear: boolean; bucketCount: number }): { status: Status; failedGate?: string }` (§9.1 in the spec's order). `runPersistence(rwaId, deps)` in `src/lib/persistence/run.ts`: re-reads the last 3 snapshots for the member's `cohortHash`, updates the candidate's `persistenceCount`, resets per `persistenceStatus`. Single-flight: `evaluateMember` wraps its body in `withLease(db, \`${rwaId}:${cohortHash}:${windowBucketMs}\`, 600_000, …)` (§10 key; the Task 7 lease, 10-minute TTL).

- [ ] **Step 1: Write the failing scenario tests** — a fixture builder (`tests/helpers/fixtures.ts`) constructs `EvalDeps` with memory repos + a scripted fake client; one named test per §9.2 path: `under 100 buckets is INSUFFICIENT_DATA`; `stale last updated pauses with STALE`; `venue below floor is LOW_LIQUIDITY`; `wide spread is WIDE_SPREAD`; `pending activation within 24h suppresses CORPORATE_ACTION_PENDING`; `unit mismatch between providers blocks with UNIT_UNVERIFIED`; `multiplier change inside the window yields STRUCTURAL_BREAK`; `no jupiter route is NO_ROUTE`; `quote beyond tolerance is CROSS_CHECK_FAILED`; `100 dollar check underflow is INSUFFICIENT_QUOTE_AMOUNT`; `rate limit exhaustion stops with RATE_LIMITED`; `upstream unavailable after retries`; `missing coingecko key fails closed with COINGECKO_REQUIRED`; `gates pass produces VERIFIED candidate with full precision fields and the rendered claim sentence`; `second concurrent evaluation for the same key waits` (single-flight observable via the memory lock); `claim sentence carries no prohibited terms and string-matches the computed numbers`; `multiplier activation within 15 minutes pauses with CORPORATE_ACTION_PENDING`; `issuer without approved terms review is excluded before freeze`; `within-window CACHED allows VERIFIED while STALE_CACHE blocks new claims`; `counterarguments carry venue pool and trade evidence`; `onchain info decimals mismatch blocks with UNIT_UNVERIFIED`.

- [ ] **Step 2: Verify red** — expected FAIL (pipeline missing).

- [ ] **Step 3: Implement** `evaluate.ts`, `gates.ts`, `persistence/run.ts`, and `counterarguments.ts` (`buildCounterarguments`) exactly per the pinned flow.

- [ ] **Step 4: Verify green** — `pnpm test tests/unit/pipeline.test.ts` PASS (all scenarios).

- [ ] **Step 5: Commit**

```bash
git add src/lib/pipeline src/lib/prose/templates.ts src/lib/persistence tests/helpers/fixtures.ts tests/unit/pipeline.test.ts
git commit -m "feat(pipeline): single-flight evaluation with closed status fall-out"
```

### Task 13: Evidence bundle — `evidence-schema@1`, canonical hash, independent recomputation

**Files:**
- Create: `src/lib/evidence/bundle.ts`, `src/lib/evidence/recompute.ts`, `src/lib/evidence/stable-stringify.ts`
- Test: `tests/unit/evidence-bundle.test.ts`

**Interfaces:**
- Consumes: `ClaimCandidate`, formula outputs (Tasks 10, 12).
- Produces (consumed by Tasks 29, 31, 32, 36): `EVIDENCE_SCHEMA_VERSION = "1"`; `type EvidenceBundleV1` exactly per `SPEC-BE.md` §12: `{ schemaVersion: "1", bundleHash, previousBundleHash?, claim: { claimId, formulaVersion, cohortHash, baseHour, asOf, completedAt, sign }, cohort: { canonicalId, targetIssuerId, issuerTokenIds: [{ coinId, issuerId, solanaAddress? }], exclusions: [{ issuerId, reason }] }, buckets: { bucketMs: number[]; prices: Record<issuerId, number[]> } (complete buckets only, full precision; `buildEvidenceBundle` re-keys `Bucket.prices` from coinId to issuerId via `cohort.issuerTokenIds` — the pipeline keys buckets by coinId), computed: { currentDivergence, medianDivergence, mad, robustScore, excessDivergence, persistence: [{ snapshotAt, divergence, sign }] }, sourceCalls: SourceCall[], quoteCheck, mintCheck (carrying both RPC slots), corporateAction: per-issuer summaries, revision? }`; `canonicalBundleHash(bundle): string` (SHA-256 over `stableStringify` — recursively sorted object keys, no whitespace); `buildEvidenceBundle(input): EvidenceBundleV1` (computes `bundleHash` internally); `recomputeHeadlines(bundle: EvidenceBundleV1): { divergence: number; medianDivergence: number; mad: number; robustScore: number; excess: number; sign: number }` — a genuinely independent derivation in `recompute.ts` (own quickselect-based median, never importing `median.ts`).

- [ ] **Step 1: Write the failing tests** — `bundle carries exactly the schema@1 fields` (assert the top-level key set and no extras); `canonical hash is stable across key order` (re-serialize with shuffled key order → same hash); `bundle hash chains to the previous publication` (`previousBundleHash` propagated); `independent recomputation matches the headline values exactly` (fixture bundle → `recomputeHeadlines` deep-equals `computed` within `Number.EPSILON`); `tampered buckets are detected` (flip one price → recomputed `robustScore` differs from `computed.robustScore`); `bundle prices are keyed by issuerId not coinId`; `bundle carries no credentials` (deep-scan the JSON for `apiKey`/`Authorization`/`Bearer` strings — none).

- [ ] **Step 2: Run to verify red** — `pnpm test tests/unit/evidence-bundle.test.ts`. Expected: FAIL (modules or components missing).
- [ ] **Step 3: Implement** the modules/components per the Interfaces block.
- [ ] **Step 4: Run to verify green** — `pnpm test tests/unit/evidence-bundle.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/evidence tests/unit/evidence-bundle.test.ts
git commit -m "feat(evidence): evidence-schema@1 builder, canonical hash, independent recompute"
```

### Task 14: Watchlist cycle — runCycle, §9.5 canonical selection, honest no-claim edition

**Files:**
- Create: `src/lib/pipeline/watchlist.ts`, `src/lib/pipeline/edition-select.ts`
- Test: `tests/unit/watchlist-cycle.test.ts`, `tests/unit/edition-select.test.ts`

**Interfaces:**
- Consumes: `evaluateMember`, `runPersistence` (Task 12); `watchlistConfig` (Task 6); repos (Task 7).
- Produces (consumed by Task 15's cron routes and Task 16's API): `type EditionDraft = { cycleId: string; weekStart: string; kind: "claim" | "no-claim"; claim?: ClaimCandidate; rejections: { rwaId: string; reason: Status | "CYCLE_BUDGET_REACHED" }[] }`; `runCycle(opts: { cycleId: string; deps: EvalDeps }): Promise<CycleResult>` where `CycleResult = { cycleId: string; rows: WatchlistRow[]; candidates: ClaimCandidate[]; skipped: { rwaId: string; reason: string }[]; editionDraft: EditionDraft | null }` — iterates `watchlistConfig().members` in slot order; a configured member with no `watchlist_entries` row gets one materialized (`monitoring`); a member with no frozen `cohorts` row is frozen lazily at cycle start via `buildDossier` + `freezeCohort` (baseHour from the window's buckets) — the §3.4 step-7 Day-1 freeze; per member: budget check first (a member that would push the cycle over 75 calls is skipped whole — its row becomes `blocked` with `blockedReason: "CYCLE_BUDGET_REACHED"` and the SPEC-UIUX §5 copy "Cycle budget (≤ 75 calls) reached: {RWA} skipped this cycle"; `lastCycleAt` unchanged; cycle-log + audit entry recorded), then `evaluateMember`; updates each `watchlist_entries` row (`monitoring` while in flight, then the mapped row status); `SCHEMA_DRIFT` aborts the remaining cycle and marks every row `blocked` with reason `SCHEMA_DRIFT`; `COINGECKO_REQUIRED` (client construction without a key) marks every row `blocked` — the hard stop across the entire watchlist; when ≥ 1 candidate is `VERIFIED`, `editionDraft` is the §9.5-selected candidate; when zero, `editionDraft` is the honest no-claim edition draft carrying every member's rejection reason (§9.5: "An all-K-no-claim cycle still yields the honest no-claim edition"). `selectCanonicalEdition(candidates: ClaimCandidate[], meta: Map<string, { z1dp: number; cohortQualifiedVolumeUsd: number }>): { selected: ClaimCandidate; selectedFrom: { claimId: string; z1dp: number; cohortQualifiedVolumeUsd: number }[] }` — strongest `|z|` first (1 dp as displayed), tie → higher cohort qualified volume, still tied → lowest `claimId` lexicographic; `selectedFrom` records every candidate.

- [ ] **Step 1: Write the failing tests.** `tests/unit/edition-select.test.ts`: `strongest z wins`; `same rounded z goes to the higher cohort volume` (|z| 3.26 vs 3.31 — both round to 3.3); `same z and volume goes to the lower claimId`; `selection is deterministic under arbitrary candidate orderings` (fast-check: shuffle candidates, same `selected.claimId`); `selectedFrom records every candidate`. `tests/unit/watchlist-cycle.test.ts`: `all members evaluated in slot order`; `budget skip marks the row blocked with the cycle-budget reason`; `cycle freezes the cohort lazily when none exists`; `schema drift blocks every row`; `missing coingecko key hard-stops every row`; `all no claim cycle yields the honest no-claim edition draft with every member's rejection reason`; `one verified candidate yields its edition draft`.

- [ ] **Step 2: Run to verify red** — `pnpm test tests/unit/edition-select.test.ts tests/unit/watchlist-cycle.test.ts`. Expected: FAIL (modules or components missing).
- [ ] **Step 3: Implement** the modules/components per the Interfaces block.
- [ ] **Step 4: Run to verify green** — `pnpm test tests/unit/edition-select.test.ts tests/unit/watchlist-cycle.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/pipeline tests/unit/watchlist-cycle.test.ts tests/unit/edition-select.test.ts
git commit -m "feat(pipeline): watchlist cycle with deterministic canonical edition selection"
```

### Task 15: Cron worker — Vercel Schedules, guard, six jobs

**Files:**
- Create: `vercel.json`, `src/lib/cron/guard.ts`, `src/app/api/cron/snapshot/route.ts`, `src/app/api/cron/discovery/route.ts`, `src/app/api/cron/weekly/route.ts`, `src/app/api/cron/revisions/route.ts`, `src/app/api/cron/usage/route.ts`, `src/app/api/cron/retention/route.ts`, `src/lib/pipeline/revisions.ts`, `src/lib/pipeline/weekly.ts`, `scripts/run-weekly.ts`, `scripts/run-cycle.ts`
- Test: `tests/unit/cron-guard.test.ts`, `tests/unit/cron-jobs.test.ts`

**Interfaces:**
- Consumes: `runCycle`, `runPersistence` (Tasks 12, 14); `buildDossier`/`rankCandidates` (Task 5) for discovery; `UsageRecorder` (Task 9); repos.
- Produces: `vercel.json` — `{ "schedules": { "snapshot": { "schedule": "5 * * * *", "path": "/api/cron/snapshot", "requestMethod": "GET" }, "discovery": { "schedule": "17 */6 * * *", "path": "/api/cron/discovery", "requestMethod": "GET" }, "revisions": { "schedule": "35 */6 * * *", "path": "/api/cron/revisions", "requestMethod": "GET" }, "usage": { "schedule": "*/15 * * * *", "path": "/api/cron/usage", "requestMethod": "GET" }, "retention": { "schedule": "30 3 * * *", "path": "/api/cron/retention", "requestMethod": "GET" }, "weekly": { "schedule": "0 9 * * 1", "path": "/api/cron/weekly", "requestMethod": "GET" } } }` (path targets send GET with `Authorization: Bearer ${CRON_SECRET}` — verified Vercel docs 2026-12-04; cron-compatible). `assertCronAuth(req: Request): Response | null` in `guard.ts` — 401 JSON when `CRON_SECRET` is unset or the header mismatches; every route starts with it. Snapshot route: `runCycle` then, per member with a frozen cohort, `runPersistence` ("hourly, following snapshot, per member" — the spec's separate persistence job; idempotent for the same `(rwaId, cohortHash, window)` because `evaluateMember` already computed the candidate's persistence — no double-count). `scripts/run-cycle.ts` is the §10 event-triggered on-demand trigger: the same `runCycle` + `runPersistence` under the same single-flight lease, so a manual run and a scheduled fire serialize. Discovery route: per ratified member `buildDossier`; a changed cohort proposes a **new** cohort row (new `cohortHash`) — never retroactive (§7.1); the editor freezes it (Task 34). Weekly route (`weekly.ts`): one draft per ISO week — key `weekStart` = Monday 00:00 UTC of the ISO week; `buildWeeklyDraft(weekStart, deps)` is the shared entry both the route and `scripts/run-weekly.ts` (manual catch-up — the first scheduled Monday fire may land as late as 2026-12-14, so the Task 38 boundary runs the script once against production) call; stores the structured claim/cycle JSON of the latest cycle's canonical edition (claim or no-claim draft); prose rendering to Markdown happens at the edition page (Task 33) via the prose module — no template dependency here. Revisions route (`revisions.ts`): for candidates/published claims only, refetch charts for `REVISION_POSSIBLE` buckets (< 48 h); a changed `responseHash` creates a new evaluation version linked to the old with `REVISION_PENDING` + changed-bucket list (§9.4). Usage route: poll `/key`, store, evaluate the breaker. Retention route: delete non-publication `source_calls`/raw bundles older than 90 days; never publication evidence or audit rows.

- [ ] **Step 1: Write the failing tests.** `tests/unit/cron-guard.test.ts`: `missing secret rejects with 401`; `wrong bearer rejects with 401`; `correct bearer passes` (returns null). `tests/unit/cron-jobs.test.ts` (memory repos, fake deps): `snapshot runs cycle then persistence per member`; `snapshot is single-flight` (two concurrent route-handler calls serialize — one waits on the memory lock); `weekly draft is idempotent per ISO week` (second run same week returns the existing draft); `reconciliation creates a new version only on hash change` (unchanged fixture → no-op; changed → new version + `REVISION_PENDING` + changed buckets listed); `retention preserves publication-linked source calls and audit rows` (old non-publication rows deleted, publication-linked kept); `concurrent manual and scheduled triggers serialize on the lease` (`scripts/run-cycle.ts` racing the snapshot route).

- [ ] **Step 2: Run to verify red** — `pnpm test tests/unit/cron-guard.test.ts tests/unit/cron-jobs.test.ts`. Expected: FAIL (modules or components missing).
- [ ] **Step 3: Implement** the modules/components per the Interfaces block.
- [ ] **Step 4: Run to verify green** — `pnpm test tests/unit/cron-guard.test.ts tests/unit/cron-jobs.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add vercel.json src/lib/cron src/app/api/cron src/lib/pipeline/revisions.ts src/lib/pipeline/weekly.ts scripts/run-weekly.ts scripts/run-cycle.ts tests/unit/cron-guard.test.ts tests/unit/cron-jobs.test.ts
git commit -m "feat(cron): six scheduled jobs with bearer guard and single-flight snapshot"
```

### Task 16: Public read API — the nine routes of §11.1

**Files:**
- Create: `src/lib/api/contracts.ts`, `src/lib/api/rate-limit.ts`, `src/lib/api/respond.ts`, `src/app/api/watchlist/route.ts`, `src/app/api/rwas/route.ts`, `src/app/api/rwas/[id]/cohort/route.ts`, `src/app/api/rwas/[id]/evaluation/route.ts`, `src/app/api/claims/[claimId]/route.ts`, `src/app/api/publications/[claimId]/route.ts`, `src/app/api/editions/[week]/route.ts`, `src/app/api/key-usage/route.ts`, `src/app/api/health/db/route.ts`
- Test: `tests/unit/api-read.test.ts`

**Interfaces:**
- Consumes: repos; `watchlistRowStatus`/`statusMessage` (Task 6); `UsageRecorder.projection` (Task 9).
- Produces (consumed by every FE task from Task 19 on): zod response schemas in `contracts.ts` — `WatchlistResponseSchema` (`rows: [{ rwaId, slot, status: rowEnum, blockedReason: z.union([statusEnum, z.literal("CYCLE_BUDGET_REACHED")]).optional(), lastCycleAt: iso.optional(), candidateZ: z.number().optional() }]`, exactly §11.1), `RwasResponseSchema`, `CohortResponseSchema` (issuers, networks, floors, exclusions with reasons, `cohortHash`), `EvaluationResponseSchema` (status enum value, path points, baseline, score, persistence, gate detail), `ClaimResponseSchema` (immutable claim fields + the evaluation-rendered `claimSentence` (Task 12) + `evidenceUrl`), `PublicationsResponseSchema`, `EditionResponseSchema` (`weekStart`, `weekEnd`, `kind: "claim" | "no-claim"`, `draft` — the structured claim/cycle JSON; the edition page renders Markdown from it via the prose module, Task 33), `KeyUsageResponseSchema` (calls by endpoint, remaining, 14-day projection). `apiError(status: Status | "NOT_FOUND", detail?): Response` in `respond.ts` — sanitized JSON errors, no upstream bodies verbatim. `rateLimit(req, { perMin: 60 }): Response | null` in `rate-limit.ts` (in-memory token bucket per IP — public routes only). `GET /api/health/db` — `withLease` round-trip + `SELECT 1`, returns `{ ok: true, latencyMs }`; non-200 on failure (boundary probe).

- [ ] **Step 1: Write the failing tests** — invoke each handler with seeded memory repos and mocked `NextRequest`: `watchlist returns three fail-closed rows` (3 members seeded; every row has status; a `blocked` row carries its §9.2 `blockedReason`); `claim payload exposes immutable fields and evidence url`; `editions 404 carries a designed JSON error` (not a stack trace); `key usage returns per-endpoint counts and projection`; `public routes rate limit at 61st request within a minute`; `health db reports ok` (memory lock path).

- [ ] **Step 2: Run to verify red** — `pnpm test tests/unit/api-read.test.ts`. Expected: FAIL (modules or components missing).
- [ ] **Step 3: Implement** the modules/components per the Interfaces block.
- [ ] **Step 4: Run to verify green** — `pnpm test tests/unit/api-read.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/api src/app/api tests/unit/api-read.test.ts
git commit -m "feat(api): nine public read routes with zod contracts and rate limits"
```

### Task 17: Editor API — session, CSRF, audit, §11.2 mutations

**Files:**
- Create: `src/lib/session.ts`, `src/lib/csrf.ts`, `src/app/api/editor/login/route.ts`, `src/app/api/editor/watchlist/ratify/route.ts`, `src/app/api/editor/cohort/ratify/route.ts`, `src/app/api/editor/issuer/terms-review/route.ts`, `src/app/api/editor/claims/[id]/approve/route.ts`, `src/app/api/editor/claims/[id]/reject/route.ts`, `src/app/api/editor/editions/[week]/prose/route.ts`, `src/app/api/editor/editions/[week]/approve/route.ts`, `src/app/api/editor/publications/[id]/pin/route.ts`, `src/app/api/editor/originality/[claimId]/route.ts`
- Test: `tests/unit/api-editor.test.ts`

**Interfaces:**
- Consumes: repos; iron-session ^9 (`getIronSession` — **confirm the installed v9 API against the package README in this task before writing the helper**; unverified at v9, verified through v8); `EDITOR_SESSION_SECRET` (≥ 32 chars), `EDITOR_PASSWORD`.
- Produces (consumed by Task 34's editor UI): `type EditorSession = { userId: "editor" }`; `createEditorSession(password: string): Promise<boolean>` — `crypto.timingSafeEqual` over the SHA-256 hashes of both inputs (equal length, no length leak) against `EDITOR_PASSWORD`; sets cookie `cf_session` (httpOnly, sameSite lax, secure in prod, 7 d). `requireEditor(): Promise<EditorSession | null>`. `assertCsrf(req: Request, session): Response | null` — double-submit: cookie `cf_csrf` must equal header `x-csrf-token`; 403 on mismatch; required on every mutating route. Rubric: `type OriginalityScore = { claimId: string; answers: [number, number, number, number, number]; total: number }` (each 0–2; publish requires total ≥ 8 and no zero). **Publish wiring (no forward import):** these handlers take an injected `PublishPort = { publishLatestVerified(claimId: string, editor: string): Promise<Publication>; publishPinned(claimId: string, editor: string): Promise<Publication> }` — `POST /api/editor/claims/[id]/approve` calls `publishLatestVerified` once the rubric gate passes; `POST /api/editor/publications/[id]/pin` calls `publishPinned`; `editor` is the editorial reviewer named in Task 23's roster (`evidence/day-1/g7-reviewers.json`) and lands in `Publication.createdBy` and `Edition.reviewedBy`/`reviewedAt`. Task 29 supplies the real port; handler tests use a stub. `POST /api/editor/editions/{week}/approve` (session + CSRF + audit, same contract) sets `reviewedBy`, `reviewedAt`, `publishedAt`, and `canonicalUrl = ${PUBLIC_BASE_URL}/editions/${week}` — the step that turns a draft into the published edition. Every mutation appends an `AuditEvent` `{ actor: "editor", action, entityType, entityId, at, beforeHash, afterHash }`.

- [ ] **Step 1: Write the failing tests** — `unauthenticated mutation is 401`; `csrf mismatch is 403`; `login with wrong password sets no session`; `computed field prose patch is rejected server-side and audited` (PATCH with any computed field name → 403 + an `audit_events` row); `reject requires a reason code from the status enum`; `approve requires originality total of at least 8 with no zero` (total 7 → 403; a zero answer with total 9 → 403); `approve publishes latest verified through the port with the roster reviewer as createdBy`; `edition approve sets reviewedBy reviewedAt publishedAt and canonicalUrl`; `watchlist ratify persists three monitoring rows and an audit event`; `cohort ratify freezes with cohortHash and is immutable after` (second ratify with different issuers creates a new cohort row, never mutates the frozen one).

- [ ] **Step 2: Run to verify red** — `pnpm test tests/unit/api-editor.test.ts`. Expected: FAIL (modules or components missing).
- [ ] **Step 3: Implement** the modules/components per the Interfaces block.
- [ ] **Step 4: Run to verify green** — `pnpm test tests/unit/api-editor.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/session.ts src/lib/csrf.ts src/app/api/editor tests/unit/api-editor.test.ts
git commit -m "feat(editor): session auth, CSRF, audit-logged mutations, rubric gate"
```


## Phase 2 — Design foundation and public surfaces (SPEC-FE core)

Tokens, fonts, shadcn, and the public read surfaces — runnable without RECTOR input; screenshots land at the Phase 4 boundary.

### Task 18: Design foundation — tokens.css, fonts, shadcn init, named animations

**Files:**
- Create: `styles/tokens.css`, `src/lib/fonts.ts`, `components.json`, `src/components/ui/*` (shadcn copy-in), `src/lib/utils.ts` (`cn`)
- Modify: `src/app/globals.css` (rewrite: imports, tokens, dark variant, animation keyframes)

**Interfaces:**
- Produces (consumed by every UI task): `tokens.css` declares, in `:root` **and** `.dark`, the full §11.1 vocabulary — backgrounds `--background/--muted/--subtle/--emphasis/--inverted`, content `--foreground/--foreground-subtle/--foreground-muted/--foreground-emphasis`, borders `--border-subtle/--border-default/--border-emphasis`, brand quad `--primary/--primary-emphasis/--primary-subtle/--primary-text`, status pairs `--info-subtle/--info-emphasis/--success-subtle/--success-emphasis/--warning-subtle/--warning-emphasis/--destructive-subtle/--destructive-emphasis`, series `--chart-1 … --chart-7` — exposed via `@theme inline` (`--color-background: var(--background)` … one mapping per token) exactly per SPEC-FE §1.2. Pinned light values (warm hue 85): `--background: oklch(0.977 0.005 85)`, `--muted: oklch(0.951 0.006 85)`, `--subtle: oklch(0.932 0.006 85)`, `--emphasis: oklch(0.9 0.008 85)`, `--inverted: oklch(0.22 0.006 85)`, `--foreground: oklch(0.24 0.007 85)`, `--foreground-subtle: oklch(0.45 0.008 85)`, `--foreground-muted: oklch(0.58 0.008 85)`, `--foreground-emphasis: oklch(0.16 0.006 85)`, `--border-subtle: oklch(0.905 0.006 85)`, `--border-default: oklch(0.87 0.007 85)`, `--border-emphasis: oklch(0.78 0.009 85)`, `--primary: oklch(0.22 0.006 85)`, `--primary-emphasis: oklch(0.14 0.006 85)`, `--primary-subtle: oklch(0.93 0.007 85)`, `--primary-text: oklch(0.977 0.005 85)`; status hues muted and low-chroma (info ≈ `oklch(0.45 0.05 240)`, success ≈ `oklch(0.47 0.06 150)`, warning ≈ `oklch(0.55 0.09 75)`, destructive ≈ `oklch(0.5 0.13 25)`, each with an `oklch(0.95 …)`-L subtle wash; `.dark` mirrors with inverted lightness). `--chart-1/--chart-2` = target ink `oklch(0.22 0.006 85)` / peer-median `oklch(0.55 0.008 85)`; `--chart-3…7` = an ink ramp plus one warm accent. Radii tokens: `--radius: 4px` base, `10px` on buttons/inputs, `2xl` on cards. `src/lib/fonts.ts`: `Source_Serif_4` (variable, latin, `--font-display`) + `Inter` (variable, latin, `--font-sans`) via `next/font/google`, `display: "swap"`. `globals.css`: `@import "tailwindcss"`, tokens import, `@custom-variant dark (&:is(.dark *))`, `tw-animate-css`, named keyframes `fade-in-up` (600ms, translateY(2px→0)+opacity), `fade-in-blur` (500ms, blur(4px→0)+opacity), `scale-in` (200ms, scale(.96→1)+opacity), `slide-in-fade`/`slide-out-fade` (200ms, 2px offset), `accordion-down/up` (300ms on `--radix-accordion-content-height`), all easing `cubic-bezier(0.16, 1, 0.3, 1)` except fade-in-up's named `cubic-bezier(.21, 1.02, .73, 1)`, each wrapped with a `prefers-reduced-motion: reduce` fallback rendering the end state.

- [ ] **Step 1: Init shadcn** — `pnpm dlx shadcn@latest init --base radix --preset nova --yes` (verify `components.json` shows `"base": "radix"`; the pinned token values below overwrite the preset's palette — the preset only fixes the token schema and copy-in layout), css file `src/app/globals.css`, then `pnpm dlx shadcn@latest add button badge card separator skeleton tooltip alert tabs table progress select accordion dialog sheet command input label textarea radio-group switch field sonner chart`. Per the shadcn skill: read every added file, fix imports to `@/` aliases, keep Lucide as the icon library. Component-API anchors used later in this plan were registry-checked 2026-12-04 (`pnpm dlx shadcn@latest docs field chart`): `field` → https://ui.shadcn.com/docs/components/field (exports `FieldGroup`/`Field`/`FieldSet`/`FieldLegend`; forms compose `FieldGroup`+`Field`, radio groups group under `FieldSet`+`FieldLegend`), `chart` → https://ui.shadcn.com/docs/components/chart (`ChartContainer`/`ChartConfig`/`ChartStyle`); the implementer re-reads the installed component source (and `pnpm dlx shadcn@latest docs <component>` for anything else) before writing against these APIs.

- [ ] **Step 2: Write `tokens.css` + `globals.css` + `fonts.ts`** with exactly the pinned values above; wire `--font-display`/`--font-sans` into `@theme inline` (`--font-display: var(--font-source-serif-4)` …). **Line 1 of `styles/tokens.css` and of `src/app/globals.css` is the Hallmark stamp** (genre `editorial`, every field filled), then the critique line, then any waivers — `node /Users/rector/.agents/skills/hallmark/scripts/theme.mjs scaffold <slug>` prints the skeleton; the pinned token values replace the scaffold's palette.

- [ ] **Step 3: Run the anti-slop floor check**

```bash
node /Users/rector/.agents/skills/hallmark/scripts/sloplint.mjs styles/tokens.css src/app/globals.css src/lib/fonts.ts --scope app --genre editorial
```
Expected: zero `FAIL`; any `REFLEX` waiver recorded in the task report with its reason. Register traits this task expresses: light-default warm-paper neutrals, monochrome ink brand quad, warm hue-85 axis, 4px/10px/2xl radii scale, Source Serif 4 display over Inter, named-motion vocabulary with reduced-motion fallbacks.

- [ ] **Step 4: Write the token test and verify** — `tests/component/tokens.test.ts` (reads the two CSS files as text): `both themes define the full vocabulary` (every token name present in `:root` and `.dark`); `no raw hex anywhere` (no `#` followed by 3+ hex digits in `tokens.css`/`globals.css`); `the shared easing appears for every named animation` (each keyframe block contains `cubic-bezier`); `reduced motion fallback exists for each animation` (count of `prefers-reduced-motion` ≥ count of `@keyframes`); `first non-empty line of each css file is the hallmark stamp`. Run: `pnpm test tests/component/tokens.test.ts` — red first (tokens.css missing), then green.

- [ ] **Step 5: Commit**

```bash
git add styles src/app/globals.css src/lib/fonts.ts components.json src/components/ui src/lib/utils.ts tests/component/tokens.test.ts
git commit -m "feat(design): warm-paper editorial tokens, Source Serif 4 display face, shadcn foundation"
```

### Task 19: Watchlist `/` — attribution primitives, state gallery, budget widget

**Files:**
- Create: `src/components/attribution/coingecko-attribution.tsx`, `src/components/attribution/gecko-terminal-attribution.tsx`, `src/components/states/status-state.tsx`, `src/components/states/empty-screen.tsx`, `src/components/watchlist/watchlist-row.tsx`, `src/components/watchlist/tracker-strip.tsx`, `src/components/watchlist/budget-widget.tsx`, `src/lib/api/client.ts`, `src/app/page.tsx`
- Test: `tests/component/watchlist-states.test.ts`

**Interfaces:**
- Consumes: `GET /api/watchlist` (`WatchlistResponseSchema`, Task 16); tokens/shadcn (Task 18).
- Produces (consumed by Tasks 20–22 and 31–34): `apiFetch<T>(path: string, schema: z.ZodType<T>): Promise<T>` in `src/lib/api/client.ts` — server-side fetch to the internal read API (absolute URL from `next/headers` host; validates the response with the schema; throws `ApiContractError` on mismatch); `<CoinGeckoAttribution />` (official brand-kit logo asset stored at `public/brand/coingecko-mark.svg`, unmodified, hyperlinked to `https://www.coingecko.com/en/api/`, text "Data powered by CoinGecko"); `<GeckoTerminalAttribution />` ("On-chain data powered by"); `<StatusState status: Status | "CYCLE_BUDGET_REACHED", detail?: string, thresholds?: {label: string; observed: string; limit: string}[]>` — the gallery component rendering one designed state per §9.2 value (name, explanation with the exact datum, consequence, next action per SPEC-UIUX §5); `<EmptyScreen title, body, cta>` (dashed `border-subtle` card, emphasis-circle icon, display-face headline per cal.com pattern).

- [ ] **Step 1: Write the failing tests** — `tests/component/watchlist-states.test.ts` renders `<WatchlistRow>` for each fixture row: `every row state renders a designed state` (`monitoring` shows pipeline progress; `no-claim` shows the rejection reason; `claim-detected` shows the candidate `|z|` via `formatRobustScore`; `blocked` shows the §9.2 reason text); `blocked row never renders blank` (assert the reason datum string is present for every one of the 18 statuses as `blockedReason`, one parametrized case each, plus `CYCLE_BUDGET_REACHED` rendering the SPEC-UIUX §5 cycle-budget copy — named case `cycle budget skip renders the budget copy on the row`); `all-members-blocked renders the hard stop on every row` (3 rows `COINGECKO_REQUIRED` → hard-stop copy on each); `budget widget renders from key usage and degrades to a labeled unavailable state`; `attribution is present on the page`; `axe reports zero critical or serious violations` on the rendered page.

- [ ] **Step 2: Run to verify red** — `pnpm test tests/component/watchlist-states.test.ts`. Expected: FAIL (modules or components missing).
- [ ] **Step 3: Implement** the modules/components per the Interfaces block.
- [ ] **Step 4: Run to verify green** — `pnpm test tests/component/watchlist-states.test.ts`. Expected: PASS.

- [ ] **Step 5: Run the anti-slop floor check** — `node /Users/rector/.agents/skills/hallmark/scripts/sloplint.mjs src/components src/app/page.tsx --scope app --genre editorial` → zero `FAIL`. Register traits expressed (named per Check 6): light-default warm paper `--background`, monochrome ink primary, 4px base/2xl card radii, Source Serif 4 display headline over Inter UI, `tabular-nums` numerics, status pairs only on badges (never large surfaces).

- [ ] **Step 6: Commit**

```bash
git add src/components src/lib/api/client.ts src/app/page.tsx tests/component/watchlist-states.test.ts public/brand
git commit -m "feat(watchlist): state-of-the-evidence rows, gallery states, attribution, budget widget"
```

### Task 20: Workspace `/rwa/[id]` + methodology page — selector, cohort review, evaluation status

**Files:**
- Create: `src/app/rwa/[id]/page.tsx`, `src/app/methodology/page.tsx`, `src/components/workspace/rwa-selector.tsx`, `src/components/workspace/cohort-table.tsx`, `src/components/workspace/evaluation-status.tsx`, `src/components/workspace/floor-warnings.tsx`
- Test: `tests/component/workspace.test.ts`

**Interfaces:**
- Consumes: `apiFetch` + `CohortResponseSchema`, `EvaluationResponseSchema`, `RwasResponseSchema`, `KeyUsageResponseSchema` (Tasks 16, 19); `StatusState` (Task 19); `FORMULA_VERSION` (Task 5's freeze module — the methodology page is versioned with it).
- Produces (consumed by Task 21): `<CohortTable cohort>` — pinned columns: issuer, token, networks (Solana-deployment marker), volume/spread vs floors (values inline), multiplier status, unit status, exclusion reason codes as Badges; `<FloorWarnings>` renders threshold + observed value inline (limits visible, never hidden); `/methodology` — the static §4-screen reference (formula with the exact constants, units, cohort rules, gates, thresholds, prohibited terms, `formulaVersion`), typography-prose + Table, no data fetching.

- [ ] **Step 1: Write the failing tests** — `insufficient cohort shows N found and four required with exclusion reasons` (fixture cohort with 3 issuers + 1 excluded: "Insufficient peer cohort: 3 issuers found; four required." + named reasons); `stale coin renders visible age` (fixture `last_updated` 23 min old → "23 min ago" shown); `pre-ratification workspace explains the day-1 gate status` (no cohort row → EmptyScreen with gate checklist, never a broken look); `selector lists canonical rwas from the api`; `methodology page renders the formula constants and prohibited terms`; `budget widget present with graceful degradation`; `axe zero critical or serious`.

- [ ] **Step 2: Run to verify red** — `pnpm test tests/component/workspace.test.ts`. Expected: FAIL (modules or components missing).
- [ ] **Step 3: Implement** the modules/components per the Interfaces block.
- [ ] **Step 4: Run to verify green** — `pnpm test tests/component/workspace.test.ts`. Expected: PASS.

- [ ] **Step 5: sloplint** — `… sloplint.mjs src/components/workspace src/app/rwa src/app/methodology --scope app --genre editorial` → zero `FAIL`. Register traits expressed: warm-paper surfaces, ink-on-paper tables with `tabular-nums`, 4px inputs/2xl cards, serif methodology headings, floor thresholds shown inline (threshold-honesty is the editorial register's rigor).

- [ ] **Step 6: Commit**

```bash
git add src/app/rwa src/app/methodology src/components/workspace tests/component/workspace.test.ts
git commit -m "feat(workspace): rwa selector, cohort review with visible floors, evaluation status, methodology page"
```

### Task 21: Evaluation detail — divergence chart, peer paths, persistence tracker

**Files:**
- Create: `src/components/workspace/evaluation-detail.tsx`, `src/components/viz/divergence-chart.tsx`, `src/components/viz/persistence-tracker.tsx`, `src/components/viz/source-call-table.tsx`
- Test: `tests/component/evaluation-detail.test.ts`

**Interfaces:**
- Consumes: `EvaluationResponseSchema` (Task 16); shadcn `chart.tsx` (Task 18 — run `pnpm dlx shadcn@latest docs chart` before fixing any chart API).
- Produces: `<DivergenceChart points>` — `ChartContainer` + `AreaChart`, series `--chart-1` (target divergence) vs `--chart-2` (peer median), `ChartTooltipContent`/`ChartLegendContent`; `<PersistenceTracker snapshots>` — Tremor Tracker strip as micro-viz (three snapshot blocks, same-sign highlight); `<SourceCallTable calls>` — `tabular-nums`, right-aligned values, per-row `cacheStatus` badge.

- [ ] **Step 1: Write the failing tests** — `chart series resolve to chart tokens` (assert `ChartStyle`/config uses `var(--chart-1)`/`var(--chart-2)`, no raw colors); `peer path table cells are tabular-nums and right-aligned`; `persistence tracker shows three snapshot blocks with sign`; `no mixed cohort series is ever rendered` (fixture with a `cohortHash` change → new-freeze notice renders instead of a spliced series); `axe zero critical or serious`.

- [ ] **Step 2: Run to verify red** — `pnpm test tests/component/evaluation-detail.test.ts`. Expected: FAIL (modules or components missing).
- [ ] **Step 3: Implement** the modules/components per the Interfaces block.
- [ ] **Step 4: Run to verify green** — `pnpm test tests/component/evaluation-detail.test.ts`. Expected: PASS.

- [ ] **Step 5: sloplint** — `… src/components/viz src/components/workspace/evaluation-detail.tsx --scope app --genre editorial` → zero `FAIL`. Register traits expressed: chart series resolve to the ink-ramp `--chart-*` tokens (one divergence chart only — no dashboard furniture), `tabular-nums` right-aligned table values, Tracker strip as Tremor micro-viz only.

- [ ] **Step 6: Commit**

```bash
git add src/components/viz src/components/workspace/evaluation-detail.tsx tests/component/evaluation-detail.test.ts
git commit -m "feat(evaluation): divergence chart, peer paths, persistence tracker, source manifest"
```

### Task 22: Claim card + `/claims/[claimId]` page — canonical anatomy, §11.6 reveal

**Files:**
- Create: `src/components/claim-card/claim-card.tsx`, `src/components/claim-card/formula-block.tsx`, `src/components/claim-card/verification-row.tsx`, `src/components/claim-card/counterargument.tsx`, `src/app/claims/[claimId]/page.tsx`, `scripts/capture-landing.mjs`
- Modify: `package.json` (adds the `@playwright/test` dev-dep here — the last implementer task of the batch — plus `pnpm playwright install chromium`; no dependency work at the boundary)
- Test: `tests/component/claim-card.test.ts`

**Interfaces:**
- Consumes: `ClaimResponseSchema` → `type ClaimPayload = z.infer<typeof ClaimResponseSchema>` (Task 16); `formatPct`/`formatRobustScore`/`formatUsd`/`formatAge` (Task 6); attribution (Task 19).
- Produces (consumed by Tasks 32, 36): `<ClaimCard claim: ClaimPayload, classNames?: Partial<Record<"card" | "claimSentence" | "verificationRow" | "counterargument" | "attribution", string>>>` (the SPEC-FE §1.5 `CustomClassNames` escape hatch — named card regions merged last via `cn()`, so embedders restyle without forking) rendering the §4 order exactly: (1) claim sentence (the payload's evaluation-rendered `claimSentence` — first content element, `h1`-priority); (2) sign + numbers: current path divergence (`formatPct`), excess divergence, robust score with the visible label "robust score, not a probability", cohort count, persistence count; (3) context row: `asOf`, `completedAt`, base hour, formula version, short `cohortHash`, evidence grade badge; (4) verification row: quote difference vs tolerance, RPC slot(s), decimals agreement, venue freshness; (5) counterargument block (always present); (6) evidence link (`/evidence/{claimId}`) + `<CoinGeckoAttribution />`. Forbidden strings asserted absent: `probability` (except inside the exact label), `p-value`, `safe`, `risky`, `buy`, `sell`. The `/claims/[claimId]` page renders the card alone (any non-`VERIFIED` status renders its gallery state instead of a card, per §4-screen inventory) and carries the **§11.6 signature reveal**: the card enters with `fade-in-up`, then formula block, verification strip, context row, counterargument resolve in sequence staggered 80 ms; `prefers-reduced-motion` renders everything immediately; the claim sentence is visible without animation and delays nothing.

- [ ] **Step 1: Write the failing tests** — `claim sentence is the first content element`; `numbers string-match the claim json` (for each numeric field: the exact `formatPct`/`formatRobustScore` output appears in the rendered text); `robust score carries the not-a-probability label`; `verification row shows quote difference tolerance rpc slots and decimals`; `counterargument block is always present` (even for a claim with a single generated counterargument); `evidence link and attribution are present`; `forbidden terms never render` (the only occurrence of "probability" is inside the exact label "robust score, not a probability" — allow-list match); `classNames prop applies custom region classes without stripping base token classes`; `non verified status renders gallery state instead of a card`; `reveal staggers blocks and is disabled under reduced motion` (assert the staggered class sequence and the reduced-motion end-state class); `360px width classes present` (card root carries the max-width + `overflow-wrap: break-word` classes; the Playwright 360px check runs at the Task 28 boundary).

- [ ] **Step 2: Run to verify red** — `pnpm test tests/component/claim-card.test.ts`. Expected: FAIL (modules or components missing).
- [ ] **Step 3: Implement** the modules/components per the Interfaces block.
- [ ] **Step 4: Run to verify green** — `pnpm test tests/component/claim-card.test.ts`. Expected: PASS.

- [ ] **Step 5: sloplint + capture smoke** — `… sloplint.mjs src/components/claim-card src/app/claims --scope app --genre editorial` → zero `FAIL`. The card is monochrome-first: `background`/`foreground`/`border` + brand quad only; status pairs solely on the verification row and evidence grade. Register traits expressed: monochrome-first citation look, serif claim sentence at display weight, 2xl card/10px buttons radii, `tabular-nums` numerics, evidence grade as the only status accent. Then smoke-run the capture tooling once against the dev build (`pnpm playwright install chromium` already done; `node scripts/capture-landing.mjs --url http://localhost:3000 --out /tmp`) so the boundary step is a known-good command.

- [ ] **Step 6: Commit**

```bash
git add src/components/claim-card src/app/claims scripts/capture-landing.mjs package.json pnpm-lock.yaml tests/component/claim-card.test.ts
git commit -m "feat(claim-card): canonical anatomy with number preservation and monochrome register"
```


## Phase 3 — Day-1 cohort gates and DNS (live, RECTOR-gated)

The live cohort gates (SPEC §3.1 G3 ratification, G4–G6) and the D-GATE. RECTOR-gated tasks hold the lane until answered; the controller carries answers from the batched ask.

### Task 23: RECTOR-gated — G3 watchlist ratification and G7 reviewer roster

**RECTOR-GATED:** RECTOR (1) ratifies the K=3 watchlist from `evidence/day-1/g3-dossier.md` — naming the three canonical RWAs and the judge-path RWA (chosen from the ratified set); (2) names the independent reviewers for arithmetic, Solana, and editorial (ADR §10 item 4 default: internal second reviewer for arithmetic/Solana; counterargument review by someone other than the original editor). The controller writes `WATCHLIST_1_ID..WATCHLIST_3_ID` into the secret env + Vercel and carries both answers in the dispatch note.

**Files:**
- Create: `evidence/day-1/g3-ratified.json`, `evidence/day-1/g7-reviewers.json`

**Interfaces:**
- Consumes: the ratified IDs from the dispatch note; `evidence/day-1/g3-dossier.json` (Task 5).
- Produces: `g3-ratified.json` shape `{ watchlist: string[3], judgePathRwa: string, ratifiedAt: string, dossierHash: string, ratifier: "RECTOR" }`; `g7-reviewers.json` shape `{ reviewers: [{ role: "arithmetic" | "solana" | "editorial", name: string }] }` — consumed by Task 29's publication gate (throws without a named editorial reviewer) and Task 31's inspector display; the submission checklist cites it.

- [ ] **Step 1: Re-verify the ratified set against the dossier** — assert each of the three IDs appears in `g3-dossier.json` with `eligible: true`, and `judgePathRwa` is one of the three. Any mismatch: BLOCKED (wrong ask answer).

- [ ] **Step 2: Assert the env carries the IDs** — `grep -E '^WATCHLIST_[123]_ID=.+' ~/Documents/secret/claimflow/.env | wc -l` prints `3`. Expected: `3`.

- [ ] **Step 3: Write both evidence files** with the exact shapes above (hash = SHA-256 of `g3-dossier.json`), then commit:

```bash
git add evidence/day-1/g3-ratified.json evidence/day-1/g7-reviewers.json
git commit -m "chore(gates): record G3 watchlist ratification and G7 reviewer roster"
```

### Task 24: Gate G4 — bucket depth on real data

**Blocked by:** Task 23

**Files:**
- Create: `scripts/gate-bucket-depth.ts`, `evidence/day-1/g4-bucket-depth.json`

**Interfaces:**
- Consumes: `buildDossier` (Task 5), `buildBuckets`/`completeBucketCount` (Task 4); reads `WATCHLIST_1_ID..WATCHLIST_3_ID` via `requireEnv` (Task 6); uses the Task 8 client's `marketChart` (≥3 s spacing enforced by the limiter) and validates via `MarketChartSchema`.
- Produces: `evidence/day-1/g4-bucket-depth.json`: `{ members: [{ rwaId, targetIssuerId, coinIds: number, baseHour: string, completeBuckets: number, gradeAEligible: boolean }] }`.

- [ ] **Step 1: Run the gate** — `pnpm tsx scripts/gate-bucket-depth.ts`. For each ratified member: resolve the cohort via `buildDossier`, fetch `/coins/{id}/market_chart?vs_currency=usd&days=7&interval=hourly` per cohort coinId, build buckets, record `completeBuckets` and the window base hour. Pass criterion (SPEC §3.1 G4): "≥ 100 complete hourly buckets for the chosen cohort on real data" for **every** member; `gradeAEligible = completeBuckets ≥ 144` (§7.2). **Fail action:** "Re-select or accept a no-claim edition" — BLOCKED to RECTOR.

- [ ] **Step 2: Commit**

```bash
git add scripts/gate-bucket-depth.ts evidence/day-1/g4-bucket-depth.json
git commit -m "chore(gates): record G4 bucket depth evidence"
```

### Task 25: Gate G5 — venue and corporate-action feasibility

**Blocked by:** Task 23

**Files:**
- Create: `scripts/gate-venue-feasibility.ts`, `evidence/day-1/g5-venue-feasibility.json`, `fixtures/cg/rwas-tickers-<rwaId>.json` (recorded per shortlisted member)

**Interfaces:**
- Consumes: `classifyVenue`, `VENUE_FLOORS`, `qualifiedVolume` (Task 5 — `classifyVenue` and its test live there); `RwasTickersSchema` (Task 3).
- Produces: `evidence/day-1/g5-venue-feasibility.json` — per-issuer `supported | unsupported` classification.

- [ ] **Step 1: Run the gate** — `pnpm tsx scripts/gate-venue-feasibility.ts`: per member per issuer, fetch tickers (≥3 s spacing), classify every venue, record per-issuer `supported | unsupported` with the exact failing datum (e.g. `venue X: last_fetch_at 23 min ago (> 5 min limit)`). Also probe the xStocks public multiplier endpoint for the target issuer — the exact URL is **unverified — confirm first**: search the xStocks docs for the multiplier endpoint in this step; record `sourceUrl` + observed shape, or classify the issuer's corporate-action check as `manual-review` with the documented page URL (never guess a field the RPC/docs do not expose). Write `evidence/day-1/g5-venue-feasibility.json`. Pass criterion (§3.1 G5): "Every issuer classified supported/unsupported." **Fail action:** "Exclude and record; never guess."

- [ ] **Step 4: Commit**

```bash
git add scripts/gate-venue-feasibility.ts evidence/day-1/g5-venue-feasibility.json fixtures/cg
git commit -m "chore(gates): record G5 venue feasibility classification and fixtures"
```

### Task 26: Gate G6 — live quote and RPC evidence run

**Blocked by:** Task 23

**Files:**
- Create: `scripts/gate-quote-rpc.ts`, `evidence/day-1/g6-quote-rpc.json`, `fixtures/jupiter/order.json`, `fixtures/solana/get-account-info.json`, `fixtures/solana/get-token-supply.json`, `fixtures/cg/onchain-pools.json`, `fixtures/cg/onchain-info.json`, `fixtures/cg/onchain-trades.json`

**Interfaces:**
- Consumes: `fetchQuoteOrder`, `verifyMint`, `parseScaledUiAmount`, `assertRpcHostAllowed` (Task 11); the target's `solanaAddress` from the ratified dossier (Task 5).
- Produces (consumed by Task 8's schema re-check): the sanitized live fixtures above with `_meta` headers.

- [ ] **Step 1: Run the live gate** — `pnpm tsx scripts/gate-quote-rpc.ts`: for the judge-path member's target issuer — resolve mint from the Task 5 dossier's `solanaAddress`; `fetchQuoteOrder` ($100, decimals from `getTokenSupply` after a first `verifyMint` pass); `verifyMint` again recording both slots; also fetch and record the target's onchain context (`pools?include=base_token,quote_token,dex` first page, `info`, `trades?trading_period=1d&include_anomalous=false`) as the sanitized fixtures listed above; re-parse every recorded fixture with the Task 3/Task 8 zod schemas and assert a pass (live-shape evidence); record `evidence/day-1/g6-quote-rpc.json` `{ quote: { ok, difference, tolerance }, mint: { status, accountSlot, supplySlot, decimals }, rpcUrlLabel }`. Pass criterion (§3.1 G6): "One quote + both RPC calls succeed, slot recorded." **Fail action:** "Stop-and-fix on provider access" — BLOCKED.

- [ ] **Step 2: Commit**

```bash
git add scripts/gate-quote-rpc.ts evidence/day-1/g6-quote-rpc.json fixtures/jupiter fixtures/solana fixtures/cg/onchain-pools.json fixtures/cg/onchain-info.json fixtures/cg/onchain-trades.json
git commit -m "chore(gates): record G6 live quote and RPC evidence"
```

### Task 27: RECTOR-gated — D-GATE DNS wiring

**RECTOR-GATED:** RECTOR attaches `claimflow.rectorspace.com` to the project's production (Vercel project → Domains, assigned to Production) and creates the Cloudflare CNAME record the project shows — or pre-authorizes the controller's `vercel alias set` (unverified — confirm first that it pins the domain to the Production Branch).

**Files:**
- Create: `evidence/day-1/dgate-dns.md`

- [ ] **Step 1: Verify resolution** — `dig +short claimflow.rectorspace.com` returns a Vercel address (non-empty). **Fail action (ADR-014):** "if the domain is delayed, deployment blocks rather than falling back to a placeholder origin" — BLOCKED; Task 28's production checks wait on this.

- [ ] **Step 2: Record and commit** — `evidence/day-1/dgate-dns.md` with the check output and date; `git add evidence/day-1/dgate-dns.md && git commit -m "chore(gates): record D-GATE DNS wiring"`.

---


## Phase 4 — Batch 1 close — server core, surfaces, gates

Controller-run boundary: suite green, push, PR, preview and production checks, landing shots, first cycle.

### Task 28: BATCH-BOUNDARY — batch 1 close (server core, public surfaces, gates)

**BATCH-BOUNDARY:** batch 1 close — server core, public surfaces, and the Day-1 gates. Controller-run; implementers never push.

- [ ] **Step 1: Full suite green in the worktree** — `pnpm test && pnpm lint && pnpm typecheck && pnpm build` — all exit 0.
- [ ] **Step 2: Push the branch** — `git -C W push -u origin feat/claimflow-build`.
- [ ] **Step 3: Preview verified** — newest `READY` deployment of `feat/claimflow-build` found via `vercel ls claimflow --scope rectors-primary-workspace --format json`; `vercel inspect <url> --scope rectors-primary-workspace` shows Ready; `vercel curl https://<preview-url>/api/watchlist` returns well-formed JSON (rows may still be empty pre-cycle — the 3-row assertion is Step 5b); `vercel curl https://<preview-url>/api/health/db` returns `{"ok":true,…}` (proves Neon pooled connectivity + lease single-flight round-trip).
- [ ] **Step 4: Open and merge the PR** — `gh pr create --repo RECTOR-LABS/claimflow --base main --head feat/claimflow-build --title "claimflow: batch 1 — server core" --body-file <WS>/pr-body-batch-1.md` (scope, task list with commit range, verification evidence; no AI attribution), then `gh pr merge <n> --repo RECTOR-LABS/claimflow --merge` (never squash; branch kept).
- [ ] **Step 5: Production verified** — `vercel inspect <production-url> --scope rectors-primary-workspace` → Ready (Task 27's D-GATE must be green first); `vercel curl https://claimflow.rectorspace.com/api/watchlist` returns well-formed JSON (the 3-row assertion is Step 5b, after `run-cycle.ts` materializes the rows); record that Vercel detected the framework (preset no longer "Other") and, if discoverable, the runtime Node version — a mismatch with the 26.x pin becomes a RECTOR-gated dashboard change.
- [ ] **Step 5a: Capture the landing screens** — locally: `pnpm build && pnpm start`, then `node scripts/capture-landing.mjs` (Playwright, chromium — the script and dev-dep landed in Task 22): screenshot `/` at 1280×800 in light (default) and dark (`.dark` on `<html>`) → commit `docs/design/shots/landing-1280x800.png` and `docs/design/shots/landing-1280x800-dark.png`. The hero's headline, one sentence and primary action must be visible without scrolling (hallmark Floor 44b).
- [ ] **Step 5b: Materialize watchlist rows and the first cycle** — run `DATABASE_URL=<prod pooled> pnpm tsx scripts/run-cycle.ts` once against production (value never printed): materializes the three fail-closed rows and records the first evaluation cycle; `vercel curl https://claimflow.rectorspace.com/api/watchlist` then returns JSON with 3 rows.
- [ ] **Step 6: Record free-tier usage in the ledger** — Neon Free measured usage (storage + compute from `vercel integration resource inspect` / Neon console) as `Batch 1: Neon Free usage recorded — <values>`; primary checkout `git -C R pull --ff-only`.

- [ ] **Step 7: Controller note for the slate** — this boundary's shots feed the cross-lane register-divergence review (slate C.9); the controller dispatches the reviewer and writes per-lane notes into CARRY before Task 29 is dispatched.
---




## Phase 5 — Publication, evidence, embed, editor (SPEC-BE §9/§12/§15 + SPEC-FE)

SPEC-BE §9 publication states, §12 evidence surfaces, §15 prose; the script-free embed; the editor flow; a11y. Ends at the batch-2 boundary (Task 38).

### Task 29: Publication service — immutable versions, evidence route, §9.3 states

**Files:**
- Create: `src/lib/pipeline/publish.ts`, `src/app/api/evidence/[claimId]/route.ts`, `scripts/export-evidence.ts`
- Test: `tests/unit/publication.test.ts`

**Interfaces:**
- Consumes: `buildEvidenceBundle`/`canonicalBundleHash` (Task 13); repos; the evaluation-rendered `claimSentence` (Task 12) for the rendered edition payload.
- Produces (consumed by Tasks 31, 32, 33, 36, and wired into Task 17's `PublishPort`): `publishClaim(claimId: string, mode: "pinned" | "latest-verified", editor: string, deps): Promise<Publication>` — §9.3 state machine: `VERIFIED` candidate → `PUBLISHED_PINNED` (byte-for-byte immutable) or `PUBLISHED_LATEST_VERIFIED` (new version + own `asOf` only from a **new** `VERIFIED` evaluation — an attempt backed only by a cache refresh is rejected); rejected candidates store a §9.2 reason code; superseded publications are linked, never deleted or rewritten. `publishClaim` also (a) reads the committed `evidence/day-1/g7-reviewers.json` and throws `ReviewerNotNamedError` when the `editorial` entry is empty — the G7 fail action "no publication without a named reviewer" enforced at the gate; (b) writes `reviewedBy`/`reviewedAt` and `Publication.createdBy` from the roster; (c) inserts the §7 `claim_editions` composition row (`claimId`, `publicationId`, `editionId`, `evidenceBundleHash`, `canonicalUrl`); (d) builds + stores the `evidence_bundles` row (hash-chained to the previous publication's `bundleHash`). Task 17's editor routes call this through the injected `PublishPort`; this task's commit also wires the real implementation into the route factories and adds the route-level test. `GET /api/evidence/[claimId]` route: serves the stored bundle JSON with `Cache-Control: public, max-age=31536000, immutable` and the §11.1 embed CSP headers; 404 JSON for unknown ids — Task 35's middleware rewrites the public URL `/evidence/{claimId}.json` onto it (a `page.tsx` and a `route.ts` cannot share the `/evidence/[claimId]` segment in App Router; the public `.json` URL is preserved verbatim for README §11). `pnpm tsx scripts/export-evidence.ts` writes committed copies of all published bundles to `evidence/public/{claimId}.json` (the repo-committed pinned bundle README §11 promises) and asserts each file's `bundleHash` matches the DB row.

- [ ] **Step 1: Write the failing tests** — `pinned publication is byte-for-byte immutable` (second `publishClaim(claimId, "pinned")` throws; mutating the stored `canonicalHtml` via the repo is rejected); `latest verified gains a version only from a new verified evaluation` (attempt with `cacheStatus: "STALE_CACHE"` input rejected); `superseded publications are linked never deleted`; `evidence route serves the stored bundle with immutable cache headers` (handler test: status 200, body parses, `bundleHash` matches, headers assert); `evidence route 404 is a designed JSON error`; `export script writes hash-matching committed copies` (tmp dir); `publish without a named editorial reviewer is rejected` (`ReviewerNotNamedError`); `claim editions composition row is written with the canonical url`; `approve publishes latest verified and records the reviewer` (route-level, stub port swapped for the real one).

- [ ] **Step 2: Run to verify red** — `pnpm test tests/unit/publication.test.ts`. Expected: FAIL (modules or components missing).
- [ ] **Step 3: Implement** the modules/components per the Interfaces block.
- [ ] **Step 4: Run to verify green** — `pnpm test tests/unit/publication.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/pipeline/publish.ts src/app/api/evidence src/app/api/editor scripts/export-evidence.ts tests/unit/publication.test.ts
git commit -m "feat(publication): immutable versions, hash-chained bundles, evidence route"
```

### Task 30: Prose module — templates, number-preservation diff test, no-claim edition

**Files:**
- Create: `src/lib/prose/no-claim.ts`
- Modify: `src/lib/prose/templates.ts` (created in Task 12 with the claim-sentence template — this task adds the weekly-note renderer and keeps the template the single source)
- Test: `tests/unit/prose.test.ts`

**Interfaces:**
- Consumes: `ClaimCandidate`/claim JSON via `EditionDraft` (Task 14); `formatPct`/`formatRobustScore`/`formatAge` (Task 6).
- Modifies only: adds the weekly-note and no-claim renderers (`renderClaimSentence(claim)` itself is owned by Task 12 and already exists). Produces (consumed by Tasks 33, 36): `renderWeeklyNote(draft: EditionDraft): string` and `renderNoClaimEdition(draft: EditionDraft): string` — both take the stored `EditionDraft` Task 14 persists (the shape `EditionResponseSchema.draft` serves); the pinned claim-sentence template they quote: `"At {asOfTime} UTC, {issuerName}'s cumulative path since the shared base hour was {divergencePct} {below|above} the median path of {peerCount} other wrappers for the same {rwaName} — a {robustScore1dp}-robust-sigma departure from its own seven-day divergence pattern. {persistenceCount} fresh snapshots agreed, and an independent $100 Solana quote agreed within tolerance. This is a dislocation to investigate, not a trading instruction."` (every `{…}` substituted from computed JSON; `formatPct`/`formatRobustScore` outputs). The weekly-note Markdown skeleton: edition title, claim sentence, divergence paragraph, methodology link, attribution line. The no-claim edition renderer opens with the evidence-bar statement "The target did not meet the evidence bar this week.", then per-member rejection reasons in the gallery's voice, then the "state of the evidence" aggregate (structural breaks count, stale venue count, cohort spread percentiles, bucket counts — all deterministic facts from the cycle), then methodology + attribution. `PROHIBITED_TERMS = ["mispricing", "arbitrage", "fair value gap", "expected reversion", "buy", "sell"]`.

- [ ] **Step 1: Write the failing tests** — `every rendered number timestamp and issuer name string-matches the claim JSON` (render with a fixture claim; for each of `divergencePct`, `robustScore1dp`, `persistenceCount`, `asOfTime`, `issuerName`, `rwaName`: the exact string appears in the output); `prohibited terms never appear` (each of the six strings asserted absent); `claim sentence ends with the dislocation clause`; `no claim edition opens with the evidence bar statement and lists every member's rejection reason` (fixture all-no-claim cycle → each member's §9.2 reason present); `state of the evidence block carries deterministic aggregates`.

- [ ] **Step 2: Run to verify red** — `pnpm test tests/unit/prose.test.ts`. Expected: FAIL (modules or components missing).
- [ ] **Step 3: Implement** the modules/components per the Interfaces block.
- [ ] **Step 4: Run to verify green** — `pnpm test tests/unit/prose.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/prose tests/unit/prose.test.ts
git commit -m "feat(prose): deterministic templates with number-preservation contract"
```

### Task 31: Evidence inspector — `/evidence/[claimId]`

**Files:**
- Create: `src/app/evidence/[claimId]/page.tsx`, `src/components/evidence/bundle-tree.tsx`, `src/components/evidence/provenance-table.tsx`, `src/components/evidence/recompute-guide.tsx`
- Test: `tests/component/evidence-inspector.test.ts`

**Interfaces:**
- Consumes: the bundle via `apiFetch` against `GET /api/evidence/{claimId}` (Task 29 — the middleware rewrite serves the same payload at the public `/evidence/{claimId}.json`); `EvidenceBundleV1` (Task 13); attribution (Task 19).
- Produces: `<BundleTree bundle>` — shadcn Accordion over the bundle's sections (claim, cohort, buckets, computed, sourceCalls, quoteCheck, mintCheck, corporateAction) with the `accordion-down/up` animations + reduced-motion fallback; `<ProvenanceTable sourceCalls>` — per-field provenance with `cacheStatus` badges; `<RecomputeGuide>` — the §12 public recomputation procedure rendered from `docs/` copy: re-derive divergence/score/persistence from `buckets` + `cohortHash` + `formulaVersion`; copy-to-clipboard on the bundle JSON (no `document.execCommand` — use the clipboard API in a client island).

- [ ] **Step 1: Write the failing tests** — `bundle tree renders every section`; `missing bundle renders a designed state` (404 → EmptyScreen naming the claim, never blank); `stale cache bundle shows visible age and cannot-create-claim copy`; `revision links list changed buckets when present`; `recompute guide renders the section 12 procedure`; `attribution present` (rendered adjacent to the JSON viewer on the inspector page — the bundle JSON itself stays field-exact per SPEC-BE §12, so the JSON carries no attribution field); `publication renders reviewedBy next to the evidence hash`; `axe zero critical or serious`.

- [ ] **Step 2: Run to verify red** — `pnpm test tests/component/evidence-inspector.test.ts`. Expected: FAIL (modules or components missing).
- [ ] **Step 3: Implement** the modules/components per the Interfaces block.
- [ ] **Step 4: Run to verify green** — `pnpm test tests/component/evidence-inspector.test.ts`. Expected: PASS.

- [ ] **Step 5: sloplint** — `… src/components/evidence src/app/evidence --scope app --genre editorial` → zero `FAIL`. Register traits expressed: monochrome-first document layout for the bundle tree, serif display headings over Inter body, `tabular-nums` hashes and provenance values in right-aligned tables, status pairs only on `cacheStatus` badges.

- [ ] **Step 6: Commit**

```bash
git add src/app/evidence src/components/evidence tests/component/evidence-inspector.test.ts
git commit -m "feat(evidence): inspector with bundle tree, provenance, recompute guide"
```

### Task 32: Embed — `/embed/[claimId]`, script-free, brand-var injection

**Files:**
- Create: `src/app/embed/[claimId]/route.ts` (a **Route Handler**, not a `page.tsx` — a page renders inside `src/app/layout.tsx` and Next injects hydration/flight-data `<script>` tags that can never satisfy the zero-script contract), `src/components/embed/embed-card.tsx`, `src/components/embed/svg-chart.tsx`, `src/lib/embed/theme.ts`, `src/app/embed/t/[claimId]/route.ts`, `scripts/build-embed-assets.ts`, `tests/component/embed.test.ts`
- Modify: `package.json` (`"prebuild": "pnpm tsx scripts/build-embed-assets.ts"` and the same script under `predev` — Vercel's runtime FS is read-only, so **every** embed static asset is generated at build time, never by publish at runtime)

**Interfaces:**
- Consumes: `ClaimCard` anatomy (Task 22) re-rendered as server markup; `EvidenceBundleV1` (Task 13); publish (Task 29).
- Produces (consumed by Task 36's demo and the submission shots): `brandRamp(hex: string): { primary, primaryEmphasis, primarySubtle, primaryText }` in `theme.ts` — validates/normalizes the hex, deterministic lighten/darken map, `primaryText` auto-picked black/white by WCAG luminance contrast ≥ 4.5:1; `<EmbedCard claim bundle, classNames?: Partial<Record<"card" | "claimSentence" | "verificationRow" | "counterargument" | "attribution", string>>>` — server-rendered markup consuming only CSS vars (zero imports from `components/ui`), card anatomy mirrored manually (§1.5) with the same `classNames` escape hatch as `<ClaimCard>` merged last via `cn()`, SVG polyline divergence chart server-side, stale banner with visible age when the newest evaluation is stale/missing, evidence link, attribution, synthetic watermark when `bundle._meta.synthetic`; `/embed/t/[claimId]` route serving `text/css` per request (no FS) with the per-edition brand vars on the embed scope — `:root .cf-embed { … }` from `issuers.brandColor` and `.dark .cf-embed { … }` from `darkBrandColor` (shadow-DOM-compatible); an issuer without a stored brand color falls back to the token `--primary` (the seed sets `issuers.brandColor`); `scripts/build-embed-assets.ts` generates at build time: `public/embed/tokens.css` — the token declarations from `styles/tokens.css` scoped under the shared root class **`.cf-embed`** for the embed. The embed's display face is the **system serif stack** (`--font-display-embed: Georgia, 'Times New Roman', serif`) — no web fonts: the frozen §11.1 embed CSP has `default-src 'none'` and no `font-src`, so self-hosted woff2 would be blocked (see Spec conflicts ruled, R5 — a `font-src 'self'` amendment stays pending RECTOR ratification; the system serif is explicitly permitted by SPEC-FE §9). The embed `<article class="cf-embed">` renders via `renderToStaticMarkup(<EmbedCard …/>)` inside a standalone `<!DOCTYPE html>` document with `Content-Type: text/html; charset=utf-8` — zero site chrome, zero `<script>`, zero `<style>`, zero `style=`, exactly two `<link rel="stylesheet">` tags (`/embed/tokens.css`, `/embed/t/{claimId}`).

- [ ] **Step 1: Write the failing tests** — `handler output contains zero script tags` (render the route handler with a fixture claim; the HTML string has no `<script` and no `__next_f` flight data); `zero style attributes and zero style elements`; `standalone doctype charset and content type`; `links exactly two stylesheets tokens and per edition brand`; `embed numbers string-match the bundle` (every formatted number/timestamp/issuer name in the embed HTML appears verbatim in the bundle's claim fields); `brand ramp picks readable primary text` (hex #ffffff → `primaryText` is black; #000000 → white; a mid color keeps ≥ 4.5:1); `payload stays under 50kb` (fixture card HTML `length < 51200`); `attribution and evidence link are present`; `stale banner shows age when newest evaluation is stale`; `synthetic watermark renders for synthetic bundles`.

- [ ] **Step 2: Run to verify red** — `pnpm test tests/component/embed.test.ts`. Expected: FAIL (modules or components missing).
- [ ] **Step 3: Implement** the modules/components per the Interfaces block.
- [ ] **Step 4: Run to verify green + build assets** — `pnpm test tests/component/embed.test.ts`. Expected: PASS. Then `pnpm build` (runs `prebuild`): exits 0 with `public/embed/tokens.css` present (`test -f`), scoped under `.cf-embed` and free of any `@font-face`.

- [ ] **Step 5: sloplint** — `… src/components/embed src/app/embed src/lib/embed --scope app --genre editorial` → zero `FAIL`. No animation anywhere in the embed (Floor 7 + §11.4). Register traits expressed: monochrome-first citation card, system-serif claim sentence (subset-serif option recorded as pending RECTOR), 2xl card radius at 360px, `tabular-nums` numerals, evidence link one click away.

- [ ] **Step 6: Commit**

```bash
git add src/app/embed src/components/embed src/lib/embed scripts/build-embed-assets.ts public/embed package.json tests/component/embed.test.ts
git commit -m "feat(embed): script-free route-handler card, build-time scoped tokens, brand vars"
```

### Task 33: Weekly edition page + editor edition approval UI

**Files:**
- Create: `src/app/editions/[week]/page.tsx`, `src/components/edition/edition-body.tsx`, `src/components/edition/state-of-evidence.tsx`, `src/app/editor/editions/[week]/page.tsx`, `src/components/editor/prose-form.tsx`, `src/components/editor/reject-dialog.tsx`, `src/components/editor/originality-rubric.tsx`, `src/components/editor/command-palette.tsx`
- Modify: `src/app/layout.tsx` (mounts the command palette)
- Test: `tests/component/edition-editor.test.ts`

**Interfaces:**
- Consumes: `EditionResponseSchema` (Task 16 — structured `draft` JSON); `renderWeeklyNote(draft: EditionDraft)`/`renderNoClaimEdition(draft: EditionDraft)` (Task 30), Markdown rendered with `marked` and sanitized with `dompurify` (server-side, `SPEC-BE.md` §14); `POST/PATCH /api/editor/*` incl. `POST /api/editor/editions/{week}/approve` (Task 17); sonner + Command (Task 18).
- Produces: `<EditionBody>` — typography-prose rendering `renderWeeklyNote(draft)`/`renderNoClaimEdition(draft)` output (Markdown → HTML) + attribution + editor-checklist block; `<StateOfEvidence aggregates>` — BarList micro-viz of rejection/staleness breakdowns (§6 UIUX); editor page: `<ProseForm fields>` — prose fields editable, computed fields rendered read-only (double immutability), sonner `toast.promise` on save; `<RejectDialog>` — reason code required, options are the §9.2 enum; `<OriginalityRubric>` — five questions × RadioGroup 0–2, live total, publish button disabled under 8/10 or any zero; `<CommandPalette>` — ⌘K dialog (cmdk) over watchlist/workspace/claims/editor routes with Kbd chips; wired into `src/app/layout.tsx`.

- [ ] **Step 1: Write the failing tests** — `edition page renders body markdown with attribution`; `no claim week renders the state of the evidence aggregates`; `prose fields enabled computed fields disabled`; `rubric total is live and publish disabled under 8 or with any zero` (totals 7 → disabled; one zero with total 9 → disabled; 8 clean → enabled); `reject dialog requires a reason code`; `approve edition action posts and surfaces the canonical url`; `command palette opens with cmd k and lists routes`; `axe zero critical or serious` on both pages.

- [ ] **Step 2: Run to verify red** — `pnpm test tests/component/edition-editor.test.ts`. Expected: FAIL (modules or components missing).
- [ ] **Step 3: Implement** the modules/components per the Interfaces block.
- [ ] **Step 4: Run to verify green** — `pnpm test tests/component/edition-editor.test.ts`. Expected: PASS.

- [ ] **Step 5: sloplint** — `… src/components/edition src/components/editor src/app/editions src/app/editor --scope app --genre editorial` → zero `FAIL`. Register traits expressed: edition typography at prose measure with serif display title, `state of the evidence` aggregates as Tremor BarList micro-viz only, rubric/reject dialogs on the 8-state control matrix with `scale-in` + reduced-motion fallbacks.

- [ ] **Step 6: Commit**

```bash
git add src/app/editions src/app/editor/editions src/components/edition src/components/editor src/app/layout.tsx tests/component/edition-editor.test.ts
git commit -m "feat(edition): weekly edition page, prose-only editor, rubric gate, command palette"
```

### Task 34: Editor screens — login, watchlist ratify, cohort ratify, terms review, claims review

**Files:**
- Create: `src/app/editor/login/page.tsx`, `src/app/editor/watchlist/page.tsx`, `src/app/editor/cohort/page.tsx`, `src/app/editor/issuers/page.tsx`, `src/app/editor/claims/[claimId]/page.tsx`, `src/components/editor/login-form.tsx`, `src/components/editor/dossier-review.tsx`, `src/components/editor/terms-review-table.tsx`, `tests/component/editor-screens.test.ts`
- Guard note: no middleware in this task — Task 35 owns `src/middleware.ts`; every editor page here redirects server-side via `requireEditor`.

**Interfaces:**
- Consumes: `requireEditor`/`createEditorSession` (Task 17); editor API routes (Task 17); `StatusState` (Task 19); dossier shape (Task 5).
- Produces: login page (password form → `POST /api/editor/login`, redirect to `/editor/watchlist`); `<DossierReview dossiers>` — the §3.4 ranked dossier rendered before freeze (issuers, floors passed, Solana markers, aggregate volume), "Ratify watchlist" → `POST /api/editor/watchlist/ratify`; cohort page per member with "Freeze cohort" → `POST /api/editor/cohort/ratify` (shows the `cohortHash` that will be pinned); `<TermsReviewTable>` — per-issuer terms URL, reviewer, timestamp, `POST /api/editor/issuer/terms-review`; claims review page — `<ClaimCard>` + Approve/Reject + rubric (Task 33 components), corporate-action warning rendered when activation ≤ 24 h.

- [ ] **Step 1: Write the failing tests** — `login form posts and redirects on success`; `unauthenticated editor page redirects to login` (`requireEditor` null → redirect); `dossier review renders ranked order with floors and solana markers`; `ratify posts the three member ids`; `terms review records reviewer and timestamp`; `claims review renders the card with approve reject and rubric`; `axe zero critical or serious` on login + watchlist.

- [ ] **Step 2: Run to verify red** — `pnpm test tests/component/editor-screens.test.ts`. Expected: FAIL (modules or components missing).
- [ ] **Step 3: Implement** the modules/components per the Interfaces block.
- [ ] **Step 4: Run to verify green** — `pnpm test tests/component/editor-screens.test.ts`. Expected: PASS.

- [ ] **Step 5: sloplint** — `… src/app/editor src/components/editor --scope app --genre editorial` → zero `FAIL`. Register traits expressed: dossier review as a serif-headed document (the citation, not a dashboard), Field-kit forms on the 8-state control matrix, computed fields visibly read-only (numbers are computed, prose is approved), kbd-chip affordances from the dub vocabulary.

- [ ] **Step 6: Commit**

```bash
git add src/app/editor src/components/editor tests/component/editor-screens.test.ts
git commit -m "feat(editor): login, dossier ratification, terms review, claims review screens"
```

### Task 35: CSP middleware + security headers + cron protection

**Files:**
- Create: `src/middleware.ts`, `src/lib/csp.ts`
- Modify: `next.config.ts` (route-scoped headers), `src/app/layout.tsx` (`await connection()` from `next/server` — with nonce CSP, **all pages must render dynamically**: statically pre-rendered pages carry a build-time nonce that matches no runtime request)

**Interfaces:**
- Consumes: the §11 CSP matrices (Global Constraints).
- Produces: `nonceCsp(nonce: string): string` in `csp.ts` — the app-surface policy verbatim: `script-src 'self' 'nonce-{n}' 'strict-dynamic'; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`; middleware applies it — the nonce is `Buffer.from(crypto.randomUUID()).toString("base64")` per the Next.js 15 CSP guide, and middleware sets **both** the response `Content-Security-Policy` and the forwarded **request** headers (`x-nonce` + `Content-Security-Policy` via `NextResponse.next({ request: { headers: requestHeaders } })` — Next 15 parses the request CSP during SSR to attach the nonce to framework/flight scripts) — on all routes **except** the matcher-excluded `/embed/:path*`, `/api/cron/:path*`, `/_next/static`, and public files, **and** rewrites the public evidence URL `/evidence/:path*.json` → `/api/evidence/:path*` (Task 29's route; the `.json` path never hits the inspector page) — the rewrite returns `NextResponse.rewrite(...)` **immediately, before any nonce/CSP headers are attached**, so the embed-surface policy from `next.config.ts` is never overwritten by the app policy; `next.config.ts` `headers()` applies the embed-surface policy verbatim (`default-src 'none'; img-src 'self'; style-src 'self'; script-src 'none'; connect-src 'none'; frame-ancestors *`) to `/embed/:path*` and `/evidence/:path*.json` (headers evaluate on the pre-rewrite path).

- [ ] **Step 1: Write the failing tests** — `tests/unit/csp.test.ts`: `app csp carries nonce and strict dynamic`; `embed csp matches the section 11.1 policy exactly` (string equality against the policy above); `middleware skips embed and cron paths` (matcher config asserted + a request-level test with constructed Request/next()); `middleware rewrites evidence json to the api route` (`/evidence/abc.json` → destination `/api/evidence/abc`) and attaches no app CSP on that path; `middleware forwards csp and nonce on request headers`; `middleware sets the nonce header on app routes`; `layout opts into dynamic rendering` (`connection()` import asserted).

- [ ] **Step 2: Run to verify red** — `pnpm test tests/unit/csp.test.ts`. Expected: FAIL (modules or components missing).
- [ ] **Step 3: Implement** the modules/components per the Interfaces block.
- [ ] **Step 4: Run to verify green** — `pnpm test tests/unit/csp.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/middleware.ts src/lib/csp.ts src/app/layout.tsx next.config.ts tests/unit/csp.test.ts
git commit -m "feat(security): per-surface CSP with middleware nonce and embed exemptions"
```

### Task 36: Seed demo edition — synthetic, visibly labeled

**Files:**
- Create: `scripts/seed-demo.ts`, `tests/helpers/synthetic-fixtures.ts`
- Modify: `tests/unit/evidence-bundle.test.ts` — the Task 13 exactness test gains `_meta` as the one permitted extra key (this task updates it); the seed flows through the real publish service.

**Interfaces:**
- Consumes: `buildEvidenceBundle` (Task 13), `publishClaim` (Task 29), prose templates (Task 30); fixture cohort/claim data built offline (never calls a live provider).
- Produces: the fixed seed claim `claimId: "seed-demo-001"` with `evidence_bundles` row carrying `_meta: { synthetic: true, label: "synthetic demonstration data — never observed market data" }` inside the bundle's non-schema extension slot (`schemaVersion` stays `"1"`; `_meta` is an allowed extra, asserted in the Task 13 exactness test as the one permitted extra key — update that test here); the embed renders the watermark (Task 32). Run: `pnpm tsx scripts/seed-demo.ts` against the dev `DATABASE_URL`; the controller runs the same script with the production URL at the Task 38 boundary (value never printed).

- [ ] **Step 1: Write the failing test** — `tests/unit/seed-demo.test.ts`: `seed builds a verifiable synthetic claim through the real pipeline` (fixtures → `evaluateMember`-shaped candidate with a passing gate set); `bundle carries the synthetic meta and watermark flag`; `prohibited terms absent and numbers string-match` (reuse the Task 30 assertions against the rendered sentence); `seed is idempotent` (second run upserts, never duplicates).

- [ ] **Step 2: Run to verify red** — `pnpm test tests/unit/seed-demo.test.ts`. Expected: FAIL (modules or components missing).
- [ ] **Step 3: Implement** the modules/components per the Interfaces block.
- [ ] **Step 4: Run to verify green** — `pnpm test tests/unit/seed-demo.test.ts`. Expected: PASS.

- [ ] **Step 5: Run against the dev database and verify** — start the dev server (`pnpm dev` or `pnpm build && pnpm start`), run `pnpm tsx scripts/seed-demo.ts`, then `curl -s http://localhost:3000/api/claims/seed-demo-001` returns 200 with the immutable fields, and `curl -s http://localhost:3000/evidence/seed-demo-001.json | jq -r .bundleHash` equals the hash in `evidence/public/seed-demo-001.json`.

- [ ] **Step 6: Commit**

```bash
git add scripts/seed-demo.ts tests/helpers/synthetic-fixtures.ts tests/unit/seed-demo.test.ts tests/unit/evidence-bundle.test.ts evidence/public/seed-demo-001.json
git commit -m "feat(demo): synthetic labeled seed edition through the real pipeline"
```

### Task 37: A11y sweep + keyboard walkthrough + embed payload e2e

**Files:**
- Create: `tests/a11y/routes.a11y.test.ts`, `tests/e2e/writer-flow.spec.ts`, `playwright.config.ts`
- Modify: `vitest.config.ts` (exclude `tests/e2e` and `tests/a11y` from the default project if they need the browser — a11y stays in vitest/jsdom)

**Interfaces:**
- Consumes: every page component (Tasks 18–22 and 29–34) with mocked `apiFetch` (vi.mock) for the vitest axe suite; the local production build for the Playwright spec.

- [ ] **Step 1: Write the failing a11y tests** — `tests/a11y/routes.a11y.test.ts` renders each of the eight public routes + editor login in jsdom with seeded fixtures and runs axe-core: `zero critical or serious violations on every route` (parametrized over the route list). Keyboard: `focus visible on every interactive element` (axe `focusable-content`/`focus-order` rules cover it) — plus one explicit walkthrough test: tab order over the watchlist page reaches the methodology link, budget widget and each row link in DOM order.

- [ ] **Step 2: Write the Playwright spec (local-only)** — `tests/e2e/writer-flow.spec.ts`, run manually with `pnpm exec playwright test` against `pnpm start`: `five minute writer flow` (watchlist → workspace → evaluation → claim/no-claim → evidence — asserts each screen renders its designed state, ≥ 1 failure-path state forced via a seeded `STALE_CACHE` claim); `embed has zero script tags in a real browser` (page.evaluate on the embed route); `embed fits 360px without horizontal scroll` (`document.documentElement.scrollWidth <= 360`).

- [ ] **Step 3: Verify green** — `pnpm test tests/a11y/routes.a11y.test.ts` PASS; `pnpm build && pnpm start &` + `pnpm exec playwright test` PASS (stop the server after).

- [ ] **Step 4: Commit**

```bash
git add tests/a11y tests/e2e playwright.config.ts vitest.config.ts
git commit -m "test(a11y): axe sweep on all routes, keyboard walkthrough, embed e2e"
```

### Task 38: BATCH-BOUNDARY — batch 2 close (publication, embed, editor)

**BATCH-BOUNDARY:** batch 2 close. Controller-run.

- [ ] **Step 1: Full suite green** — `pnpm test && pnpm lint && pnpm typecheck && pnpm build`.
- [ ] **Step 2: Push, preview, PR, merge, production, pull** — Task 28 protocol; preview checks: `vercel curl https://<preview-url>/embed/seed-demo-001` → 200 HTML; `vercel curl https://<preview-url>/evidence/seed-demo-001.json` → 200 JSON; production checks after merge: seed the production database (`DATABASE_URL=<prod pooled> pnpm tsx scripts/seed-demo.ts` run by the controller in the worktree — the URL value is never printed or logged), then `vercel curl https://claimflow.rectorspace.com/api/claims/seed-demo-001` → 200; `vercel curl https://claimflow.rectorspace.com/embed/seed-demo-001 | grep -ci '<script'` → `0`; `vercel curl https://claimflow.rectorspace.com/evidence/seed-demo-001.json | jq .schemaVersion` → `"1"`.
- [ ] **Step 3: Commit the production-exported evidence copy** — `scripts/export-evidence.ts` output for `seed-demo-001` committed if the bundle hash changed; `git -C R pull --ff-only`.

---


## Phase 6 — Brand assets (SPEC-UIUX §12; demo-blocking per ADR-014)

SPEC-UIUX §12 deliverables; the RECTOR-gated mark approval precedes every derived asset.

### Task 39: Logo set — layered-evidence mark, serif wordmark, lockups

**Files:**
- Create: `public/brand/mark.svg`, `public/brand/wordmark.svg`, `public/brand/lockup-horizontal.svg`, `public/brand/mark-dark.svg`, `public/brand/wordmark-dark.svg`, `public/brand/lockup-horizontal-dark.svg`, `docs/design/brand/previews.html`, `docs/design/brand/README.md`

**Interfaces:**
- Produces (consumed by Tasks 41–42): the §12 asset set — **Mark**: three stacked offset document/claim layers, the top layer carrying a single check-rule accent, drawn on a geometric grid, crisp 4px-scale radii, legible at 16px; **Wordmark**: "ClaimFlow" sentence-cased in the display serif (Source Serif 4), tight tracking, `currentColor` ink, no gradient, no drop shadow; **Lockup**: mark + wordmark horizontal; every asset monochrome `currentColor`-ready SVG with a light and a dark variant; the brand quad may tint the accent layer only. `docs/design/brand/previews.html` renders all six SVGs at 16px / 32px / native against both token backgrounds for the approval review; `docs/design/brand/README.md` records usage rules (no CoinGecko/GeckoTerminal marks mixed in; monochrome-first).

- [ ] **Step 1: Draw the SVG set** — hand-authored paths on a 24×24 grid for the mark (three 2px-radius offset rounded-rect layers + check rule), wordmark as `<text>`-converted paths or a font-derived outline; every file carries `fill="currentColor"` on the ink layers and `class="cf-accent"` on the accent layer (tinted via CSS only).

- [ ] **Step 2: Verify legibility** — `docs/design/brand/previews.html` opened at 16px: mark, monogram shapes and lockup stay distinct (the §12 hard requirement). Commit a rendered screenshot `docs/design/brand/previews-16px.png` (Playwright render of `previews.html` via a one-off `node -e` script using the Task 22 chromium install) as the legibility evidence.

- [ ] **Step 3: Commit**

```bash
git add public/brand docs/design/brand
git commit -m "feat(brand): layered-evidence mark, serif wordmark, lockups with previews"
```

### Task 40: RECTOR-gated — brand mark approval

**RECTOR-GATED:** RECTOR approves the layered-evidence mark + serif wordmark (previews under `docs/design/brand/previews.html`, including the 16px legibility evidence) or requests one revision. No task derives favicon or og-image from the mark before this approval.

**Files:**
- Modify: `docs/design/brand/README.md` (append the approval record)

- [ ] **Step 1: Record the approval** — `docs/design/brand/README.md` gains `{ approvedBy: "RECTOR", approvedAt: <date>, variant: <"as-drawn" | revision summary> }`. On a revision request: revise Task 39's SVGs first, re-present, then record.

- [ ] **Step 2: Commit**

```bash
git add docs/design/brand/README.md && git commit -m "chore(brand): record RECTOR mark approval"
```

### Task 41: Favicon set + monogram

**Files:**
- Create: `src/app/icon.svg`, `src/app/manifest.ts`, `public/brand/favicon.ico`, `public/brand/apple-touch-icon.png`, `public/brand/icon-192-maskable.png`, `public/brand/icon-512-maskable.png`, `public/brand/monogram.svg`, `scripts/build-favicons.ts`, `docs/design/brand/favicon-16px.png`

**Interfaces:**
- Consumes: the approved mark (Task 40).
- Produces: the §12 favicon deliverables — "CF" serif monogram in the mark's layer motif (`monogram.svg`, `currentColor`-ready, legible at 16px), SVG favicon (`src/app/icon.svg`, Next App Router convention), `favicon.ico` with 16px + 32px frames, `apple-touch-icon.png` 180×180, maskable PWA icons 192×192 + 512×512 (safe-zone padded, ink-on-paper for light and the dark pair where used); manifest wiring (`src/app/manifest.ts`) naming the maskable icons.

- [ ] **Step 1: Generate the raster set deterministically** — `sharp`-based script `scripts/build-favicons.ts` (dev-dep `sharp`): SVG → PNG at the exact sizes, maskable padding at 80% safe zone, `favicon.ico` via `sharp-ico`. Run `pnpm tsx scripts/build-favicons.ts` — committed outputs, script kept for regeneration.

- [ ] **Step 2: Verify** — 16px legibility check on `favicon.ico`'s 16px frame (screenshot at `docs/design/brand/favicon-16px.png`); `src/app/manifest.ts` lists both maskable icons with `"purpose": "maskable"`.

- [ ] **Step 3: Commit**

```bash
git add src/app/icon.svg src/app/manifest.ts public/brand scripts/build-favicons.ts docs/design/brand/favicon-16px.png
git commit -m "feat(brand): favicon set, CF monogram, maskable PWA icons"
```

### Task 42: og-image 1200×630 + README badge + social metadata

**Files:**
- Create: `public/brand/og-image.png` (1200×630), `public/brand/readme-badge.svg`, `src/app/opengraph-image.tsx`, `scripts/build-og-image.ts`
- Modify: `src/app/layout.tsx` (`metadataBase` + og/twitter metadata)

**Interfaces:**
- Consumes: the approved mark (Task 40); tokens (Task 18).
- Produces: the §12 og-image — claim-card motif, production URL `https://claimflow.rectorspace.com`, one claim-sentence headline in the display serif (the seed edition's sentence), monochrome-first with the status accent only; the README badge — lockup + edition status at shields-style width, light-default; metadata: canonical `metadataBase` = `PUBLIC_BASE_URL`, og tags on every public page, evidence/edition pages carrying the canonical social-sharing URL of the one publication (SPEC-FE §2).

- [ ] **Step 1: Generate the og-image deterministically** — `scripts/build-og-image.ts` renders a static token-only HTML composition at 1200×630 with **Playwright** (the Task 22 chromium install; token-only HTML avoids the inline-style problem a satori/SVG route would add; commit the script + the PNG).

- [ ] **Step 2: Wire metadata** — root layout `metadataBase` = `new URL(PUBLIC_BASE_URL ?? "http://localhost:3000")` (the dev fallback keeps `new URL` from throwing when the env is unset locally) + `openGraph`/`twitter` cards pointing at `/brand/og-image.png`; README badge SVG committed.

- [ ] **Step 3: Verify** — `pnpm build && pnpm start`, then check `view-source` on `/` for the og meta; dimensions of the PNG exactly 1200×630.

- [ ] **Step 4: Commit**

```bash
git add public/brand/og-image.png public/brand/readme-badge.svg src/app/opengraph-image.tsx src/app/layout.tsx scripts/build-og-image.ts
git commit -m "feat(brand): og-image, readme badge, canonical social metadata"
```

---


## Phase 7 — Submission checklist

Submission evidence, README build-out, demo shot list, and the final boundary.

### Task 43: README build-out + submission screenshots

**Files:**
- Modify: `README.md` (build-window section, setup steps, "How CoinGecko API is used", "How Solana is used", attribution, reproduction guide, screenshots, key policy, badge)
- Create: `docs/design/shots/cohort-review.png`, `docs/design/shots/claim-card.png`, `docs/design/shots/solana-evidence.png`, `docs/design/shots/weekly-edition.png` (2–4 synthetic-labeled shots)

**Interfaces:**
- Consumes: `docs/SPEC-BE.md` §4.1 endpoint map + §5/§6; the running app with the seed edition + a real no-claim cycle; brand assets (Phase 6).

- [ ] **Step 1: Write the README sections** — all items the track requires and README §12 lists: first-paragraph differentiation sentence (§3.2 of the PRD, already drafted in the README baseline — keep it); a "Build window" section ("all work built from 1 Dec 2026"); setup steps verified end-to-end from a clean clone (≤ 15 minutes — timed in Step 3); "How CoinGecko API is used" (the §4.1 endpoint-to-feature table + budget numbers ~25,200/≤60,000); "How Solana is used" (quote-only $100 order + `getAccountInfo`/`getTokenSupply` with slots, no signing); key policy (one complimentary Analyst key, never committed); attribution statement; "Reproduce a claim" pointer to `/evidence/{claimId}.json` + §12 recomputation; the badge + screenshots section; post-hackathon note (Analyst access ends 31 Dec; Lite-tier degradation is explicit).

- [ ] **Step 2: Capture the 2–4 screenshots** — local production build with the seed edition (watermarked synthetic) and one real no-claim cycle: cohort review, claim card, Solana evidence panel, weekly edition → committed under `docs/design/shots/` with visible synthetic labels.

- [ ] **Step 3: Verify the clean-clone path** — fresh temp clone → `pnpm install --frozen-lockfile && pnpm build && pnpm start` with only `.env` names set: every public route renders **its designed degraded state** — with no `DATABASE_URL` the data-backed routes fail closed to the labeled unavailable/EmptyScreen states (never a 500; the degradation is covered by the Task 19 budget-widget degradation test pattern), and judge-facing data is verified against the production URL. Timed ≤ 15 min; record the actual time in the task report.

- [ ] **Step 4: Commit**

```bash
git add README.md docs/design/shots
git commit -m "docs: submission readme with how-used sections, screenshots, reproduction path"
```

### Task 44: Demo shot list + failure-path rehearsal

**Files:**
- Create: `docs/demo/shot-list.md`, `docs/demo/rehearsal-notes.md`

**Interfaces:**
- Consumes: SPEC-UIUX §7 storyboard (≤ 180 s, one screen deep per beat); the running app.

- [ ] **Step 1: Write the timed shot list** — beats 0:00–3:00 exactly per §7 with the screen, URL, and the one UI element each beat needs: differentiation line first (0:00), watchlist rows (0:20), workspace selector (0:45), cohort gates (1:10), compute + persistence (1:35), Solana verification visually central (1:35–2:00), forced failure path **plus the Monday-job draft-generation beat** (2:00–2:20), publish card + edition (2:20–2:40), evidence recompute + unchanged embed refresh (2:40–2:55), README close (2:55). The video itself is RECTOR's recording; the lane delivers this shot list.

- [ ] **Step 2: Rehearse the failure path** — force a `STALE_CACHE` and a `NO_ROUTE` state against the dev build (fixture toggle via the seeded claims), screenshot both gallery states into `docs/demo/rehearsal-notes.md` with the copy rendered; verify the demo never cuts from a failed quote to polished success without explanation (the shot list carries the transition note).

- [ ] **Step 3: Commit**

```bash
git add docs/demo
git commit -m "docs(demo): timed shot list and failure-path rehearsal evidence"
```

### Task 45: Final verification evidence — recompute check, cycle evidence, checklist sweep

**Files:**
- Create: `scripts/recompute-check.ts`, `scripts/cycle-evidence.ts` (controller-run against production via `DATABASE_URL`, value never printed), `evidence/submission/verification.json`, `evidence/submission/cycles.json`
- Test: `tests/unit/recompute-check.test.ts`

**Interfaces:**
- Consumes: the committed `evidence/public/seed-demo-001.json` (Task 29's export); `recomputeHeadlines` (Task 13); `usage_events`/audit repos for cycle evidence.

- [ ] **Step 1: Write the failing test + script** — `scripts/recompute-check.ts` loads `evidence/public/seed-demo-001.json`, runs `recomputeHeadlines`, deep-equals the bundle's `computed` headline values, and writes `evidence/submission/verification.json` `{ claimId, matched: true, checkedAt }`; `tests/unit/recompute-check.test.ts` runs the script's function against the committed bundle — `recompute reproduces the published headlines exactly` (PRD DoD) and `a tampered copy fails the check` (matched: false path).
- [ ] **Step 2: Run to verify red** — `pnpm test tests/unit/recompute-check.test.ts`. Expected: FAIL (script missing).
- [ ] **Step 3: Implement** the script per the Interfaces block, run it: `pnpm tsx scripts/recompute-check.ts` writes `evidence/submission/verification.json`.
- [ ] **Step 4: Run to verify green** — `pnpm test tests/unit/recompute-check.test.ts`. Expected: PASS.
- [ ] **Step 5: Cycle evidence** — read the `usage_events`/audit rows and write `evidence/submission/cycles.json` recording ≥ 3 consecutive scheduled hourly evaluation cycles with no partial publication (PRD DoD); if the scheduler has not yet accumulated 3 cycles, record the count so far and note the remaining wait in the task report — the cron has been live since batch 1.
- [ ] **Step 6: Checklist sweep** — every README §12 item verified item-by-item in the task report (repo state, brand assets, screenshots, budget evidence `/key` projection < 60,000, attribution surfaces, watchlist rows rendering, edition + pinned bundle + review record present). The two flips that remain (repos public, Vercel Authentication off) are **not** implementer steps: they are RECTOR-gated D.3 flips the controller performs one per explicit go (recorded in the report as pending).
- [ ] **Step 7: Commit**

```bash
git add scripts/recompute-check.ts scripts/cycle-evidence.ts tests/unit/recompute-check.test.ts evidence/submission
git commit -m "test(submission): independent recompute verification and cycle evidence"
```

### Task 46: BATCH-BOUNDARY — batch 3 close (submission)

**BATCH-BOUNDARY:** batch 3 close — submission. Controller-run; the last PR of the lane.

- [ ] **Step 1: Full suite green** — `pnpm test && pnpm lint && pnpm typecheck && pnpm build`.
- [ ] **Step 2: Boundary protocol** — push → preview verified (`vercel curl https://<preview-url>/` HTML) → `gh pr create --title "claimflow: batch 3 — submission close"` → `gh pr merge --merge` → production `Ready`; `vercel curl https://claimflow.rectorspace.com/` returns the app's HTML (not a login redirect); `vercel curl https://claimflow.rectorspace.com/evidence/seed-demo-001.json` → 200; `git -C R pull --ff-only`. Domain re-verified: `dig +short claimflow.rectorspace.com` non-empty.

---


## After the lane

When `nextTask` returns null: whole-branch final review (driver `finalReview`) with Review Focus + the ledger's deferred minors and rulings; fixes land as one fix wave + scoped re-review; the final boundary above already merged the last PR; worktree, branch, and workspace teardown per the slate's C.7. The D.3 flips (repo public, protection off) and the demo video remain RECTOR's.