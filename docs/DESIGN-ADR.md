# ClaimFlow — Design ADRs

**Version:** 1.0 (docs baseline) · Statuses: `Accepted` for hackathon-slice decisions; §10 lists open RECTOR decisions with recommended defaults.
**Companions:** [`PRD.md`](PRD.md) · [`SPEC-BE.md`](SPEC-BE.md) · [`SPEC-FE.md`](SPEC-FE.md) · [`SPEC-UIUX.md`](SPEC-UIUX.md)

---

## ADR-001: Cross-issuer return-path divergence as the claim family — `Accepted`

**Context.** The track rewards original, accurate, shareable insight. Candidate families reviewed: launch-liquidity survival (occupied by SHED), premium-vs-underlying peg monitoring (Stocklana), executable-liquidity contradiction (SHED / OpenChainBench / RugScan-style adjacency, and it drifts toward a trading product), narrative attention scoring (Kaito/DeFiLlama/Solana Narrative Tracker), corporate-action-adjusted total return (correctness risk could break a 14-day build), generic daily recap (duplication magnet).

**Decision.** The sole claim family is **cross-issuer RWA return-path dislocation**: for one canonical RWA, compare the target issuer's cumulative return path `R_i(b)` since a shared base hour against the leave-one-out median peer path `M_-i(b)`.

**Why it wins.** (1) CoinGecko's canonical `/rwas/{id}` issuer grouping and per-coin hourly history supply the exact structure needed; (2) it avoids the worst absolute-unit trap by comparing each issuer's *own normalized path*, not raw price levels across issuers — and `/rwas/{id}`'s `tokenized_market_data` is explicitly not underlying spot, so premium-style products would lean on data the canonical endpoint does not provide; (3) it has a clean deterministic known-answer test suite; (4) it produces an editorial artifact rather than another dashboard; (5) it leaves launch survival, peg monitoring, and narrative tracking to other submissions.

**Consequences.** One claim family forever (until a growth-phase, separately-versioned second family — corporate-action-adjusted total return, the only sanctioned candidate). Convergence language, fair-value language, and execution instructions are permanently out of scope. Originality is bounded by the reviewed field and must be restated in the first screen of the demo (68-submission field, `PRD.md` §3.1).

## ADR-002: Server-rendered backend despite the FAQ's "static is fine" — `Accepted`

**Context.** The track FAQ says a static site calling the API with caching is fine — but also says "Never commit API keys," and a static site calling CoinGecko from the browser necessarily exposes a key. The SPEC's original architecture (7 jobs, hash-chained audit, CSRF editor sessions) was flagged as over-built for the 14-day window.

**Decision.** Keep a server boundary (key custody, schema-validated upstream calls, immutable evidence, server-side computed-field immutability); trim the machinery: **hourly** snapshot cadence (the 3-snapshot/≥ 5-min persistence rule needs only that; 3× fewer calls), one cron worker, Postgres advisory-lock single-flight, append-only `audit_events` **table** instead of a hash-chain subsystem. Recommended stack in `SPEC-BE.md` §1.1 (Next.js 15 + zod + Postgres/Drizzle + iron-session).

**Alternatives considered.** Static + client-side CoinGecko calls — rejected: leaks the Analyst key, cannot produce hash-pinned evidence, cannot enforce computed-field immutability. Full original machinery — rejected for the hackathon window; production v1 trims further (one Postgres, one cron worker, one blob store) and keeps revision reconciliation (data-accuracy requirement, not machinery).

**Consequences.** Heavier 14-day build than a static entry — mitigated by the trimmed posture and the descope order. Public surfaces (embed, evidence JSON) *could* statically export later; production v1 evaluates that. The tradeoff is owned here, openly, because judges may ask exactly this question.

## ADR-003: Deterministic-only prose for the hackathon; constrained-LLM narrative in production — `Accepted`

**Context.** The track lens is "original **and accurate**"; an LLM paragraph is the largest accuracy threat, "thin LLM drift" is a named anti-goal, and the page's own idea list ("auto-written weekly note") invites the most crowded pattern in the field.

