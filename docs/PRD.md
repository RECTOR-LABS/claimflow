# ClaimFlow — Product Requirements Document

**Version:** 1.0 (docs baseline) · **Status:** design of record pending RECTOR approval · **Date:** 2026-12-04
**Track:** Superteam Earn × CoinGecko "Long Tail" — Analytics, Data & Media with CoinGecko Data
**Companion docs:** [`SPEC-BE.md`](SPEC-BE.md) · [`SPEC-FE.md`](SPEC-FE.md) · [`SPEC-UIUX.md`](SPEC-UIUX.md) · [`DESIGN-ADR.md`](DESIGN-ADR.md)

---

## 1. Problem

The official track asks for insight people would read and share, and explicitly names dashboards, research tools, embeddable charts, newsletters, automated reports, and data stories as eligible forms — but the submission must be **the tool that makes the output**, not a one-off article. Three weaknesses recur across the current field of RWA/tokenized-asset analytics:

1. **Provenance is weaker than presentation.** Widgets show live prices but not the formula, the missing-data decisions, or the counterargument. A reader cannot reproduce the number.
2. **RWA comparisons collapse distinct units and market structures.** A premium table can compare raw token prices without proving that every issuer uses the same equity unit, multiplier, redemption rights, or corporate-action status. xStocks' multiplier changes with dividends and splits (`scaled UI amount = raw amount × multiplier`), so un-normalized cross-issuer tables compare apples to scaled oranges.
3. **Narrative is generated after the fact.** An LLM turns an RSI value into a confident sentence without independently validating causation, freshness, or alternative explanations.

### 1.1 The job to be done

A weekly Solana newsletter writer wants to say something more original than "token X trades at a premium," needs a colleague or reader to reproduce the claim without access to a private API session, and is more afraid of being publicly wrong (stale references, corporate actions, thin venues, symbol collisions) than of having nothing to say.

ClaimFlow turns **one narrow cross-issuer RWA return-path anomaly** into **one canonical claim edition**: one claim card, one short weekly note, one counterargument, and one reproducible evidence bundle. The computation and failure behavior are the product; the embed is only the distribution surface.

A useful claim sounds like:

> "At 14:30 UTC, Issuer A's cumulative path since the shared base hour was 1.40% below the median path of four other wrappers for the same RWA — a 3.7-robust-sigma departure from its own seven-day divergence pattern. Three fresh snapshots agreed, and an independent $100 Solana quote agreed within tolerance. This is a dislocation to investigate, not an arbitrage instruction."

A useful negative result sounds like:

> "The target issuer did not pass the evidence bar this week: its venue was stale, a multiplier activation was pending, and the Solana route check failed. We did not substitute a plausible-looking claim."

All illustrative numbers are synthetic and labeled as such; no synthetic result is ever published as observed data.

## 2. Target users

**The reader is a two-layer reader** (see the "Reader-first hierarchy" section of `SPEC-UIUX.md`). The front door serves a **non-expert first**: within ten seconds of landing, without scrolling or clicking, they can answer what ClaimFlow is, whether anything is true or publishable right now, and — if not — why not, in plain human sentences derived from the typed states. Machine-coded material (status enum codes, hashes, raw config fields, call budgets) never leads the reading; it lives one interaction down, in disclosures and on the methodology/evidence surfaces. The researcher's depth is fully preserved at that second layer.

| User | Need served | Primary workflow |
|---|---|---|
| **Non-expert reader** (first layer) | A ten-second plain-language answer on any front door: what is this, is anything true/publishable, and if not, why not | Reads the front door: one-line status summary + one plain sentence per watchlist member; opens a "Technical detail" disclosure only if curious |
| **Solana newsletter writer** (primary) | A defensible, citable claim with a counterargument and a reproduction path | Five-minute walkthrough: select RWA → review cohort → inspect evidence → publish one edition (§3 of `SPEC-UIUX.md`) |
| **Protocol researcher** (second layer) | Peer-relative issuer behavior evidence, independently verifiable | Open the technical disclosures and evidence bundle, recompute offline, cite — enum codes, hashes, and budgets stay verbatim here |

