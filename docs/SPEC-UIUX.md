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

## 11. Visual language (constraints, not brand book)

- Typography: system stack or one self-hosted face; tabular numerals for all computed values.
- The claim card is monochrome-first with one accent for status; it must remain legible when screenshotted into a newsletter (the shareability surface).
- Embed themes: light/dark only; no theming surface beyond that.
- No marketing chrome on public claim surfaces — the card reads like a citation, not an ad.