**Decision.** Hackathon slice: template-only prose. Every number in the edition is a string-substitution from computed JSON; a CI diff test asserts each rendered number/timestamp/issuer name matches the claim JSON. The editor approves; the tool authors. The claim sentence is never LLM-generated.

**Production v1 evolution.** The deterministic skeleton remains the source of truth; a constrained LLM may **rephrase only** the narrative paragraph around pre-computed facts, gated by the same number-preservation diff test (no number, timestamp, or issuer name may change). Still requires RECTOR sign-off as a prose-policy decision (§10, item 7).

**Consequences.** Prose quality is bounded by templates in the hackathon — accepted, because accuracy outranks eloquence on this rubric and the honest-negative voice is a designed feature (`SPEC-UIUX.md` §6).

## ADR-004: Scheduled REST polling; no WebSocket, no streaming, no webhooks — `Accepted`

**Context.** Freshness gates operate at snapshot granularity: the persistence rule is defined over *three discrete snapshots ≥ 5 minutes apart sharing one `cohortHash`*. Also, webhooks are explicitly not part of hackathon access, and streaming connections would silently drain the call budget and complicate the single-flight lock.

**Decision.** All upstream and downstream interaction is scheduled REST: cron jobs (`SPEC-BE.md` §10) poll CoinGecko/Jupiter/RPC; the browser fetches the internal read API on navigation; there is no WebSocket, SSE, or webhook path anywhere. Cache TTLs (`SPEC-BE.md` §4.3) bound staleness instead of push freshness.

**Alternatives considered.** WebSocket/SSE push to the browser — rejected: no server-pushed data exists that changes faster than hourly, and it violates the script-free embed contract's spirit. Webhooks from CoinGecko — unavailable (access terms) and unnecessary. Client polling loops — rejected: state lives server-side; the client renders server-delivered states.

**Consequences.** Freshness is bounded by TTL + snapshot cadence, never real-time; this is honest and matches the product's claim-granularity. Demo story must not imply live streaming.

## ADR-005: Read-only Solana — quote-only verification, no signing, ever — `Accepted`

**Context.** The track requires Solana onchain data *or* wallet/signing/program use. Wallet/program use *could* score higher under "meaningful use," but signing drifts toward the Trading track (one-project-one-track hazard) and adds key custody risk for zero claim-correctness gain.

**Decision.** Permanently read-only: (1) Solana deployment as cohort-eligibility requirement for the target; (2) quote-only Jupiter `GET /swap/v2/order` ($100 sell to USDC, `ExactIn`, `slippageBps=50`, **no `taker`** — quote-only response); (3) `getAccountInfo` + `getTokenSupply` with recorded RPC slots for mint/decimals/supply verification; (4) CoinGecko onchain pools/holders/trades as context. No `sendTransaction`, no signing, no simulation, no wallet UI, at any phase (`PRD.md` §8 KEEP-OUT permanent).

**Consequences.** Eligibility satisfied by the onchain-data branch of the rule; the $100 quote + slot evidence are made *visually central* in the demo to capture the meaningful-use score. `UNIT_UNVERIFIED` hard-blocks publication when CoinGecko↔Jupiter unit consistency cannot be certified.

## ADR-006: Robust score (median/MAD z-score), ε floor, persistence resets — with the candid power limitation — `Accepted`

**Context.** Divergence needs a scale-free unusualness measure that a single wild peer cannot drag (median, not mean) and that the target's own history calibrates (its own trailing MAD, not a cross-sectional assumption).

**Decision.** `z_i(t) = (D_i(t) − m_i) / (1.4826 × s_i + ε)` with ε = 1 bp floor (no division-by-zero, no NaN); publication gates `|z| ≥ 3` **and** excess divergence ≥ 25 bp **and** three consecutive same-sign snapshots ≥ 5 min apart on one `cohortHash`. Any cohort/baseHour/formulaVersion change, sign change, or invalid snapshot resets persistence to zero. `z` is always labeled "robust score, **not a probability**."