Explicit non-users: traders seeking signals (no execution, no targets), casual price-watchers (not a chart product), and anyone needing wallet interaction (read-only by design).

## 3. Competition

### 3.1 Field density (corrected fact)

The Analytics listing displayed **68 submissions as of 2026-12-04**. The 2 December landscape snapshot's per-track counts (4 Analytics / 3 AI Agents / 0 Consumer / 3 Trading) are obsolete; the per-track breakdown is no longer shown, and the field is an order of magnitude denser than the original landscape assumed. Submissions stay private until the deadline, so no entry can defensibly be named a current winner. Consequence baked into this PRD and the demo storyboard: **differentiation is stated in the first screen of the demo and the first paragraph of the README**, not buried in background sections.

### 3.2 Nearest competitors and the differentiation line

| Product | What it does well | ClaimFlow's distinct job |
|---|---|---|
| SHED | Launch-to-decay survival curves, birth-cohort registry, wallet lookup | No launch cohorts, survival curves, launchpad scoring, or wallet view |
| Stocklana / Peg Watch | Underlying peg premium, depth-adjusted premium, multiplier checks | Compare issuers' **relative return paths**, not a token against its underlying |
| OpenChainBench | Reproducible executable-peg/NAV/depth benchmarks | Publish editorial claims on CoinGecko series, not infrastructure benchmarks |
| RWAstats | Canonical multi-issuer grouping, tokenization ratios, embeds, MCP | Robust peer-relative anomaly formula, corporate-action gates, independent Solana checks, weekly note |
| Solana Narrative Tracker | Scheduled multi-source narrative synthesis | One deterministic claim family, not open-ended narratives |
| CoinGecko Widgets / Coin Insights | Live charts, short AI coin context | A computed claim with counterargument and reproducible evidence |
| Dune / Bubblemaps embeds | Strong live dashboards | The claim card carries formula, cohort, checks, and evidence — the embed alone is not the product |
| CoinGraph Agents | Provenance, `as_of`, fail-closed decisions | Deterministic calculation + human editorial approval, not an autonomous trading agent |

**One-line differentiation:** ClaimFlow compiles cross-issuer RWA return-path dislocations into reproducible claims; it is not a tokenization/venue/holder matrix and not a peg monitor.

### 3.3 Why the claim family is original

The claim is **cross-issuer RWA return-path dislocation** — explicitly not a launch-to-decay claim, not a premium/discount against underlying spot, not a TVL/fee comparison, not an issuer leaderboard, not a daily recap, not a corporate-action-adjusted total return, not a narrative score, and not a trading recommendation. Originality is bounded by the reviewed field ("not found in reviewed artifacts" ≠ global uniqueness); defensibility comes from the combination: a nontrivial peer-relative formula, a frozen cohort, explicit negative results, corporate-action gates, and independent Solana verification. The Builder Kit recipe for this track is literally "tokenized stocks on Solana" analytics — ClaimFlow lives in the same *domain* but is not the recipe's descriptive product, and every surface states so early.

## 4. Viability verdict

**Verdict: MODERATE** — as a production verdict, not a hackathon verdict. The honest assessment, stated because the track's own usefulness test is "a real problem for a specific user. Would someone use it next week?":

