# ClaimFlow

**Deterministic claim compiler for cross-issuer RWA return-path dislocations on Solana.**

ClaimFlow compiles one narrow, hard-to-fake question — *has one tokenized-RWA issuer's cumulative price path disconnected from the leave-one-out median path of its peer issuers?* — into one reproducible claim edition: one claim card, one short weekly note, one counterargument, and one hash-pinned evidence bundle. It is not a tokenization/venue/holder matrix (the Builder Kit recipe, RWAstats), not a peg-premium monitor (Stocklana), and not a launch-survival board (SHED); the formula, cohort freeze, fail-closed gates, and evidence bundle are the product, not the styling.

**Track:** Superteam Earn × CoinGecko "Long Tail" hackathon — Analytics, Data & Media with CoinGecko Data.
**UI stack (pinned):** shadcn/ui (new-york-v4) + Tailwind CSS v4 (CSS-first `@theme inline`, semantic OKLCH tokens, class dark mode) + Radix UI primitives; Recharts via the shadcn chart kit; Lucide icons; sonner toasts; cmdk command palette. Design language adopted from cal.com (embed/token architecture, MIT), dub (token/motion vocabulary — patterns and values only; dub is AGPL, no source copied), and Tremor Raw (Apache-2.0, copy-in with retained headers) + shadcn/ui (MIT) — see [`docs/DESIGN-ADR.md`](docs/DESIGN-ADR.md) ADR-013.
**Status:** docs-only baseline. This repository currently contains the complete specification package only. No product code, dependencies, or deployment exist yet; see [Status](#8-status) and [Phased roadmap](#3-phased-roadmap).

---

## 1. What ClaimFlow does

ClaimFlow maintains a **multi-RWA watchlist of K = 3 candidate RWAs** (configurable; the final set is ratified by RECTOR at Day-1 from the live selection procedure — for example `gold`, `amazon`, or `adobe` are documentation examples, not guaranteed-eligible cohorts). Each watchlist member is monitored through the identical pipeline: select **one canonical RWA** and **one target issuer with a Solana deployment**. ClaimFlow:

1. Freezes a cohort of at least four eligible issuers (one token per issuer, highest fresh 24-hour USD volume, ties by `coinId` ascending) for each watchlist member.
2. Compares the target's cumulative hourly return path since a shared base hour with the leave-one-out median path of the peer issuers.
3. Publishes a claim only when the divergence is large (≥ 25 bp excess), unusual (robust score |z| ≥ 3 against the target's own trailing median/MAD distribution), persistent (three consecutive same-sign snapshots on one `cohortHash`), and independently verified (fresh venues, verified units, no pending corporate action, a quote-only $100 Jupiter check, and Solana RPC mint/supply/slot evidence).
4. Otherwise it records an honest no-claim outcome with the exact rejection reason. It never substitutes a plausible-looking claim.

Every watchlist member always shows an exact fail-closed status row (`monitoring` / `no-claim` / `claim-detected` / `blocked` with reason) — never a blank. When more than one member produces a verified candidate in the same cycle, exactly **one canonical edition** publishes, chosen deterministically: strongest `|z|` first, then highest cohort qualified 24h USD volume. The judge demo walks one RWA through this same pipeline; the watchlist is breadth of evidence, not a leaderboard.

The claim says **dislocation**, never *mispricing*, *arbitrage*, *fair value gap*, *expected reversion*, *buy*, or *sell*. Every number shown string-matches computed JSON; prose templates carry the numbers, they never generate them.

## 2. Target user

A **Solana newsletter writer or protocol researcher** who publishes weekly about Solana tokenized stocks/commodities/ETFs, wants a claim original enough to cite, needs a stranger to reproduce it from a pinned evidence bundle without a private API session, and is more afraid of being publicly wrong (stale venues, multiplier activations, symbol collisions) than of having nothing to say.

## 3. Phased roadmap

| Phase | Scope | Detail |
|---|---|---|
| **Hackathon slice (Dec 2026)** | K = 3 multi-RWA watchlist → per-member Solana-deployed target issuer → one canonical computed claim or honest no-claim edition per cycle | Full specification in `docs/PRD.md` §5; hourly snapshot cadence per member (≤ 25 calls/evaluation, ≤ 75/cycle), fail-closed everywhere, deterministic prose templates, deterministic edition selection (ADR-012) |
| **Production v1** | Self-serve claim generation, watchlist growth beyond K = 3, automated corporate-action feeds, auto-published `latest-verified`, email/RSS delivery, verified-LLM narrative pass | Turns the single-editor publication factory into a product; `docs/PRD.md` §6 |
| **Growth** | Second claim family (corporate-action-adjusted total return), labeled longitudinal research, API/feeds for other newsletters, i18n embeds | Never widens the judge path; `docs/PRD.md` §7 |

## 4. How CoinGecko API is used

CoinGecko is the load-bearing data core, not an attribution footer. Removing CoinGecko inputs returns `COINGECKO_REQUIRED` and no publishable output across the entire watchlist — every member fails closed — no Jupiter, Solana RPC, or cached substitute can construct the peer-relative claim.

| Feature | Endpoint | Use |
|---|---|---|
| RWA discovery | `GET /rwas/list` | Canonical RWA selector and ID resolution |
| Issuer cohort | `GET /rwas/{id}?tokens=true&tokenized_market_data=true` | Issuer grouping via `issuer_details`, Solana platform addresses, canonical metadata |
| Current prices/freshness | `GET /coins/markets?vs_currency=usd&ids=...` | Current target price `P_i(t)`, volume eligibility, per-coin `last_updated` freshness |
| Historical paths | `GET /coins/{id}/market_chart?vs_currency=usd&days=7&interval=hourly` | Every `P_i(b)` path input and complete-bucket calculation |
| Venue quality | `GET /rwas/{id}/tickers?depth=true&dex_pair_format=symbol` | Fresh/non-anomalous venue gates, volume/spread floors, counterarguments |
| Solana pool context | `GET /onchain/networks/solana/tokens/{address}/pools` | Where the market actually trades; counterargument evidence |
| Mint/holder evidence | `GET /onchain/networks/solana/tokens/{address}/info` | Decimals cross-check, holders, mint/freeze authority |
| Recent trades | `GET /onchain/networks/solana/tokens/{address}/trades` | Independent last-trade context and anomaly review |
| Optional context (v1.1) | `GET /insights?coin_id=...` | Related context only, never a formula input |
| Budget monitoring | `GET /key` | Runtime call-budget dashboard and 14-day projection |

**Budget:** a conservative full evaluation uses at most 25 external calls (23 CoinGecko + 2 Jupiter) **per watchlist member**. With the K = 3 watchlist, the per-cycle ceiling is ≤ 75 calls. One hourly cycle over 14 days (75 × 24 × 14) projects ~25,200 calls; the planning ceiling with 50% contingency is ~37,800 — under the < 60,000 planning gate and under 8% of the complimentary Analyst plan's 500,000 calls, leaving headroom for on-demand/event-triggered evaluations within the same ceiling. A member that would exceed the cycle budget is skipped whole (never partially evaluated), with a named `blocked` reason. `/key` responses are the source of truth, polled hourly and after every run.

## 5. How Solana is used

Solana is load-bearing and **read-only**:

1. **Cohort eligibility** — the target issuer must have a Solana deployment, or there is no ClaimFlow evaluation for that target (`SOLANA_TARGET_REQUIRED`).
2. **Independent quote** — a quote-only Jupiter `GET /swap/v2/order` for a $100 sell to USDC (`EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`), `ExactIn`, `slippageBps=50`, **no `taker`**: `outUsdValue`, `priceImpact`, `feeBps`, and route metadata are recorded; the quote difference must fall within the computed tolerance. No transaction is built, signed, simulated, or submitted.
3. **Mint and supply verification** — Solana `getAccountInfo` and `getTokenSupply` verify the mint's owner program, decimals, supply, and record the RPC slot.
4. **Onchain context** — CoinGecko onchain pools, holders, and recent trades supply venue and counterargument evidence.

No wallet connection, signing, payment, or swap is required or offered. Unit consistency between the CoinGecko series and the Jupiter quote must be certified (`decimals` agreement) or publication is blocked (`UNIT_UNVERIFIED`).

## 6. Key policy (access terms)

The track access terms state: *"No abuse, such as requesting several keys or working around rate limits."* ClaimFlow therefore uses **exactly one complimentary CoinGecko Analyst key** for the submitted project. Development/demo separation happens through environment configuration of that one key; anything needing a genuinely separate key uses the free public Demo plan — never a second complimentary Analyst key. All keys are server-side only and never reach the browser, logs, screenshots, evidence bundles, or the repository.

Webhooks are not part of hackathon access; all scheduling uses REST polling jobs.

## 7. Honest-outcome guarantee

The hackathon submission ships **at least one canonical edition**: either the selected member's verified claim or a documented no-claim edition stating every watchlist member's rejection reason (an all-K-no-claim cycle is an acceptable, honest outcome). All test fixtures are synthetic and visibly labeled as such; no synthetic result is ever presented as observed market data. Failure paths (stale venues, no route, unit-unverified, schema drift, rate limits) render as designed, named states — never as blank zeros or silent fallbacks.

## 8. Status

- **Current:** documentation baseline only — PRD, backend/frontend/UI-UX specs, ADRs. No code, no `package.json`, no deployment.
- **Next:** RECTOR approval of the open decisions (`docs/DESIGN-ADR.md` §10), Day-1 external gates (`docs/SPEC-BE.md` §3), then the implementation plan. Nothing in this repository authorizes implementation.

## 9. Documentation index

| Document | Contents |
|---|---|
| [`docs/PRD.md`](docs/PRD.md) | Problem, users, competition (68-submission field), viability verdict, phased goals/non-goals, metrics, risks |
| [`docs/SPEC-BE.md`](docs/SPEC-BE.md) | Architecture, modules, API surface, data model, provider contracts, Day-1 gates, fail-closed taxonomy, evidence bundle schema, tests, security |
| [`docs/SPEC-FE.md`](docs/SPEC-FE.md) | Frontend architecture, routes, state, data-fetch contracts, failure states, editor UI, accessibility, tests |
| [`docs/SPEC-UIUX.md`](docs/SPEC-UIUX.md) | Information architecture, user flows, screen inventory, failure gallery, honest-failure copy, attribution placement, demo-storyboard alignment |
| [`docs/DESIGN-ADR.md`](docs/DESIGN-ADR.md) | Numbered architecture decisions, alternatives, open RECTOR decisions with recommended defaults |
| [`.env.example`](.env.example) | Environment variable names only (no values, no real keys — ever) |
| [`docs/plans/2026-12-04-claimflow-implementation-plan.md`](docs/plans/2026-12-04-claimflow-implementation-plan.md) | Task-by-task build plan: Day-1 gates, phases, decisions, RECTOR-gated steps |

## 10. Hackathon context and key dates

| Date (UTC) | Event |
|---|---|
| **10 Dec 2026** | Internal target: submit the CoinGecko Analyst access form (official deadline 12 Dec 23:59 — 2-day buffer recorded as a Day-0 gate) |
| 12 Dec 2026, 23:59 | Analyst access form closes (hard external deadline) |
| **15 Dec 2026, 23:59** | **Submission deadline** |
| 22 Dec 2026 | Winners announced; plan-activation form due within 14 days (applied by 15 Jan 2027) |
| 31 Dec 2026 | Complimentary Analyst access ends |

Prizes: 1st–3rd $3,000/$2,000/$1,250 USDC + a 1-year Lite plan; 4th/5th Analyst plan only; each project may win one prize; places can go unawarded. After 31 Dec, production operation must budget for Lite-tier limits (no Analyst-only endpoints such as `/trades`).

**Competition snapshot:** the Analytics listing showed **68 submissions as of 2026-12-04** (the 2 Dec landscape's per-track 4/3/0/3 counts are obsolete; per-track breakdown is no longer public). Submissions stay private until the deadline, so no entry can defensibly be called a current winner. Differentiation is therefore stated in the first screen of the demo, not buried here.

## 11. Reproduce a claim

A reviewer can recompute every headline value from a clean clone. Clone the repository, download the pinned evidence bundle (`GET /evidence/{claimId}.json` — the hash-pinned `evidence-schema@1` artifact referenced by the published edition), and follow the public recomputation contract in [`docs/SPEC-BE.md`](docs/SPEC-BE.md) §12: re-derive the divergence, robust score, and persistence verdict directly from the bundle's `buckets`, `cohortHash`, and `formulaVersion` fields. Independent recomputation must match the published headline values exactly; any difference is displayed, never hidden. The pinned bundle for the submitted edition is committed to this repository, so no API key is needed to verify a claim.

## 12. Submission checklist

Mapped to the track page's exact requirements:

- [ ] Public GitHub repository (this one), all work built from 1 Dec 2026 onward, with a README section documenting the build window even for new work.
- [ ] Working end-to-end build a judge can run from the README in ≤ 15 minutes from a clean clone, reaching a live app or demo at the production URL **https://claimflow.rectorspace.com** (Vercel Pro custom domain on LABS-1; DNS via Cloudflare/rectorspace.com wired at deployment — `docs/DESIGN-ADR.md` ADR-014).
- [ ] Brand assets in place per `docs/SPEC-UIUX.md` §12: logo (SVG wordmark + mark), favicon set (SVG favicon, `favicon.ico` 16/32, apple-touch 180px, maskable PWA 192/512), og-image 1200×630 — built at implementation phase, before demo recording.
- [ ] One project in one track (Analytics — people read what ClaimFlow produces).
- [ ] CoinGecko data drives cohort, series, venue checks, and formula — §4 above, detailed in `docs/SPEC-BE.md` §4.
- [ ] Solana load-bearing via onchain data, quote-only order, and read-only RPC — §5 above.
- [ ] README setup steps + `.env.example` with placeholder names only and a no-real-keys warning.
- [ ] Two to four screenshots or GIFs (cohort review, claim card, Solana evidence, weekly edition), synthetic fixtures visibly labeled.
- [ ] Demo video, ≤ 3 minutes, public link (YouTube/Loom/X), including at least one failure path — never cut from a failed quote to polished success.
- [ ] CoinGecko/GeckoTerminal attribution wherever data is shown (workspace, card, edition, embed, evidence JSON, video frames).
- [ ] Exactly one complimentary Analyst key; no webhooks; no rate-limit workarounds; no leaked keys; no fabricated results; no recipe reskin.
- [ ] At least one canonical edition: verified claim or honest no-claim with rejection reason, plus the pinned evidence bundle and independent-review record.
- [ ] Watchlist (`/`) renders the K = 3 members as fail-closed per-RWA status rows (no blank row), and the deterministic edition selection rule is shown, not hidden.

## 13. Attribution

All CoinGecko data surfaces display the official CoinGecko logo (unmodified, from the official brand kit), hyperlinked to `https://www.coingecko.com/en/api/`, with the text "Data powered by CoinGecko" or "Price data provided by CoinGecko" near the market data. Onchain surfaces display the official GeckoTerminal logo and text ("On-chain data powered by / provided by") near the dataset. Attribution appears on the workspace, claim card, weekly edition, embed, evidence JSON, and video frames. It is never removed or obscured.

Paid Analyst access includes a commercial license for products built on CoinGecko data — not resale, sub-licensing, or redistribution of API access. ClaimFlow displays derived, attributed evidence projections, never a raw API proxy.