**Candid limitation (accepted, owned).** Thresholds are asserted, not validated against live cohort history — Day-1 gates check *feasibility*, not *power*. The modal honest outcome is a no-claim week. Production v1 commits to a published methodology version with a power analysis against observed cohort data and config-versioned thresholds (`PRD.md` §6.10); until then the docs state the false-negative reality rather than dressing it as rigor.

**Alternatives considered.** Stdev-based z-score — sensitive to outlier peers; bollinger-style bands — implies mean reversion language we prohibit; fixed-bp threshold alone — no "unusual *for this issuer*" semantics.

## ADR-007: Cohort freeze and `cohortHash` immutability — `Accepted`

**Context.** Claims must be reproducible and comparable across snapshots; retroactive membership changes would silently change every past number.

**Decision.** The cohort is frozen for the evaluation window: `cohortHash` pins issuer IDs, target token, `baseHour`, and `formulaVersion`, written **before** any calculation. New issuers never enter retroactively; structural breaks (`STRUCTURAL_BREAK`, multiplier change in window) exclude the issuer and force a **new cohort version** — the old series is never silently rebased. Persistence lives and dies by the hash: any hash change resets it to zero.

**Consequences.** Re-entry after staleness requires a fresh freeze (no mixed-cohort series, ever). Cohort ratification by RECTOR is a named decision (§10, item 3). Revision handling composes cleanly: revisions create new evaluation versions, not rewrites (`SPEC-BE.md` §9.4).

## ADR-008: Single-key policy — `Accepted`

**Context.** The SPEC originally said "use least-privilege, separate keys for development/demo." Followed literally with complimentary Analyst keys, that is exactly the "requesting several keys" behavior the access terms name as abuse — revocable, and it taints the entry.

**Decision.** **Exactly one** complimentary CoinGecko Analyst key for the submitted project. Dev/demo separation via environment configuration of that same key. If a genuinely separate key is needed, use the free public Demo plan — never a second complimentary Analyst key. Key is server-side only; never in browser, logs, screenshots, evidence bundles, repo, or video; rotated immediately with an incident record if exposed.

**Consequences.** Slightly clumsier local/demo switching (env profiles on one key) — trivial cost against entry disqualification. Enforced in `SPEC-BE.md` §14 security tests and the README key-policy section. Portfolio note: this ADR governs ONE project. Whether each of four separate track entries may hold its own complimentary key is an open decision (program index §3.B.3) — confirm with CoinGecko support / builders Telegram before submitting multiple access forms; never assume compliance.

## ADR-009: Evidence bundle as the public recomputation contract — `Accepted`

**Context.** Three consumers need the same data: the FE embed/inspector, the weekly edition, and an external stranger recomputing the claim. Ad-hoc per-surface payloads would drift and could leak raw upstream responses.

**Decision.** One formal, versioned schema — **`evidence-schema@1`** (`SPEC-BE.md` §12): hash-chained JSON containing every load-bearing input (cohort, buckets, formula version, quote check, RPC slots, source-call manifest) and nothing else. Public projections are sanitized minimal projections — never a bulk API mirror, never credentials. Independent recomputation re-derives the formula from `buckets` and must match headline values exactly; any difference is displayed, never hidden.

**Consequences.** The bundle is the interface; FE, embed, edition, and the external recomputation guide all consume it. Adding fields requires a schema-version bump. Retention: publication evidence and audit hashes kept for the life of the project; non-publication raw responses expire after 90 days.

## ADR-010: Publication scope — public editions vs unlisted judging links — `Accepted default; RECTOR ratifies (§10, item 6)`

**Context.** The weekly edition could be public immediately or shared as unlisted links during judging. Public maximizes the shareability surface the track lens explicitly rewards ("would people share it") and exercises the embed as the viral loop; unlisted avoids committing to a public editorial record from day one.

**Decision (recommended default).** **Public immediately**, canonical URLs, attribution included — with the honest no-claim edition treated as first-class credibility content (`SPEC-UIUX.md` §6). The single-editor gate keeps quality control before anything goes public.

**Consequences.** Every public edition is a permanent, hash-pinned record — the immutability guarantees must hold before the first publish. If RECTOR chooses unlisted, only the URL discoverability changes; schemas, immutability, and attribution are unaffected.