1. **The specific user exists but is vanishingly small.** "Solana newsletter writer covering tokenized equities" describes maybe a few dozen people worldwide. That clears the hackathon bar (specific, not large) but caps TAM until self-serve exists; next week's realistic user is the builder.
2. **The honest-negative design is scientifically excellent and commercially weak.** Most weeks, tightly correlated wrappers of one underlying will *not* produce a |z| ≥ 3, ≥ 25 bp, three-snapshot-confirmed dislocation. The modal output is "no" — which earns trust but not return visits. Value is contingent on market conditions the product does not control (after-hours equity gaps, dividend multiplier activations, venue outages do recur — the "something finally broke" week delivers a payoff no premium table can).
3. **The editorial loop does not scale past the builder.** Every publication requires issuer-terms review, a second-person counterargument review, an 8/10 originality rubric, and an independent arithmetic reviewer. Without self-serve, ClaimFlow is a **publication factory with one employee**.
4. **Where it genuinely wins:** the claim-with-counterargument-and-evidence artifact is unlike anything in the reviewed field. Writers' real fear — being publicly wrong on corporate actions, multipliers, thin venues — is exactly what the gates address. The evidence bundle gives writers a *citation*, the currency of their trade; the first claim card someone else embeds is a credible viral loop.
5. **Adoption barriers, ranked:** builder-as-editor (no self-serve) → episodic payoff (no-claim weeks share nothing) → discovery → trust deficit in a new domain → audience size.

**Judge-path fit is strong regardless:** original insight, best-in-field accuracy machinery, CoinGecko indispensable (removal ⇒ `COINGECKO_REQUIRED`, no output), Solana load-bearing (quote + RPC slots), sharable artifact (claim card). The production phases below are aimed squarely at the MODERATE→STRONG gap.

## 5. Phase 0 — Hackathon slice (Dec 2026)

### 5.1 Judge path (verbatim, non-negotiable)

> **One canonical RWA → one Solana-deployed target issuer/cohort (≥ 4 eligible issuers) → one cross-issuer return-path dislocation claim → one canonical edition with card, weekly note, counterargument and evidence bundle.**

A judge never evaluates another asset, compares multiple claims, watches a longitudinal study, or uses another publication channel. The judge-path invariants: one claim family only; 100 complete hourly buckets or no claim; frozen `cohortHash`; known-answer/property tests; independent Solana quote/RPC check; independent recomputation from the pinned bundle; CoinGecko removal = no publishable output; ≤ 3-minute demo. Every production item in §6 is **additive around this path — none replaces or widens it**.

The judge path sits inside the K = 3 multi-RWA watchlist (§5.2, goal 9): the judge walks one member of the ratified watchlist through the identical pipeline every other member runs; only one canonical edition publishes per cycle (`SPEC-BE.md` §9.5), so the judge never sees a leaderboard.

The judge-facing app is the production deployment at **https://claimflow.rectorspace.com** (Vercel Pro custom domain on LABS-1 — `DESIGN-ADR.md` ADR-014); no localhost or staging URL appears in the demo video, screenshots, or README instructions.

### 5.2 Hackathon-slice goals

