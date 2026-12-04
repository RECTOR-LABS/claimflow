# ClaimFlow — Backend Specification (SPEC-BE)

**Version:** 1.0 (docs baseline) · **Scope:** server, jobs, data, provider contracts, evidence bundle, tests, security
**Companions:** [`PRD.md`](PRD.md) · [`SPEC-FE.md`](SPEC-FE.md) · [`SPEC-UIUX.md`](SPEC-UIUX.md) · [`DESIGN-ADR.md`](DESIGN-ADR.md)

---

## 1. Architecture overview

ClaimFlow is a server-rendered web application with scheduled evaluation jobs. The browser never calls CoinGecko, Jupiter, or Solana RPC directly; every upstream credential stays server-side (ADR-002 owns why a server exists despite the FAQ's "static is fine"). The server has six service boundaries (§2), one scheduler, one relational store, and blob-backed evidence projections.

**Multi-RWA watchlist (in the hackathon slice).** The server monitors **K = 3** candidate RWAs (§3.5), each run through the identical cohort pipeline of §3.4/§7. One canonical published edition exists per cycle, chosen by the deterministic selection rule of §9.5; the judge path (`PRD.md` §5.1) stays a single-RWA walk of that same pipeline and is unchanged.

### 1.1 Recommended stack (implementation-plan input, not yet committed)

| Concern | Choice | Rationale |
|---|---|---|
| App framework | Next.js 15 (App Router, TypeScript) | SSR pages, script-free `/embed/[claimId]` route, API routes, server components in one codebase; single deploy |
| Upstream schema validation | zod per endpoint | Every upstream response validated before use; `SCHEMA_DRIFT` falls out of the contract |
| Database | Postgres (Neon/Supabase free tier) + Drizzle ORM | Advisory locks give the single-flight evaluation lock; append-only `audit_events` table (not a hash-chain subsystem) for the hackathon |
| Charts | Server-rendered SVG polyline for the embed (no scripts allowed there); light client lib (Recharts) only inside the workspace | Embed contract forbids third-party scripts |
| Solana | `@solana/web3.js` (`getAccountInfo`, `getTokenSupply`); Jupiter quote via plain `fetch` (no SDK) | Read-only; minimal surface |
| Editor auth | Single-editor password + signed session cookie (`iron-session`) + CSRF token | Matches the trimmed security posture |
| Evidence bundles | Public projections as static JSON (repo/object store) for the hackathon; S3/R2 in production | Public recomputation contract (§12) |
| Tests | vitest + fast-check; recorded sanitized fixtures per endpoint | Known-answer + property tests (§13) are acceptance criteria |

Dev may use a file-backed database; the README documents migration to the demo deployment.

## 2. Service boundaries (modules)

Six services, trimmed for the 14-day window (hourly snapshot cadence, one cron worker, Postgres advisory-lock single-flight, revision reconciliation retained). The watchlist (§3.5) is an orchestration concern across these services, not a seventh boundary: the scheduler iterates the K configured RWAs through the same evaluation/publication services, and the usage service enforces the per-RWA and per-cycle budget ceilings (§4.4).

1. **Read API** — watchlist, canonical RWA, cohort, current evaluation, publication, evidence bundle, weekly edition. Public, no auth, rate-limited.
2. **Evaluation service** — validates schemas, builds buckets, computes the formula, applies gates, writes the audit record and candidate status. Single-flight per `(cohortHash, window)`.
3. **Solana verification service** — quote-only Jupiter `/order` and read-only Solana RPC (`getAccountInfo`, `getTokenSupply`), slot-recorded.
4. **Publication service** — immutable versioning, rendered HTML/Markdown, canonical edition rendering, audit events. Enforces computed-field immutability server-side.
5. **Editor service** — cohort/issuer review, prose-only editing, approval, originality-rubric scoring. Authenticated single editor.
6. **Usage service** — `/key` polling, call counting by endpoint, budget projection, and the budget circuit-breaker that blocks new evaluations above the configured ceiling.

## 3. Day-1 gates and cohort selection

### 3.1 Gates (preconditions to any implementation)

| # | Gate | Failure action |
|---|---|---|
| G1 | Analyst access form submitted by 10 Dec (hard close 12 Dec 23:59 UTC); key receipt recorded | Stop; no build without confirmed access |
| G2 | Live endpoint schema capture on the actual Analyst key (`/rwas/list`, `/rwas/{id}`, `/coins/markets`, `/coins/{id}/market_chart`, `/rwas/{id}/tickers`) | Stop-and-fix; endpoint substitutions are not allowed |
| G3 | K = 3 candidate RWAs ratified by RECTOR as the watchlist set (§3.5), **each** member passing the §3.4 procedure (≥ 4 eligible issuers and a Solana-deployed target); the judge-path RWA is chosen from the ratified set | Re-select the failing member before coding; fewer than 3 passing members ⇒ stop and re-rank from `/rwas/list` |
| G4 | ≥ 100 complete hourly buckets for the chosen cohort on real data | Re-select or accept a no-claim edition |
| G5 | Venue/multiplier/corporate-action checks feasible per issuer; unsupported issuers identified | Exclude and record; never guess |
| G6 | Quote/RPC evidence obtainable (Jupiter order quote, `getAccountInfo`, `getTokenSupply`) | Stop-and-fix on provider access |
| G7 | Independent reviewer named (arithmetic, Solana, editorial) | No publication without a named reviewer |
| G8 | Budget projection < 60,000 calls over 14 days across the whole watchlist (§4.4: 25 calls/evaluation per RWA, ≤ 75 per cycle) | Reduce cadence or K, not gates |

An honest no-claim outcome is an acceptable result of honest gates; fabricated evidence is never acceptable.

### 3.2 CoinGecko plan gates per endpoint

Demo/paid include: `/rwas/list`, `/rwas/{id}` (tokens/issuers), `/coins/markets`, `/coins/{id}/market_chart` hourly, onchain pools/info, `/insights` (Analyst+), `/key` (Basic+). Basic+ only: `/rwas/{id}/tickers`. Analyst+ only: onchain `/trades`, optional pool OHLCV full history. The endpoint map with verified fields is §4.1; plan degradations (post-31 Dec Lite tier) surface as explicit feature loss in the budget dashboard, never silent behavior change.

### 3.3 Webhook exclusion

Webhooks are not part of hackathon access. All scheduling is REST polling (§10). No webhook subscription is requested or used anywhere.

### 3.4 Cohort/target selection procedure (no hardcoded pick)

Day-1 algorithm — the RWA/target is **computed from live eligibility**, then ratified by RECTOR (`DESIGN-ADR.md` §10, item 3 — cohort ratification). `gold`, `amazon`, `adobe` are documentation examples only.

1. Enumerate `GET /rwas/list` (optionally filtered by `asset_type`).
2. Per candidate: `GET /rwas/{id}?tokens=true&tokenized_market_data=true`; group tokens by `issuer_details.id`.
3. Count issuers with ≥ 1 `solana` network address in `platforms`.
4. Require cohort ≥ 4 issuers **and** ≥ 1 target-eligible issuer (Solana-deployed, passing fresh volume/spread floors from `/coins/markets` + `/rwas/{id}/tickers`).
5. Rank candidates by aggregate qualified 24h USD volume.
6. Emit a **cohort dossier** (issuer list, networks, floors passed, bucket counts, projected budget) for RECTOR ratification.
7. Freeze: the ratified `cohortHash` pins issuer IDs, target token, `baseHour`, and `formulaVersion` before any calculation.

### 3.5 Multi-RWA watchlist configuration (K = 3)

The hackathon slice monitors **three** canonical RWAs, not one. Each is a full, independent instance of the §3.4 selection procedure and the §7 cohort pipeline — same floors, same gates, same fail-closed taxonomy, same publication rules. The watchlist is **configurable, never hardcoded**: members are named in environment/config (`WATCHLIST_1_ID`, `WATCHLIST_2_ID`, `WATCHLIST_3_ID` — or equivalent), resolved through the same `/rwas/list` canonical-ID resolution as any other RWA, and each member cohort is frozen with its own `cohortHash`.

- **Ratification:** the final K = 3 set is ratified by RECTOR at Day-1 (gate G3) from the ranking produced by the §3.4 procedure (steps 1–6 run per candidate). `gold`, `amazon`, `adobe` remain documentation examples only — the procedure computes the set, the config only holds the ratified IDs.
- **Per-RWA status rows:** every watchlist member always has an exact status — `monitoring` (pipeline running, no gate outcome yet), `no-claim` (evaluated; did not meet the evidence bar, rejection reason recorded), `claim-detected` (gates passed; candidate claim exists), or `blocked` with a machine-readable reason (any §9.2 status, e.g. `INSUFFICIENT_DATA`, `SOLANA_TARGET_REQUIRED`, `CORPORATE_ACTION_PENDING`). There is no blank, unknown, or partially-failed row; a member that cannot be evaluated names why. The status enum is exported as part of the BE↔FE contract (§9.2) and rendered per-RWA in the FE watchlist view (`SPEC-FE.md` §2.1) and the UIUX "state of the evidence" screen (`SPEC-UIUX.md` §4).
- **Budget coupling:** each member evaluation costs ≤ 25 external calls (§4.4); the cycle ceiling across all K is ≤ 75 calls. Any member that would push the cycle over the ceiling is skipped this cycle with a `blocked`/budget reason — never partially evaluated.
- **Failure isolation:** a failing member never contaminates the others. `SCHEMA_DRIFT` stops evaluation for that endpoint version across the watchlist (the endpoint contract is shared), but every other failure mode — stale venue, structural break, no route, corporate action — blocks only its own member's row. The CoinGecko-removal test (`COINGECKO_REQUIRED`) fails closed **across the entire watchlist**: no member yields publishable output without the CoinGecko key.

## 4. CoinGecko provider contract

### 4.1 Endpoint map (verified fields)

| Feature | Endpoint | Verified fields | Use |
|---|---|---|---|
| RWA discovery | `GET /rwas/list` (`asset_type=stock\|commodity\|etf` optional; full list, no pagination) | canonical id, symbol, name, asset type | Selector + canonical ID resolution |
| Issuer cohort | `GET /rwas/{id}?tokens=true&tokenized_market_data=true` | `tokens[].id`, `platforms` (network→address), `issuer_details.{id,name}`; `tokenized_market_data` = aggregated onchain market, **not underlying spot** | Issuer grouping, platform mapping, metadata |
| Current prices | `GET /coins/markets?vs_currency=usd&ids=...` (≤ 250 ids) | `current_price`, `total_volume`, `last_updated` | `P_i(t)`, volume eligibility, freshness |
| Historical paths | `GET /coins/{id}/market_chart?vs_currency=usd&days=7&interval=hourly` | `prices`, `market_caps`, `total_volumes`; hourly valid for 2–90 days; values revisable ≤ 2 days | All `P_i(b)` inputs, complete buckets |
| Venue quality | `GET /rwas/{id}/tickers?depth=true&dex_pair_format=symbol` (100/page) | `coin_id`, `converted_last.usd`, `converted_volume.usd`, `bid_ask_spread_percentage`, `last_traded_at`, `last_fetch_at`, `is_anomaly`, `is_stale`, depth fields | Venue gates, counterarguments |
| Solana pools | `GET /onchain/networks/solana/tokens/{address}/pools?include=base_token,quote_token,dex` (first page only) | pool `address`, `reserve_in_usd`, `volume_usd`, `transactions`, `pool_created_at` | Pool/venue counterarguments |
| Token info | `GET /onchain/networks/solana/tokens/{address}/info` | `decimals`, `coingecko_coin_id`, `holders.count`, `holders.distribution_percentage`, `holders.last_updated`, `mint_authority`, `freeze_authority`, `gt_verified` | Decimals cross-check, counterarguments |
| Recent trades | `GET /onchain/networks/solana/tokens/{address}/trades?trading_period=1d&include_anomalous=false` | `block_timestamp`, `tx_hash`, `price_from_in_usd`, `price_to_in_usd`, `is_anomalous` | Independent last-trade context |
| Pool OHLCV (optional) | `GET /onchain/networks/solana/pools/{pool}/ohlcv/hour?aggregate=1&currency=usd&token=base&include_empty_intervals=false` | `ohlcv_list[[ts,o,h,l,c,v]]` | Optional spot check; never in the formula |
| Insights (optional v1.1) | `GET /insights?coin_id=...` | `title`, `description`, `related_coin_ids`, `posted_at` | Labeled context, never causal/formula input |
| Usage | `GET /key` | `rate_limit_request_per_minute`, `monthly_call_credit`, `current_total_monthly_calls`, `current_remaining_monthly_calls` | Budget dashboard + circuit breaker |

### 4.2 Per-endpoint zod schemas and `SCHEMA_DRIFT`

Each endpoint has a zod schema capturing every load-bearing field above. A response missing or mistyping a required field throws `SCHEMA_DRIFT(endpoint, field)`, which **stops all evaluation for that endpoint version** — no claim, no partial run, no inference of missing values. Schema captures are recorded as sanitized fixtures (§13).

### 4.3 Cache policy

| Data | Freshness | Notes |
|---|---|---|
| `/rwas/list` | 24 h | Slow-changing discovery |
| Cohort detail | 6 h | Issuer mapping changes slowly |
| `/coins/markets` | 60–90 s | Current price/freshness without excess polling |
| `/coins/{id}/market_chart` | 15 min | Recent data, with revision flags (`REVISION_POSSIBLE` < 48 h) |
| `/rwas/{id}/tickers` | 60 s | Venue freshness/anomaly flags |
| Solana pool/token info | 5 min | Context/holder evidence |
| Solana recent trades | 60 s | Last-trade context |
| Jupiter `/order` | Never cached | Time-sensitive live validation |
| Jupiter Price V3 (optional) | 60 s | Secondary reference only |
| Coin Insights (optional) | 1 h | Context only |
| `/key` | 15 min + after each run | Budget monitoring |

Every cached response is stored with `fetchedAt`, `asOf`, `cacheStatus` (`LIVE`/`CACHED`/`STALE_CACHE`), and response hash. Within-window `CACHED` may support a claim if every other gate passes; beyond-window `STALE_CACHE` is inspectable but cannot create a new live claim.

### 4.4 Rate limits, backoff, budget

- CoinGecko client configured to 20 req/min sustained, 200/min burst ceiling, ≤ 4 concurrent upstream requests — well under Analyst's 500/min. **Errors count toward the budget** and are recorded like successes.
- Jupiter: keyless ≤ 1 request / 2.1 s; with a key ≤ 1 req/s. ≤ 2 quote calls per evaluation (one required `/order`, one optional Price V3).
- Retry **only** transient `429`/`5xx`, exponential backoff with full jitter, ≤ 3 attempts; honor server-provided reset/backoff headers.
- Never retry `400`/`401`/`403`/`1020` — surface a sanitized configuration/access error with request ID and endpoint.
- Rate-limit exhaustion **stops the whole evaluation** (`RATE_LIMITED`); 5xx after the retry budget yields `UPSTREAM_UNAVAILABLE`. A partial cohort never publishes.
- Per-evaluation external-call ceiling: **25 per RWA** (23 CoinGecko + 2 Jupiter): 1 list + 1 cohort + 1 markets + ≤ 10 charts + ≤ 2 ticker pages + ≤ 2×(pool+info+trades) + 2 Jupiter + 1 insights + 1 `/key`. With the K = 3 watchlist (§3.5), the per-cycle ceiling is **≤ 75 calls** (3 × 25; the `/rwas/list` and `/key` results are shared across members, so the true cycle cost is lower). One hourly cycle over 14 days (75 × 24 × 14) projects ~25,200 calls; the planning ceiling with 50% contingency is ~37,800 — well under the same < 60,000 gate (G8) and under 8% of the complimentary Analyst plan's 500,000 calls. A member skipped on budget grounds is never partially evaluated. `/key` is the source of truth; the usage service blocks evaluations above the configured per-RWA and per-cycle budgets.

### 4.5 Source-call manifest

Every load-bearing call is recorded as a `SourceCall`: `provider`, `endpoint`, sanitized parameters (credentials and auth headers redacted), `requestId`, `fetchedAt`, `httpStatus`, `responseHash`, `cacheStatus`, `rateHeaders?`. `asOf` = oldest load-bearing `fetchedAt`; `completedAt` = newest. No response is "successful" merely because HTTP completed — schema validation must pass first.

## 5. Jupiter contract (quote-only)

1. Decimals `d` from CoinGecko Token Info must agree with `getTokenSupply.decimals` (and, if enabled, Jupiter `decimals`); mismatch or absence ⇒ `UNIT_UNVERIFIED`. `detail_platforms.decimal_place` is a non-blocking display annotation only.
2. `inputAmount = floor((100 / P_i(t)) × 10^d)` raw units. If `≤ 0` ⇒ `INSUFFICIENT_QUOTE_AMOUNT` (never round up — that changes the check size). If `outUsdValue` is absent/non-positive ⇒ `CROSS_CHECK_FAILED` (never derive a price from an incomplete quote).
3. `GET /swap/v2/order` with `inputMint` = RWA mint, `outputMint` = `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`, `amount` = `inputAmount`, `swapMode=ExactIn`, `slippageBps=50`, **no `taker`** ⇒ quote-only response.
4. `Q_i = outUsdValue / (inAmount / 10^d)`; `quoteDifference = Q_i / P_i(t) - 1`.
5. Tolerance `τ = max(0.01, spreadFraction + 0.005 + abs(priceImpact)/100)` with `spreadFraction` = qualified ticker's `bid_ask_spread_percentage / 100` when available. `abs(quoteDifference) > τ` ⇒ `CROSS_CHECK_FAILED`.
6. Record `otherAmountThreshold`, `priceImpact`, `feeBps`, `router`, `mode`, route summary as **evidence, not formula inputs**. No transaction is created, signed, simulated, or submitted — ever.

## 6. Solana RPC contract (read-only)

- `getAccountInfo(mint)`: verifies existence, records `ownerProgram` and `rpcSlot`. Null account, wrong owner program ⇒ mint verification failure with slot and reason; no publication from that issuer.
- `getTokenSupply(mint)`: records `amount`, `decimals`, `uiAmountString`, second `rpcSlot`. Decimals disagreement ⇒ `UNIT_UNVERIFIED`.
- xStocks multiplier: where the parsed Token-2022 `ScaledUiAmount` extension is available, record `multiplier`, `new_multiplier`, `new_multiplier_effective_timestamp`; never infer fields the RPC does not expose. Current/pending values and activation time come from the xStocks public multiplier endpoint; the documented 15-minute interaction pause around activation is applied.
- RPC provider label is documented (`rpcUrlLabel`); only the allowlisted RPC host is called.

## 7. Data model

| Entity | Required fields |
|---|---|
| `CanonicalRwa` | `id`, `symbol`, `name`, `asset_type` |
| `WatchlistEntry` | `rwaId`, `slot` (1–K), `cohortHash?`, `status` (`monitoring` / `no-claim` / `claim-detected` / `blocked`), `blockedReason?` (§9.2 status value), `lastCycleAt?`, `updatedAt` — one row per ratified watchlist member, fail-closed: a row always names its exact state |
| `Issuer` | `id`, `name`, `termsUrl`, `termsReviewedAt`, `termsReviewStatus`, `reviewer` |
| `IssuerToken` | `coinId`, `issuerId`, `networks[{network,address}]`, `decimals`, `priceUnitStatus`, `gtVerified` |
| `CorporateActionCheck` | `issuerId`, `currentMultiplier?`, `pendingMultiplier?`, `activationDateTime?`, `sourceUrl`, `fetchedAt`, `status`, `notes` |
| `Cohort` | `canonicalId`, `issuerTokenIds`, `cohortHash`, `baseHour`, `formulaVersion`, `createdAt`, `completeBucketCount` |
| `SourceCall` | `provider`, `endpoint`, `sanitizedParams`, `requestId`, `fetchedAt`, `httpStatus`, `responseHash`, `cacheStatus`, `rateHeaders?` |
| `PricePoint` | `coinId`, `bucketMs`, `priceUsd`, `sourceHash` |
| `PathPoint` | `issuerId`, `bucketMs`, `cumulativeReturn`, `peerMedianReturn`, `divergence` |
| `QuoteCheck` | `inputMint`, `outputMint`, `inAmount`, `outUsdValue`, `priceImpact`, `feeBps`, `routePlanSummary`, `quoteFetchedAt`, `tolerance`, `difference`, `status` |
| `MintCheck` | `mint`, `ownerProgram`, `decimals`, `supplyRaw`, `supplyUi`, `rpcSlot`, `rpcUrlLabel`, `fetchedAt`, `status` |
| `Claim` | `claimId`, `canonicalId`, `issuerId`, `formulaVersion`, `cohortHash`, `baseHour`, `asOf`, `completedAt`, `sign`, `currentDivergence`, `medianDivergence`, `mad`, `robustScore`, `persistenceCount`, `evidenceGrade`, `status`, `counterarguments[]` |
| `Publication` | `claimId`, `version`, `createdAt`, `createdBy`, `reviewStatus`, `canonicalHtml`, `evidenceBundleHash`, `embedKind` |
| `Edition` | `weekStart`, `weekEnd`, `claim?`, `rejection?`, `selectedFrom[]` (per-RWA cycle outcomes across the watchlist), `reviewedBy`, `reviewedAt`, `publishedAt`, `bodyMarkdown`, `canonicalUrl` — at most one canonical claim edition per cycle, chosen by the §9.5 rule; an all-K no-claim cycle yields the honest no-claim edition with every member's rejection reason |
| `ClaimEdition` | `claimId`, `publicationId`, `editionId`, `evidenceBundleHash`, `canonicalUrl` — composes the one `Claim`, its `Publication`, its `Edition`, and the evidence bundle into the single judge-path output |
| `AuditEvent` | `actor`, `action`, `entityType`, `entityId`, `at`, `beforeHash`, `afterHash` (append-only table for the hackathon) |

### 7.1 Cohort construction

1. All tokens from `/rwas/{id}?tokens=true&tokenized_market_data=true`.
2. Require `id`, `issuer_details.id`, `issuer_details.name`, ≥ 1 network/address in `platforms`.
3. Group by `issuer_details.id`; one token per issuer = highest fresh `total_volume` USD (`/coins/markets`), ties by `coinId` ascending. Select exactly one target issuer with a Solana deployment; all others are peers only.
4. Exclude any issuer whose identity, platform, terms review, or unit/corporate-action status cannot be established.
5. Require `N ≥ 4` issuers and ≥ 1 Solana address. Freeze for the evaluation window; new issuers never enter retroactively.

**Venue eligibility floors (visible data-quality thresholds, never tuned to force a claim):** ≥ 1 qualified ticker per issuer with `converted_volume.usd ≥ 10,000`, `bid_ask_spread_percentage ≤ 2`, `is_stale=false`, `is_anomaly=false`, `last_traded_at` within 15 min of `completedAt`, `last_fetch_at` within 5 min of `completedAt`.

### 7.2 Buckets, base hour, timestamps

- Window: 7 days ending at the current evaluation hour. `bucketMs = floor(ts/3,600,000)×3,600,000` (UTC hour).
- `baseHour` = earliest UTC hour where **every** cohort issuer has a valid price. A bucket is complete only when every issuer has a valid price in it; incomplete buckets are excluded — never interpolated or forward-filled.
- ≥ 100 complete buckets required, else `INSUFFICIENT_DATA`; ≥ 144 qualifies evidence grade A.
- Timestamp semantics: `fetchedAt` (received), `asOf` (oldest load-bearing `fetchedAt` — the claim cannot appear newer than its oldest input), `completedAt` (newest), `last_updated` (≤ 15 min of `completedAt` for a live candidate), `last_traded_at` (≤ 15 min), `last_fetch_at` (≤ 5 min), `quoteFetchedAt` (not interchangeable with `asOf`), `rpcSlot`, `posted_at` (insights only).

## 8. Formula module (pure functions)

Unitless, deterministic, no hidden state, no I/O. Inputs: `PricePoint[]` per issuer + current `P_i(t)`; outputs: path points, baseline, score, persistence.

```
R_i(b)   = P_i(b) / P_i(b0) − 1                      // cumulative return since base hour
M_-i(b)  = median_{j≠i} R_j(b)                        // leave-one-out median peer path
D_i(b)   = R_i(b) − M_-i(b)                           // path divergence
m_i      = median(D_i(b))  over complete buckets      // baseline level
s_i      = median(|D_i(b) − m_i|)                     // median absolute deviation
ε        = 0.0001                                     // 1 bp denominator floor
z_i(t)   = (D_i(t) − m_i) / (1.4826 × s_i + ε)        // robust score — NOT a probability/p-value
E_i(t)   = |D_i(t) − m_i|                             // excess path divergence
```

Display: fractions as percentages (2 dp); `z` at 1 dp labeled "robust score, not a probability"; volumes = 24h USD; no market-cap weighting; full precision internally, rounding presentation-only. Return paths avoid the absolute-unit trap (the rationale is ADR-001): each issuer is compared only with its own past, eliminating raw-level/unit differences — but any multiplier change inside the window still excludes the issuer as `STRUCTURAL_BREAK`.

**Persistence:** sign of `D_i(t) − m_i` must hold in three consecutive snapshots ≥ 5 min apart, all sharing one `cohortHash`. Any change to issuer membership, target token, `baseHour`, or `formulaVersion` — or a missing/stale/invalid snapshot or sign change — **resets persistence to zero**.

**Evidence grade** (deterministic label, not confidence): A = ≥ 144 buckets, ≥ 5 issuers, qualified venue volume ≥ $50,000, quote difference ≤ 0.75%; B = ≥ 100 buckets, ≥ 4 issuers, ≥ $10,000, within computed tolerance. No grade when any publication gate fails.

## 9. Publication gates and status taxonomy

### 9.1 Publication gates (`VERIFIED` requires all)

≥ 4 eligible issuers · ≥ 100 complete buckets · `|z_i(t)| ≥ 3` · `E_i(t) ≥ 0.0025` · three consecutive same-sign snapshots, ≥ 5 min apart, one `cohortHash` · fresh qualified venues · verified units · no unresolved corporate action · passing independent Solana check.

### 9.2 Closed status enum (the BE↔FE contract)

Exported once; every value has a user-visible message and publication behavior (`SPEC-FE.md` §5 consumes this; `SPEC-UIUX.md` §5 maps each to its user-facing state). The same enum drives the per-RWA watchlist rows (§3.5): a `blocked` watchlist member names its §9.2 status value as `blockedReason`; `VERIFIED`/candidate rows surface as `claim-detected` or `no-claim`:

| Status | Publication behavior |
|---|---|
| `VERIFIED` | Eligible for publication |
| `SOLANA_TARGET_REQUIRED` | No evaluation/publication; select a Solana-deployed target or stop |
| `INSUFFICIENT_DATA` | No baseline, no claim; never interpolate |
| `INSUFFICIENT_QUOTE_AMOUNT` | No publication; check size never rounded up |
| `STALE` | Persistence pauses; re-entry requires a new `cohortHash`; last good snapshot shown only with age |
| `STALE_CACHE` | Inspectable; cannot create a new live claim |
| `LOW_LIQUIDITY` | No publication from that issuer; thresholds visible |
| `WIDE_SPREAD` | No publication from that issuer; thresholds visible |
| `STRUCTURAL_BREAK` | Issuer removed; recompute only as a new cohort version; never silently rebase |
| `CORPORATE_ACTION_PENDING` | Publication suppressed (activation ≤ 24 h); beyond 24 h shows a warning + timestamp |
| `UNIT_UNVERIFIED` | No independent-quote approval, no publication |
| `NO_ROUTE` | No publication; no fallback to an older quote |
| `CROSS_CHECK_FAILED` | No publication; actual difference and tolerance shown |
| `RATE_LIMITED` | Pause new evaluations; respect reset/backoff; no partial-run publication |
| `UPSTREAM_UNAVAILABLE` | After retry budget; missing values never become zero |
| `SCHEMA_DRIFT` | Stop all evaluation for that endpoint version |
| `COINGECKO_REQUIRED` | Dependency-removal test outcome: no publishable output |
| `NO_CLAIM` | Honest negative; edition states the target did not meet the evidence bar and why |

### 9.3 Publication states

`DRAFT` → `VERIFIED` → (`REJECTED` with reason code) → `PUBLISHED_PINNED` (immutable) / `PUBLISHED_LATEST_VERIFIED` (versioned, each with own `asOf`) → `SUPERSEDED` (linked, never deleted or silently rewritten). Pinned publications are byte-for-byte immutable; latest-verified gains a new version + `asOf` only from a new `VERIFIED` evaluation — never from a cache refresh.

### 9.4 Revised inputs

CoinGecko may revise history ≤ 2 days. Buckets < 48 h old are marked `REVISION_POSSIBLE`. The revision-reconciliation job (every 6 h) compares original/revised source hashes; a load-bearing change creates a **new evaluation version**, links both, labels the difference, and marks the old claim `REVISION_PENDING` with old/new hashes and changed buckets. A published claim is never silently rewritten.

### 9.5 Canonical edition selection across the watchlist (deterministic)

One canonical published edition exists per cycle — the judge path (`PRD.md` §5.1) is untouched: the judge sees exactly one claim edition, never a leaderboard. When more than one watchlist member produces a `VERIFIED` candidate in the same cycle, the published claim is chosen by a fixed, computed rule — never editorial preference, never "most interesting":

1. **Strongest robust score first:** the candidate with the largest `|z_i(t)|` wins.
2. **Tiebreak:** if two candidates share the same rounded `|z|` (1 dp, as displayed), the one whose cohort has the higher aggregate qualified 24h USD volume wins.
3. **Still tied:** lower `claimId` lexicographic order — deterministic, reproducible, recorded in the edition's `selectedFrom[]` with every candidate's `|z|` and cohort volume.

An all-K-no-claim cycle still yields the honest no-claim edition, stating each member's rejection reason. Selection happens **after** all gates; it never lowers a gate or promotes a candidate that failed one. Unpublished candidates remain inspectable per-RWA (§11.1) but only the selected edition is the published output.

## 10. Jobs (one cron worker)

| Job | Schedule | Idempotency / failure |
|---|---|---|
| RWA discovery + cohort refresh | 6 h | Key `(canonicalId, targetIssuerId, window)`; failure leaves the previous cohort untouched |
| Snapshot evaluation | **hourly per watchlist member** (amended from the SPEC's 15-min default; persistence needs only 3 snapshots ≥ 5 min apart) | Key `(rwaId, cohortHash, window)`; Postgres advisory-lock single-flight; no overlapping run; per-member ≤ 25 calls, per-cycle ≤ 75 (§4.4) |
| Persistence evaluation | hourly, following snapshot, per member | Resets on missing/stale/invalid snapshot, sign change, or any cohort-hash change |
| Weekly draft | Monday 09:00 UTC | One draft per ISO week for the §9.5-selected canonical edition; editor review required before publication |
| Revision reconciliation | 6 h | Compares original/revised hashes; new version only on load-bearing change (§9.4) |
| Usage/budget audit | 15 min + after each run | Stores `/key` values; blocks evaluations above budget |
| Retention cleanup | daily | Deletes only expired non-publication raw bundles; preserves publication evidence + audit hashes |
| Event-triggered evaluation | on demand (manual run) | Same single-flight key; production v1 keeps this and adds it as the primary trigger for on-verification publishing |

## 11. API surface

### 11.1 Public read API (no auth)

| Route | Returns |
|---|---|
| `GET /api/watchlist` | Per-RWA status rows for the ratified watchlist (§3.5): `rwaId`, status (`monitoring`/`no-claim`/`claim-detected`/`blocked`), `blockedReason` (§9.2 value), `lastCycleAt`, candidate `|z|` when `claim-detected` |
| `GET /api/rwas` | Selectable canonical RWAs (from `/rwas/list`, cached 24 h) |
| `GET /api/rwas/{id}/cohort` | Frozen cohort: issuers, networks, floors, exclusions with reasons, `cohortHash` |
| `GET /api/rwas/{id}/evaluation` | Current evaluation: status enum value, path points, baseline, score, persistence, gate detail |
| `GET /api/claims/{claimId}` | Claim card payload (immutable fields + evidence link) |
| `GET /api/publications/{claimId}` | Publication versions, review state, canonical URLs |
| `GET /api/editions/{week}` | Weekly edition (Markdown + rendered HTML) |
| `GET /evidence/{claimId}.json` | Pinned evidence bundle (§12) |
| `GET /api/key-usage` | Call budget by endpoint, remaining, 14-day projection |

Public endpoints are rate-limited; evidence downloads are bounded; there is no open write API.

### 11.2 Editor API (session + CSRF)

`POST /api/editor/login` · `POST /api/editor/watchlist/ratify` (ratifies the K = 3 set per §3.5; supersedes single-cohort ratification) · `POST /api/editor/cohort/ratify` (per-member cohort freeze) · `POST /api/editor/issuer/terms-review` · `POST /api/editor/claims/{id}/approve|reject` (reason code required on reject) · `PATCH /api/editor/editions/{week}/prose` (prose fields only — computed fields rejected server-side **and** disabled in UI) · `POST /api/editor/publications/{id}/pin` · `GET /api/editor/originality/{claimId}` (rubric 5×0–2, publish requires ≥ 8/10 with no zero). Every mutation writes an `AuditEvent` with actor, timestamp, entity, before/after hashes.

## 12. Evidence bundle — public recomputation contract

**`evidence-schema@1`** — versioned JSON, hash-chained (each bundle records its own canonical hash and the previous publication's bundle hash), containing **every load-bearing input required to recompute the claim** and nothing else (not a bulk API mirror):

```
evidence-schema@1
├─ schemaVersion: "1"                · bundleHash (canonical SHA-256) · previousBundleHash?
├─ claim: claimId, formulaVersion, cohortHash, baseHour, asOf, completedAt, sign
├─ cohort: canonicalId, issuerTokenIds[{coinId, issuerId, solanaAddress?}],
│          exclusions[{issuerId, reason}], targetIssuerId
├─ buckets: bucketMs[], per-issuer priceUsd[] (complete buckets only, full precision)
├─ computed: currentDivergence, medianDivergence, mad, robustScore, excessDivergence,
│            persistence[{snapshotAt, divergence, sign}]
├─ sourceCalls: [SourceCall…] (sanitized, hash-bearing)
├─ quoteCheck: QuoteCheck (tolerance, difference, route summary, quoteFetchedAt)
├─ mintCheck:  MintCheck (decimals, supply, rpcSlot, rpcUrlLabel)
├─ corporateAction: per-issuer CorporateActionCheck summaries
└─ revision: revisionPossible buckets, prior version links?
```

Consumers: the FE embed and evidence inspector, the weekly edition, and external recomputation (`docs/` ships the reference recomputation procedure). The bundle contains sanitized, derived, load-bearing data only — never raw bulk responses, never credentials. Independent recomputation re-derives §8 outputs from `buckets` and must match headline values exactly; any difference is shown, never hidden.

## 13. Test strategy

### 13.1 Known-answer tests (synthetic fixtures, visibly labeled)

Median of `[0.01, 0.03, 0.02]` = `0.02` · leave-one-out median excludes the target (target cannot change its own peer median) · constant divergence ⇒ robust score 0 via the ε floor, no NaN/Infinity · duplicate issuer token IDs rejected pre-cohort · no Solana deployment ⇒ `SOLANA_TARGET_REQUIRED` · different raw units, same normalized path ⇒ path test unaffected · one missing bucket ⇒ bucket excluded from baseline · < 100 buckets ⇒ `INSUFFICIENT_DATA` · stale `last_updated` > 15 min ⇒ STALE + persistence pause + new `cohortHash` on re-entry · `is_stale`/`is_anomaly` tickers excluded from venue evidence · volume/spread floors block eligibility · multiplier change in window ⇒ `STRUCTURAL_BREAK` · activation ≤ 24 h suppresses; > 24 h warns · unit mapping unverified ⇒ `UNIT_UNVERIFIED` · no route ⇒ `NO_ROUTE` · quote beyond τ ⇒ `CROSS_CHECK_FAILED` · RPC decimals mismatch ⇒ mint check fails · `400/401/403/1020` ⇒ config error, no retry storm · `429` ⇒ backoff + `RATE_LIMITED` · 5xx after budget ⇒ `UPSTREAM_UNAVAILABLE` · missing field ⇒ `SCHEMA_DRIFT` · within-window cache ⇒ `CACHED` usable if all gates pass · beyond-window ⇒ `STALE_CACHE` barred from new claims · revised input ⇒ new version, original unchanged · sign change ⇒ persistence reset · cohort/baseHour/formulaVersion change ⇒ persistence reset · editor edits computed field ⇒ rejected + audited · zero-claim week ⇒ honest no-claim edition · selection rule: two `VERIFIED` candidates ⇒ larger `|z|` published, other recorded in `selectedFrom[]` · rounded-`|z|` tie ⇒ higher cohort qualified 24h volume wins; full tie ⇒ lowest `claimId` · all-K no-claim ⇒ no-claim edition listing every member's rejection reason · one member blocked ⇒ other members unaffected (failure isolation) · budget ceiling reached mid-cycle ⇒ remaining members skipped with `blocked`/budget reason, none partially evaluated · `COINGECKO_REQUIRED` ⇒ every watchlist row fails closed.

### 13.2 Property tests (fast-check)

Median order-independence · duplicate handling deterministic · timestamps never move backward within a run · no NaN/Infinity reaches serialization · every rejected candidate carries a machine-readable reason · §9.5 selection is deterministic under arbitrary candidate orderings.

### 13.3 Contract fixtures

Recorded **sanitized** fixtures per CoinGecko endpoint, Jupiter `/order`, and RPC methods drive schema tests; every fixture header carries the synthetic-data label. No production secret or fabricated result ever appears in fixtures, screenshots, or the demo.

### 13.4 Layers

Formula (§13.1) · units (raw vs scaled, multiplier changes, decimals mismatch) · time (bucket alignment, base-hour selection, stale thresholds, revision windows) · provider contracts (fixtures) · Solana contracts (no transaction created; slots recorded) · failure paths (§9.2, each with a visible state) · publication (immutability, versioning, supersession, revision diff) · security (§14) · a11y/FE (see `SPEC-FE.md` §8) · performance (backoff, single-flight, p95) · embed (responsive, stale banner, attribution, no scripts) · submission (stranger reproduces ≤ 15 min).

## 14. Security

- **No transaction authority:** read-only Solana integration; no private keys, signing, broadcasting, wallet prompts.
- **Single-key policy (ADR-008):** exactly one complimentary Analyst key for this submitted project; dev/demo separation via env config on that key; separate needs ⇒ free Demo plan. Quoted access terms: *"No abuse, such as requesting several keys or working around rate limits."* Portfolio caveat: whether four separate projects (four tracks) warrant four keys is an unconfirmed open decision — confirm via CoinGecko support / builders Telegram before filing more than one access form.
- **Secrets:** server-only env vars; redaction of query credentials/auth headers in logs; secret scanning in CI and pre-publication; immediate rotation + incident record on exposure.
- **SSRF:** no arbitrary user URLs; allowlisted CoinGecko/Jupiter/RPC hosts only; RWA IDs and mint addresses validated against the canonical cohort; strict input validation on all IDs, networks, addresses, pagination.
- **Schema validation** before use; required-field loss stops evaluation (`SCHEMA_DRIFT`).
- **Browser:** CSP with scoped `frame-ancestors` (explicit exception for the embed route), no inline third-party scripts, sanitized HTML/Markdown.
- **Editor:** authenticated session, CSRF, role checks, audit log on every publish/reject/edit.
- **Public abuse controls:** read-endpoint rate limits, bounded evidence downloads, no open write API.
- **Embed privacy:** no cookies, trackers, external analytics, or personalized content.
- **Retention:** publication evidence projections + audit records retained for the life of the project; non-publication raw research responses expire after 90 days (hashes/derived summaries may replace them). Raw responses are never required for public redistribution.
- **Error privacy:** upstream error bodies never shown verbatim; sanitized request IDs and safe categories only.

## 15. Prose module contract

Input: Claim JSON (+ Edition metadata) → Output: Markdown. Template-only for the hackathon: deterministic templates emit every number by string-substitution from computed JSON; a CI diff test asserts each rendered number/timestamp/issuer name string-matches the claim JSON. Production evolution (ADR-003): a constrained LLM may rephrase only the narrative paragraph around pre-computed facts, gated by the same number-preservation diff test; the claim sentence is never LLM-generated at any phase.
