# ClaimFlow demo shot list (timed, ≤ 180 s)

Recorded by RECTOR from the local dev build (`pnpm dev`, seeded with
`seed-demo-001`); storyboard per `docs/SPEC-UIUX.md` §7. Every beat is one
screen deep — no navigation hunting on camera. One UI element per beat is the
shot's anchor; everything else in the frame supports it.

**Transition rule (§7):** the demo never cuts from a failed quote to polished
success without explanation. The cut at 2:20 is narrated on camera before the
card appears: the failed member's publication stays blocked (failure
isolation), and the seed edition was published from a passing cohort — the
failure did not silently become a success.

| # | Beat | Time | Screen | URL | The ONE UI element | On-camera action |
|---|------|------|--------|-----|--------------------|------------------|
| 1 | Differentiation + breadth | 0:00–0:20 | Watchlist front door | `/` | The differentiation sentence above the fold — *"Weekly, evidence-grade divergence research for real-world-asset corridors: one formula, frozen cohorts, every failure named."* | Say the differentiation line first; let the K = 3 "State of the evidence" rows fill one viewport (68-submission field ⇒ stated in the first screen). |
| 2 | Select canonical RWA | 0:20–0:45 | Per-RWA workspace | `/rwa/{rwaId}` | The RWA selector (`GET /api/rwas` rendered as workspace links) | Click one member row's link from `/`, land in the workspace; canonical ID, cohort, Solana markers, exclusions in one viewport. **Precondition:** canonical RWAs ratified (dev `canonical_rwas` is currently empty, so the selector renders empty — ratify or seed before recording). |
| 3 | Eligibility gates | 0:45–1:10 | Cohort review section of the workspace | `/rwa/{rwaId}` (Cohort review section) | The `CohortTable` — issuers, networks, Solana deployment marker, unit + corporate-action statuses, floors inline | Read the gates without scrolling: ≥ 4 issuers, one token per issuer, Solana-deployed target. `/editor/cohort` is the editor-only ratification console (login required) — it is **not** this beat's screen. **Precondition:** a frozen cohort must exist for the selected member (dev currently has none ratified — see below). |
| 4 | Compute + persistence | 1:10–1:35 | Workspace evaluation status + evidence peer paths | `/rwa/{rwaId}` (Evaluation status section), then `/evidence/seed-demo-001` | The evaluation status score row — `|z| = … · excess …` with the persistence chain ("N of 3 snapshots") | Robust score, excess divergence, persistence chain on the workspace; peer paths, median/MAD baseline and the divergence data on the pinned evidence page. The workspace client chart (`EvaluationDetail`'s `DivergenceChart`) is not mounted on any route — the rendered divergence view is the embed's server SVG and the evidence bundle tree (deviation noted below). **Precondition:** the member needs a computed evaluation, i.e. a cohort past the Solana gate. |
| 5 | Solana verification, visually central | 1:35–2:00 | Evidence inspector (verification panels) | `/evidence/seed-demo-001` | The quote + mint verification rows — quote route, `outUsdValue`, price impact, RPC slots, decimals/supply, actual difference | Keep the verification panel centered in frame (meaningful-use scoring); CoinGecko attribution adjacent to the market data. |
| 6 | Failure path + Monday draft | 2:00–2:20 | Gallery state on `/`, then editor edition draft | `/` then `/editor/editions/2026-12-07` | (a) A blocked member's inline gallery state (`STALE_CACHE` / `NO_ROUTE`, forced — see `rehearsal-notes.md`); (b) the editor's draft checklist for the Monday 09:00 UTC edition draft | Show the blocked row, then the Monday job's draft (selected claim or no-claim outcome + editor checklist); the editor approves without touching numbers. |
| 7 | Publish card + edition | 2:20–2:40 | Claim card, then weekly edition | `/claims/seed-demo-001` then `/editions/2026-12-07` | The claim card headline sentence (first content element), then the edition's evidence-bar statement + per-member rejection tallies | Deliver the narrated transition first (rule above), then the card (headline, formula block, counterargument, attribution, evidence link), then the edition. **Dev holds only the honest no-claim edition** (`claim = NULL`, unpublished draft, rejections = 3 × `SOLANA_TARGET_REQUIRED`); a claim edition would require `run-weekly` against a cycle with a verified candidate, which the dev DB cannot produce today (all members blocked at the Solana gate). This matches the README's own weekly-edition screenshot — the honest no-claim edition is the submission story. |
| 8 | Reproduce + unchanged embed | 2:40–2:55 | Evidence inspector, then embed | `/evidence/seed-demo-001.json` then `/embed/seed-demo-001` | The bundle hash + recompute contract; the embed's server-SVG divergence chart + stale banner after refresh | Recompute from the pinned bundle; refresh the embed and show it did not silently change (script-free, dark/light). |
| 9 | Close on README | 2:55–3:00 | Public repo README | the repo root | The differentiation sentence + call-budget statement | Land on the README: public repo, call budget, differentiation — same sentence the video opened with. |

## Dev-build URL verification (this lane, 2026-12-08)

Every beat URL was opened once against the dev build and its rendered copy
read back:

| URL | Result |
|---|---|
| `/` | 200 — differentiation line, K = 3 rows, budget widget |
| `/rwa/gold` | 200 — but renders "No ratified cohort yet" + Day-1 gate checklist: dev `canonical_rwas` is empty (`GET /api/rwas` → `{"rwas":[]}`), so the selector is empty and the Cohort review / Evaluation status sections do not render |
| `/editor/cohort` | 500 without an editor session (`requireEditor`) — editor-only ratification console, not a demo screen |
| `/claims/seed-demo-001` | 200 — headline sentence, stats, formula block render |
| `/evidence/seed-demo-001` | 200 — bundle hash, cohort hash, review roster render |
| `/editions/2026-12-07` | 200 — honest no-claim edition (evidence-bar statement + rejection tallies); dev holds no claim edition |
| `/embed/seed-demo-001` | 200 — server-SVG divergence chart, card, stale banner copy |
| `/evidence/seed-demo-001.json` | committed artifact, hash-pinned |

**Preconditions to clear before recording (beats 2–4):** ratify the canonical
RWAs and freeze one cohort with a computed evaluation past the Solana gate in
the dev DB (`canonical_rwas` rows, cohort freeze, one cycle) — otherwise the
workspace selector, Cohort review, and Evaluation status sections render their
designed not-ratified / blocked states instead of the beat anchors. Beat 4's
full divergence chart exists only as the embed's server SVG and the evidence
bundle tree; the workspace client chart component (`EvaluationDetail`) is not
mounted on any route.

## Cross-check against the README (T43)

The list and `README.md` agree on:

- **Docs flow** — README §Setup documents `seed-demo.ts` → `run-cycle.ts` →
  `run-weekly.ts`; beats 2–7 walk exactly that pipeline against the seeded
  dev DB, and beat 9 closes on the README's own reproduction section.
- **`/evidence/{claimId}.json`** — beat 8 uses the hash-pinned
  `evidence-schema@1` artifact the README's reproduction section names
  (`GET /evidence/seed-demo-001.json`); the bundle is committed to the repo,
  so the on-camera recompute needs no API key.
- **Degradation states** — the README promises "every data-backed surface
  renders its designed degraded state"; beat 6 is that promise made visible
  on camera, and beat 8's embed refresh is the "did not silently change"
  half. The synthetic seed edition stays visibly labeled (`_meta` slot,
  watermark) in every beat it appears in.