1. One claim family only: cross-issuer RWA return-path dislocation.
2. Deterministic before editorial: every headline number is computed from versioned inputs before any prose exists.
3. Fail closed: no missing value becomes zero, no stale value becomes live, no failed quote becomes a confident claim.
4. Meaningful Solana verification: Solana-deployed target, independent quote-only Jupiter check, RPC mint/supply/slot evidence.
5. Publication with memory: pinned claims never change; latest-verified claims are explicitly versioned.
6. A real weekly workflow: one scheduled edition — verified claim or no-claim outcome with rejection reason.
7. Reproducible by a stranger: sanitized evidence bundle, formula version, independent recomputation path, ≤ 15-minute clean-clone setup.
8. **Amended cadence:** hourly snapshots (not the SPEC's original 15-minute default) satisfy the three-snapshot/≥ 5-minute persistence rule with 3× fewer calls; audit events begin as an append-only table, not a hash-chain subsystem.
9. **Multi-RWA watchlist (promoted from production v1):** K = 3 configurable candidate RWAs (env/config; final set ratified by RECTOR at Day-1 from the selection dossier), each monitored through the identical cohort pipeline; per-RWA fail-closed status rows (`monitoring` / `no-claim` / `claim-detected` / `blocked` + reason); one canonical published edition per cycle by the deterministic selection rule — first qualifying claim by strongest `|z|`, then highest cohort qualified 24h USD volume tiebreak; an all-K-no-claim cycle still yields the honest no-claim edition. Budget: ≤ 25 calls/evaluation per RWA, ≤ 75 per cycle.
10. **World-class UI bar:** the surface is built on shadcn/ui (new-york-v4) + Tailwind CSS v4 + Radix UI with an adopted design language (cal.com embed architecture, dub token/motion vocabulary, Tremor Raw + shadcn data-viz — `DESIGN-ADR.md` ADR-013): every screen token-driven, every failure a designed moment, the claim-card reveal as the shareable signature moment. The embed's zero-script contract (`SPEC-FE.md` §9) is untouched by theming.

### 5.3 Day-1 gates (preconditions, external)

- Analyst access form submitted by 10 Dec (hard close 12 Dec 23:59 UTC); key receipt recorded.
- Actual Analyst schema/quota verified against live endpoints.
- The K = 3 watchlist set ratified by RECTOR — each member with ≥ 4 eligible issuers **and** a Solana-deployed target, selected by the documented procedure (no hardcoded pick — `docs/SPEC-BE.md` §3.4/§3.5); the judge-path RWA is chosen from the ratified set.
- 100 complete hourly buckets available on the real key; venue/multiplier/corporate-action checks feasible; quote/RPC evidence obtainable; independent reviewer named.
- If any gate fails: re-select the cohort before coding, or publish an honest no-claim outcome — never fabricate evidence.

## 6. Production v1 (post-hackathon)

Goals, additive to the judge path:

1. **Self-serve claim generation** (the headline item — what turns MODERATE into STRONG): any writer generates a claim for any `/rwas/list` cohort without builder review. `latest-verified` publishes automatically when deterministic gates pass; human review gates only `pinned` publications and cohort changes; automated independent recomputation (second implementation path) runs on 100% of claims; counterargument review becomes sampled. Self-serve generalizes the hackathon's bounded K = 3 watchlist (§5.2, goal 9) into an open selection surface.
2. **Watchlist growth beyond the slice:** raise K above 3 once the budget dashboard proves headroom (plan-aware), keeping per-RWA fail-closed status rows and the deterministic edition selection rule.
3. **Automated corporate-action/unit feeds** for documented issuers (xStocks multiplier API first); unsupported issuers classify strictly as "cannot support publication" — never a guess. Replaces per-issuer manual review, which cannot scale and silently biases cohorts toward xStocks.
4. **Trimmed durable stack:** one managed Postgres, one cron worker, one blob store; hourly snapshots plus event-triggered evaluation on demand; revision-reconciliation retained (it is a data-accuracy requirement, not machinery).
5. **Verified-LLM narrative pass:** the deterministic skeleton remains the source of truth (every number string-matches computed JSON, enforced by a diff test); a constrained LLM may rephrase *only* the narrative paragraph around pre-computed facts, with a CI check that no number, timestamp, or issuer name changed. The claim sentence itself is never LLM-generated, at any phase.
6. **Delivery:** email/RSS for the weekly edition plus an on-verification alert — without delivery, usage depends on the user's memory.
7. **Embed ergonomics:** one canonical *claim* embed (never a price chart) with dark/light variants, oEmbed endpoint, copy-paste iframe/Markdown snippet.
8. **No-claim-week content:** a weekly "state of the evidence" aggregate summary (structural breaks, stale venues, spread percentiles across the cohort) — deterministic facts, no invented claims.
9. **Plan-aware budget:** the budget dashboard reads plan tier; after 31 Dec the Lite tier lacks Analyst-only endpoints (`/trades`-class), and behavior degrades explicitly, not silently.
10. **Thresholds validated, not asserted:** a published methodology version with a power analysis against observed cohort data (how often would the rule have fired historically?); config-versioned thresholds; the false-negative reality stated in docs.

## 7. Growth (post-v1)

- **Second claim family:** corporate-action-adjusted total return — the only sanctioned second family, shipped as a separately versioned claim type, never inside the judge path.
- **Issuer-credibility longitudinal score:** labeled research product, never a claim.
- **API/feeds** for other newsletters; **i18n** embeds (the claim-sentence template is small and cheap to translate).
- **Operating budget** anchored by the prize Lite plan (1 year), usage throttled to it.

## 8. Non-goals and hardening classifications

Classification legend: **PROMOTE-TO-GOAL** = becomes a production v1 goal · **KEEP-OUT** = stays a non-goal · **HACKATHON-ONLY** = acceptable for the 14-day slice; production replaces it.

| Item | Class | Disposition |
|---|---|---|
| One RWA / one target as *judge-path narrowness* | RESOLVED IN SLICE | Multi-RWA watchlist (K = 3) promoted into the hackathon slice (§5.2, goal 9; ADR-012); judge demo unchanged; open self-serve selection remains production v1 (§6.1) |
| One claim family *forever* | KEEP-OUT (for v1) | Second family only in growth, separately versioned (§7) |
| Full 7-job server machinery on a 14-day clock | HACKATHON-ONLY | Server boundary kept (ADR-002); trimmed per §6.4 |
| Builder-as-editor for every claim | PROMOTE-TO-GOAL (partial) | Auto-publish `latest-verified`; human gates on `pinned`/cohorts (§6.1) |
| Deterministic-only prose | HACKATHON-ONLY | Correct hackathon default; constrained-LLM narrative in v1 (§6.5) |
| Manual corporate-action/unit review | PROMOTE-TO-GOAL | Automated feeds + strict unsupported classification (§6.3) |
| Thresholds by assertion | HACKATHON-ONLY | Power analysis in production (§6.10) |
| English-only | HACKATHON-ONLY | i18n embeds in growth |
| One embed format, no ergonomics | HACKATHON-ONLY → PROMOTE-TO-GOAL | Variants/oEmbed/snippets in v1 (§6.7); claim embed never becomes a chart |
| No wallet/signing (read-only Solana) | KEEP-OUT (permanent) | Design principle; keeps Analytics positioning and avoids Trading-track drift |
| Multi-RWA sweeps, broad dashboards, longitudinal studies, social providers, extra channels **as claim content** | KEEP-OUT | Growth may ship labeled research separately; the claim compiler stays predictive-silent |
| Coin Insights context + Price V3 reference (v1.1 stretch) | PROMOTE-TO-GOAL (production) | Cheap, Analyst-included, strengthens evidence story; descoped for the 14 days |
| Monday-only weekly edition | PROMOTE-TO-GOAL | v1 adds on-verification publication + delivery (§6.6) |
| File-backed dev database | HACKATHON-ONLY | Managed Postgres + blob store in production |
| Single-editor minimal admin | HACKATHON-ONLY | Fine until multi-tenant; stays single-tenant with proper session security |
| No notifications/delivery | PROMOTE-TO-GOAL | Email/RSS in v1 (§6.6) |

Permanent non-goals (all phases): wallet connection/signing/payments/swaps; investment advice, price targets, convergence expectations, arbitrage instructions; a screener for every RWA; a full corporate-action engine, proof-of-reserves, or NAV calculator; general AI chat or autonomous agents; a CMS or public submission platform; native mobile, browser extension, podcast generation.

Anti-goals (failure even if technically working): pretty-but-empty cards; fabricated confidence (probabilities/p-values/"safe" badges); silent unit collapse; launch-survival drift; premium-table drift; thin-LLM drift; success theater; secret leakage; recipe reskin; a "minimal just-works" UI (default-styled forms, raw color utilities, unstyled failure states) — the design bar is the adopted system of goal 10 (`SPEC-UIUX.md` §11), not a bootstrap-gray afterthought.

## 9. Success metrics

**Hackathon (definition of done, artifact-demonstrated):** judge path end-to-end; ≥ 100 complete buckets or honest `INSUFFICIENT_DATA`; independent recomputation reproduces 100% of published headline values; all `SPEC-BE.md` §9.2 failure paths tested and visible; zero leaked secrets; ≥ 8/10 originality rubric on any published claim; attribution on 100% of data surfaces; a second person reproduces from a clean clone in ≤ 15 minutes; 14-day projected usage < 60,000 calls across the whole watchlist (≤ 75 per hourly cycle) with the per-endpoint breakdown satisfied on `/methodology` (the budget panel) plus `/key` evidence; ≥ 3 consecutive scheduled evaluation cycles across the watchlist with no partial publication; the K = 3 watchlist rendered with per-RWA status rows (no blank row); at least one honest edition (verified claim **or** documented no-claim).

**Production v1:** one claim cited by an external writer (the headline metric); embed views; writer return rate; no-claim-week engagement with the "state of the evidence" summary; share of publications auto-published without human gate; false-negative/positive behavior of thresholds versus the published power analysis.

No predictive-accuracy or convergence claims are made or measured at any phase: ClaimFlow measures dislocation and evidence quality, never whether a gap closes.

## 10. Risks

| Risk | Severity | Mitigation |
|---|---|---|
| Field density (68 submissions and growing) | High | Differentiation in first screen of demo and first paragraph of README; the claim-evidence artifact is visually unlike matrix/peg products |
| No-claim-heavy usage pattern | High | Honest-negative framing as rigor; in-slice K = 3 watchlist multiplies the chance of a claim-bearing week (ADR-012); production "state of the evidence" weekly summary; on-verification alerts |
| Builder-in-the-loop blocks self-serve | High | Phased v1 auto-publish design (§6.1) sequenced *after* the hackathon freeze |
| Day-1 gates fail (no eligible cohort on the real key) | High | Gate-driven re-selection procedure (`SPEC-BE.md` §3.4); honest no-claim edition is an acceptable, prize-eligible-shaped outcome |
| Analyst form missed (12 Dec close) | Medium | Submit by 10 Dec; recorded as a Day-0 gate |
| Over-built server on a 14-day clock | Medium | ADR-002 owns the tradeoff; hourly cadence, append-only audit, trimmed jobs |
| Recipe-reskin pattern-match by judges | Medium | Peer-relative formula + gates + counterargument stated up front; §3.3 language reused on every surface |
| CoinGecko revision drift (2-day revision window) | Medium | Revision reconciliation job, versioned evaluations, no silent rewrites |
| Rate-limit exhaustion mid-run | Medium | Budget ceiling (25 calls/evaluation per RWA, ≤ 75 per cycle across the watchlist), backoff, stop-on-exhaustion, no partial publication |
| Key exposure | Critical | Single-key policy, server-only secrets, secret scanning, redaction; rotation incident process |
| Design system slips into AI slop under deadline pressure | Medium | Adopted system is pinned and binding (`DESIGN-ADR.md` ADR-013; `SPEC-FE.md` §1.1/§1.4, `SPEC-UIUX.md` §11): tokens only, named animations with reduced-motion fallbacks, designed states per surface — anti-slop floor is a review checklist, not taste |

## 11. Editorial policy (all copy)

Research-only, non-advice positioning. Prohibited terms in published copy: *mispricing, arbitrage, fair value gap, expected reversion, buy, sell*. Required vocabulary: *dislocation, divergence, path difference*. The robust score is always labeled "robust score, not a probability." All synthetic fixtures are visibly labeled; no synthetic result is presented as observed market data. Computed values are immutable in every interface; only prose fields are editable, and the tool — not a human — generates the edition (the editor only approves).

## 12. Key dates

| Date (UTC) | Event |
|---|---|
| 10 Dec 2026 | Internal target: Analyst access form submitted (2-day buffer) |
| 12 Dec 2026, 23:59 | Analyst access form closes (external) |
| 15 Dec 2026, 23:59 | Submission deadline |
| 22 Dec 2026 | Winners announced; activation form within 14 days (by 15 Jan 2027) |
| 31 Dec 2026 | Complimentary Analyst access ends |

## 13. Open RECTOR decisions

Enumerated with recommended defaults in [`DESIGN-ADR.md`](DESIGN-ADR.md) §10 (claim-family ratification, cohort dossier, editorial stance, reviewers, deployment/secrets, publication scope, prose policy, final acceptance). No implementation plan is authorized by this PRD alone.