## ADR-011: Portfolio lineage — FalseFill parked — `Informational`

**Context.** The four-concept slate (ClaimFlow · StockSense · TraceWhy · LPVerdict) descends from a design round in which **FalseFill** — a synthetic-fill/execution-evidence concept — was **rejected for MVP after buildability review and parked**; it received no claim-level review continuation and is not part of any active slate.

**Decision.** ClaimFlow shares **no scope, dependency, claim family, or code lineage** with FalseFill. Nothing in ClaimFlow's execution/verification surface (quote-only check, read-only RPC) reintroduces fill- or execution-simulation scope; the parking decision is recorded here so judges and future maintainers do not infer one.

**Consequences.** None on the judge path. If FalseFill is ever revived, it is a separate project with its own review; no ClaimFlow artifact may absorb it.

## ADR-012: Bounded multi-RWA watchlist in the slice — `Accepted`

**Context.** The original slice monitored one RWA. The honest-negative design means the modal weekly output is "no claim" for any single cohort (ADR-006's power limitation), and a one-RWA product reads as a demo, not the loop the production v1 watchlist (§6.2 of the original PRD) promised. But an unbounded sweep would explode the call budget and — worse — turn the judge demo into a leaderboard, breaking the one-claim judge path.

**Decision.** Promote a **bounded watchlist, K = 3**, into the hackathon slice. Rationale for K = 3: it is the largest K whose hourly budget stays comfortably inside the < 60,000-call, ≪ 500,000-call envelope (3 × 25 calls = ≤ 75 per cycle → ~25,200 over 14 days, ~37,800 with 50% contingency) while multiplying the chance that at least one cohort produces a claim or a content-bearing no-claim in any given week — the smallest K that meaningfully attacks the episodic-payoff problem without spending judge attention: the judge still walks **one** RWA → one target → one claim edition, and only one canonical edition publishes per cycle, chosen after the fact by the deterministic §9.5 rule (strongest `|z|`, then cohort qualified 24h USD volume, then lowest `claimId`). The set is configuration, never code: members resolved through `/rwas/list` and ratified by RECTOR at Day-1 from the §3.4 dossier; `gold`/`amazon`/`adobe` remain examples. Every member runs the identical cohort pipeline, floors, gates, and fail-closed taxonomy; failure is isolated per row; `COINGECKO_REQUIRED` fails closed across the entire watchlist. An all-K-no-claim cycle still yields the honest no-claim edition.

**Alternatives considered.** K = 1 (original) — rejected: leaves the episodic-payoff problem fully in market luck and the product reading as a demo. K ≥ 5 — rejected: budget contingency thins and the watchlist UI starts competing with the claim card for judge attention. Judge-selected RWA per evaluation — rejected: selection by taste is non-deterministic and invites threshold-gaming; the §9.5 rule is computed and recorded.

**Consequences.** Self-serve claim generation for *any* `/rwas/list` cohort stays production v1 — the slice's watchlist is a ratified, bounded set, not an open selection surface (that would re-open the editor/security surface mid-freeze). Judge path untouched: one canonical edition, one demo narrative; the watchlist is shown as "state of the evidence" breadth in the first demo beat, then the demo walks a single member. Budget dashboard and `selectedFrom[]` make the selection rule auditable rather than hidden.

---

## ADR-013: UI stack and design-language adoption — shadcn/ui + Tailwind CSS v4 + Radix UI — `Accepted`

**Context.** The docs baseline left the UI visual language as constraints only (`SPEC-UIUX.md` v1.0 §11 "constraints, not brand book"). With a 68-submission field, "minimal just-works" styling is a differentiator failure: judges see the claim card as the shareable artifact, and default-styled forms or unstyled failure states read as AI slop. The embed's zero-script contract and the honest-failure gallery both need a token system that survives theming, dark mode, and 360px rendering.

**Decision.**

1. **Stack (pinned):** shadcn/ui in the **new-york-v4** registry style (copy-in components we own — no runtime UI dependency), built on **Radix UI** primitives, styled with **Tailwind CSS v4** CSS-first config (`@import "tailwindcss"`, `@theme inline`, `@custom-variant dark`, `tw-animate-css`); CVA + `cn()` conventions; shadcn `chart.tsx` over Recharts; Lucide icons; sonner (bottom-center, `toast.promise` on editor mutations); cmdk command palette. `SPEC-FE.md` §1.1.
2. **Token architecture:** one `styles/tokens.css` — semantic OKLCH CSS vars in `:root`/`.dark` (bg/content/border tiers in the cal/dub scheme, brand quad, subtle+emphasis status pairs, `chart-1..7` series), exposed via `@theme inline`; class dark mode; components contain **zero** `dark:` overrides for semantic colors and zero raw color utilities.
3. **Design language adopted, per reference:**
   - **cal.com** (verified MIT as cal.diy): the `@theme inline` tier system, `EmptyScreen`/Skeleton/Command trio, `font-cal text-2xl` + `text-sm text-subtle` section-header unit, 4px-base radii scale, named `shadow-outline-gray-*` state scale, and — load-bearing for ClaimFlow — the **embed theming architecture**: components reading only CSS vars, `tokens.css` shared with the embed scope, `brandColor`/`darkBrandColor` → runtime var injection with WCAG-auto brand text, `CustomClassNames`-style escape hatch (`SPEC-FE.md` §1.5). The claim card IS an embed artifact; this decision makes that literal.
   - **dub** (AGPL-3.0): the 3-tier `bg/border/content` naming scheme and status-scale *values*, class dark mode with no per-component overrides, the `cubic-bezier(0.16,1,0.3,1)` motion vocabulary with 2px micro-offsets, `fade-in-blur` entrances, Button kbd-chip `shortcut` affordance, modal→drawer duality, the URL-serialized filter system, and the keyboard-shortcut registry. **License exclusion:** dub is AGPL-viral — no TSX/CSS source file is copied, including `themes.css`; token values and patterns are facts, re-expressed in our own `@theme` block.
   - **Tremor Raw (Apache-2.0) + shadcn/ui (MIT):** KPI card anatomy (metric + delta Badge + baseline), Tracker strips for claim-stage progression and persistence, BarList for rejection/staleness breakdowns, `ChartContainer`/`ChartConfig`/`ChartStyle` per-chart series vars, and the `tabular-nums`/right-aligned-value discipline. Tremor files may be copied in with retained `// Tremor X [v1.0.0]` headers; shadcn registry components are MIT copy-in.
4. **Design language register:** `SPEC-UIUX.md` §11 now specifies the full system — token vocabulary, Inter + one open display face (Cal Sans excluded — Cal.com brand font), radii/shadows, named motion set with `prefers-reduced-motion` fallbacks everywhere, the 8-state control matrix, designed loading/empty/error per surface, and the signature moment: **the claim card reveal** — a published claim assembling formula, sources, `asOf`, confidence-grade, and counterargument as one inspectable, embeddable artifact.
5. **Binding anti-slop floor** (review checklist, `SPEC-FE.md` §1.4): every color/font through declared tokens; never `transition: all`; transform/opacity-only animation; `:focus-visible` on every interactive element; one primary button style; capped centered container; no card-inside-card, no purple-blue gradients, no tracked-caps labels; WCAG AA in both themes; status never color-only.

**Alternatives considered.** Hand-rolled Tailwind theme without a component system — rejected: reimplementing Radix-grade a11y (focus management, `aria-*`, reduced motion) across Dialog/Popover/Select under a 14-day clock is where slop actually comes from. Tailwind v3 preset approach (dub's config-file shape) — rejected: target is v4 CSS-first; adopt the token *schema*, not the config file. Mantine/Chakra — rejected: copy-in ownership and Recharts alignment favor shadcn; also their theming engines assume JS, conflicting with the script-free embed. Copying cal.com/dub component files wholesale — rejected for dub (AGPL) and deliberately limited for cal.com (patterns re-implemented in our own shadcn-based components; only token structure adopted verbatim-in-spirit).

**Consequences.** Implementation must stand up `tokens.css` + the shadcn component set before any screen (the design language is a Day-0 artifact, not polish); the embed ships a static-CSS projection of the same tokens, so token additions must keep the inline-CSS payload ≤ ~50 KB (`SPEC-FE.md` §9). License hygiene is enforced at review: copied Tremor headers retained, a LICENSE mention for shadcn/Tremor, and no dub-derived source anywhere.

---

## 10. Open RECTOR decisions (recommended defaults)

Ratification of these is a precondition to any implementation plan; defaults below are the builder's recommendation, not approvals:

| # | Decision | Recommended default | Rationale anchor |
|---|---|---|---|
| 1 | Claim-family approval (sole family: cross-issuer return-path dislocation) | Approve | ADR-001; occupied-adjacent families rejected with evidence |
| 2 | Editorial stance (research-only; prohibited-terms list) | Approve list as written: *mispricing, arbitrage, fair value gap, expected reversion, buy, sell* | `PRD.md` §11 |
| 3 | Watchlist set (K = 3 canonical RWAs, each with a Solana-deployed target) | Ratify from the §3.4/§3.5 selection dossier — computed from live eligibility, never hardcoded; the judge-path RWA is chosen from the ratified set | `SPEC-BE.md` §3.4–§3.5; Day-1 gate G3; ADR-012 |
| 4 | Independent reviewers (arithmetic, Solana, editorial; internal vs external) | Name an internal second reviewer for arithmetic/Solana; counterargument review by someone other than the original editor | `SPEC-BE.md` §3.1 (gate G7) |
| 5 | Deployment & secrets (hosting, RPC provider, Jupiter key, key ownership/rotation) | **RESOLVED 2026-12-04: Vercel Pro (LABS-1)** — push-to-deploy from the private GitHub repo; Neon for Postgres; documented read-only RPC provider; provision a free Jupiter Portal key; RECTOR owns the single Analyst key + rotation | ADR-002/ADR-008; single-key policy |
| 6 | Publication scope (public vs unlisted editions) | Public immediately | ADR-010 |
| 7 | Prose policy (deterministic templates only vs reviewed LLM assistance) | Deterministic-only for the hackathon; constrained-LLM narrative deferred to production v1 | ADR-003 |
| 8 | Final acceptance (originality threshold ≥ 8/10, recomputation evidence, demo narrative) | Approve thresholds; sign off demo storyboard before recording and again before submission | `PRD.md` §9; `SPEC-BE.md` §3.1; `SPEC-UIUX.md` §7 |

---

## ADR-014: Production domain `claimflow.rectorspace.com` on Vercel Pro + brand-asset set as demo-blocking — `Accepted`

**Context.** Decision §10 item 5 resolved hosting (Vercel Pro, LABS-1) but left the public identity unpinned; every canonical link, embed, evidence reference, og-image, and the demo video need one stable origin, and no brand assets existed in the docs baseline.

**Decision.** The canonical production domain is **https://claimflow.rectorspace.com** — a Vercel Pro custom-domain assignment on the LABS-1 account, with DNS (CNAME/apex) managed in Cloudflare under rectorspace.com and wired at deployment time. All canonical links, embed code, evidence-bundle links, `PUBLIC_BASE_URL`, and demo/screenshot surfaces use only this origin (no localhost, no staging URLs). The brand-asset set specified in `SPEC-UIUX.md` §12 (serif wordmark + layered-evidence mark; SVG logo set; favicon set incl. ico/apple-touch/maskable PWA; 1200×630 og-image; README badge) is a **demo-blocking deliverable**: it must be built at implementation phase, before demo recording.

**Alternatives considered.** A `*.vercel.app` preview origin — rejected: placeholder URLs in judge-facing artifacts read as unfinished and break canonical stability if the project moves. A separate marketing domain — rejected: one project, one origin, per the judge-path narrowness principle.

**Consequences.** Deployment includes a Cloudflare DNS step (Day-1 external gate); if the domain is delayed, deployment blocks rather than falling back to a placeholder origin. Assets are monochrome-first and token-only, so light/dark variants follow the shared token file at no extra cost.
