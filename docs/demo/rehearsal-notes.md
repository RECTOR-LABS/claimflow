# Failure-path rehearsal notes (Task 44)

Rehearsed against the **local dev build only** (`pnpm dev`, `http://localhost:3000`,
dev `DATABASE_URL`). No request was made to production
(`claimflow.rectorspace.com` — SSO-guarded and frozen).

## Method — fixture toggle via the seeded claims

The watchlist front door renders exactly what the cycle wrote to
`watchlist_entries` (status + `blocked_reason`, `SPEC-BE` §3.5). The rehearsal
forced the two §9.2 states at that same boundary — the dev DB rows the seeded
claims/cycle produced — instead of waiting on a real upstream failure:

```sql
UPDATE watchlist_entries SET status='blocked', blocked_reason='STALE_CACHE' WHERE rwa_id='gold';
UPDATE watchlist_entries SET status='blocked', blocked_reason='NO_ROUTE'    WHERE rwa_id='microsoft';
```

`nvidia` was left on its real `SOLANA_TARGET_REQUIRED` row so the shot also
demonstrates **failure isolation** (§5): each member renders its own gallery
state inline; the other rows are unaffected. After capture, the rows were
restored to their pre-rehearsal values (`blocked` / `SOLANA_TARGET_REQUIRED`
for all three) and the dev server was stopped. No code was changed; the
forced states lived only in the dev database between the two statements.

## Evidence — STALE_CACHE + NO_ROUTE gallery states

![Watchlist front door with forced STALE_CACHE (gold, slot 1) and NO_ROUTE (microsoft, slot 2) gallery states, nvidia on its real SOLANA_TARGET_REQUIRED row](rehearsal-stale-cache-no-route.png)

Rendered copy from the capture — the 2026-12-08 **Task-44 enum-first render** (verbatim from the page; this is the pre-amendment register):

> **gold** — Slot 1 · `blocked` · STALE_CACHE
> Only a stale cached response is available — it can be inspected but cannot create a new live claim.
> Consequence: Publication is blocked for this member and this cohort version.
> Next action: Inspect the stale bundle, or wait for the next live fetch.
>
> **microsoft** — Slot 2 · `blocked` · NO_ROUTE
> No route exists for the check size — no publication, and no fallback to an older quote.
> Consequence: Publication is blocked for this member and this cohort version.
> Next action: Re-evaluate with a fresh quote; no fallback to an older quote is ever used.
>
> **nvidia** — Slot 3 · `blocked` · SOLANA_TARGET_REQUIRED
> This target is not a Solana deployment — select a Solana-deployed target or stop.
> Consequence: Publication is blocked for this member and this cohort version.
> Next action: Select a Solana-deployed target in the workspace.

**Target register after the reader-first amendment** (`SPEC-UIUX.md` §1.5) — to be re-captured on the same fixture toggle; the plain sentence leads, the enum code renders only inside each row's "Technical detail" disclosure, and the row gains its real "Checked … ago" freshness:

> **Gold** — Member 1 of 3 · **Blocked**
> Only a stale cached response is available — it can be inspected but cannot create a new live claim.
> Checked {age} ago · Technical detail ▸ `blocked` · STALE_CACHE
>
> **Microsoft** — Member 2 of 3 · **Blocked**
> No route exists for the check size — no publication, and no fallback to an older quote.
> Checked {age} ago · Technical detail ▸ `blocked` · NO_ROUTE
>
> **Nvidia** — Member 3 of 3 · **Blocked**
> This target is not a Solana deployment — select a Solana-deployed target or stop.
> Checked {age} ago · Technical detail ▸ `blocked` · SOLANA_TARGET_REQUIRED

The plain sentences above are the §5 gallery copy (`src/lib/status.ts`
`statusMessage`); once the disclosure layer lands, each row renders
sentence → consequence → next action at layer 1 with the enum code + exact
datum in its "Technical detail" disclosure — threshold-honest, no apologies,
no prohibited terms.

## Transition check (§7 rule)

The shot list (`shot-list.md`, beat 7) carries the transition note verbatim:
the demo never cuts from a failed quote to polished success without
explanation. The 2:20 cut is narrated before the card appears — the failed
members' publication stays blocked (the screenshot above shows all three rows
still blocked at the moment the seed edition exists), and `seed-demo-001` was
published from a passing cohort, so the failure is isolated and never silently
becomes a success. Recording checklist for RECTOR: say the explanation **before**
opening `/claims/seed-demo-001`.

## Synthetic labeling

The gallery rows forced here exercise the real render path with real cycle
rows; the seed claim surfaces (card, embed, evidence `_meta`) carry the
visible synthetic labeling per §8 and the README, and those are the frames
the video uses. The rehearsal screenshot itself shows only the watchlist —
no claim data — so no synthetic watermark applies to it.

## Verdict

Both forced states render their designed gallery copy with failure isolation;
the transition rule is carried in the shot list. Ready for RECTOR's recording.
