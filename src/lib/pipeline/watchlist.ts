import { watchlistConfig, type WatchlistMember } from "@/config/watchlist";
import { UsageRecorder } from "@/lib/budget/usage";
import { KEY_CACHE_KEY } from "@/lib/cg/client";
import {
  selectCanonicalEdition,
  z1dpOf,
  type SelectedFromEntry,
  type SelectionMeta,
} from "@/lib/pipeline/edition-select";
import type { ClaimCandidate, EvalDeps } from "@/lib/pipeline/evaluate";
import { evaluateMember } from "@/lib/pipeline/evaluate";
import type { Repos } from "@/lib/repositories/types";
import type { WatchlistRow } from "@/lib/status";
import { watchlistRowStatus, type Status } from "@/lib/status";

// Watchlist cycle (SPEC-BE §3.5, §9.5; plan Task 14): iterate the ratified
// watchlist in slot order, one `evaluateMember` per member, and reduce the
// outcomes to watchlist rows, candidates, and the cycle's one canonical
// edition draft. Fail-closed paths: a member that would push the cycle
// past the per-cycle ceiling is skipped whole (CYCLE_BUDGET_REACHED, row
// blocked, `lastCycleAt` unchanged); the §9.2 stop-all set aborts the
// remaining cycle and blocks every row — SCHEMA_DRIFT, COINGECKO_REQUIRED,
// and upstream-exhaustion RATE_LIMITED/UPSTREAM_UNAVAILABLE (a member's
// OWN budget crossing — `skippedWhole` — stays a per-member skip, the
// reserve check governs the cycle); an open §4.4 circuit breaker blocks
// every evaluation. An all-no-claim cycle still yields the honest
// no-claim edition draft carrying every member's rejection reason.

/** The §9.5 edition a cycle proposes — stored by Task 15's weekly job. */
export type EditionDraft = {
  cycleId: string;
  weekStart: string;
  kind: "claim" | "no-claim";
  claim?: ClaimCandidate;
  rejections: { rwaId: string; reason: Status | "CYCLE_BUDGET_REACHED" }[];
  /** The §9.5 selection rows, winner first (the edition's `selectedFrom[]`). */
  selectedFrom?: SelectedFromEntry[];
};

/** Everything one cycle produced, in slot order. */
export type CycleResult = {
  cycleId: string;
  rows: WatchlistRow[];
  candidates: ClaimCandidate[];
  skipped: { rwaId: string; reason: string }[];
  editionDraft: EditionDraft | null;
};

/** The schema/config half of the §9.2 stop-all set; the upstream-
 * exhaustion half (RATE_LIMITED/UPSTREAM_UNAVAILABLE, own-budget
 * `skippedWhole` excluded) is checked at the dispatch site. */
function isWatchlistStop(status: Status): boolean {
  return status === "SCHEMA_DRIFT" || status === "COINGECKO_REQUIRED";
}

const PIPELINE_ACTOR = "claimflow-pipeline";

/**
 * Reconcile the stored rows against the ratified config (§3.5: the
 * watchlist table mirrors the config exactly — no configured row is ever
 * missing or blank, and no unconfigured row outlives its slot). Every
 * configured member gets its row: a missing one is materialized fresh
 * (`monitoring`, the scheduler's in-flight state), and a member whose slot
 * moved in config is re-slotted with its exact state preserved — status
 * transitions belong to the cycle, never to a re-slot. Rows whose rwaId is
 * absent from config are pruned outright, so a stale or duplicated entry
 * can never contradict the front door's "one row per member" copy.
 * Idempotent: a re-run over the same config changes nothing.
 */
export async function reconcileWatchlist(
  repos: Pick<Repos, "watchlist">,
  members: WatchlistMember[],
): Promise<void> {
  const storedRows = await repos.watchlist.all();
  const byId = new Map(storedRows.map((row) => [row.rwaId, row]));
  const configuredIds = new Set(members.map((member) => member.rwaId));
  for (const member of members) {
    const existing = byId.get(member.rwaId);
    if (existing === undefined) {
      await repos.watchlist.upsert({ rwaId: member.rwaId, slot: member.slot, status: "monitoring" });
    } else if (existing.slot !== member.slot) {
      await repos.watchlist.upsert({ ...existing, slot: member.slot });
    }
  }
  for (const row of storedRows) {
    if (!configuredIds.has(row.rwaId)) await repos.watchlist.remove(row.rwaId);
  }
}

/**
 * Monday 00:00 UTC of the date's ISO week, as the edition week key
 * (`YYYY-MM-DD`): one draft per ISO week (§9.5).
 */
export function weekStartOf(date: Date): string {
  const dayUtc = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const daysSinceMonday = (new Date(dayUtc).getUTCDay() + 6) % 7;
  return new Date(dayUtc - daysSinceMonday * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Run one watchlist cycle. The cycle owns the budget recorder: it is bound
 * to the client (`setUsage`) so every member call bills against it, and it
 * closes with the §4.3 after-run `/key` poll — the 15-min cache entry is
 * dropped first so the read is fresh, and the poll is catch-and-log: a
 * shared in-cycle call must never abort an otherwise-complete cycle (a
 * scope:cycle crossing included).
 */
export async function runCycle(opts: { cycleId: string; deps: EvalDeps }): Promise<CycleResult> {
  const { cycleId, deps } = opts;
  const repos = deps.repos;
  const at = deps.now().toISOString();
  const recorder = deps.usage ?? new UsageRecorder(repos.usage);
  deps.client.setUsage(recorder);
  recorder.startCycle(cycleId);

  const breakerOpen = recorder.breakerOpen();
  const members = watchlistConfig().members;

  await reconcileWatchlist(repos, members);

  const skipped: CycleResult["skipped"] = [];
  const rejections: EditionDraft["rejections"] = [];
  const candidates: ClaimCandidate[] = [];
  const volumes = new Map<string, number>();
  let stopAll: Status | null = null;
  let evaluatedAny = false;

  for (const member of members) {
    const rwaId = member.rwaId;
    if (stopAll !== null) {
      // Watchlist-wide stop: the remaining members are never evaluated.
      skipped.push({ rwaId, reason: stopAll });
      continue;
    }

    // Budget reserve first (§4.4): a member that would push the cycle past
    // the per-cycle ceiling is skipped whole — row blocked with the cycle
    // reason, `lastCycleAt` unchanged, cycle-log + audit entry recorded.
    // An open breaker pauses every evaluation the same way (RATE_LIMITED).
    const reserve = recorder.cycleCount() + recorder.perMember > recorder.perCycle;
    if (breakerOpen || reserve) {
      const reason: Status | "CYCLE_BUDGET_REACHED" = breakerOpen ? "RATE_LIMITED" : "CYCLE_BUDGET_REACHED";
      await repos.watchlist.setStatus(rwaId, "blocked", reason);
      await repos.audits.append({
        actor: PIPELINE_ACTOR,
        action: "cycle.member_skipped",
        entityType: "watchlist_row",
        entityId: rwaId,
        at,
        beforeHash: null,
        afterHash: null,
      });
      skipped.push({ rwaId, reason });
      rejections.push({ rwaId, reason });
      continue;
    }

    await repos.watchlist.setStatus(rwaId, "monitoring");
    recorder.startMember(rwaId);
    const outcome = await evaluateMember(member.rwaId, member.slot, deps);
    evaluatedAny = true;

    if (outcome.status === "VERIFIED" && outcome.claim !== undefined) {
      const claim = outcome.claim;
      candidates.push(claim);
      volumes.set(claim.claimId, outcome.cohortQualifiedVolumeUsd ?? 0);
      await repos.watchlist.setStatus(
        rwaId,
        "claim-detected",
        undefined,
        at,
        Math.abs(claim.robustScore),
      );
      continue;
    }

    const rowStatus = watchlistRowStatus(outcome.status);
    await repos.watchlist.setStatus(
      rwaId,
      rowStatus,
      rowStatus === "blocked" ? outcome.status : undefined,
      at,
    );
    rejections.push({ rwaId, reason: outcome.status });
    if (outcome.skippedWhole === true) skipped.push({ rwaId, reason: outcome.status });

    if (
      isWatchlistStop(outcome.status) ||
      ((outcome.status === "RATE_LIMITED" || outcome.status === "UPSTREAM_UNAVAILABLE") &&
        outcome.skippedWhole !== true)
    ) {
      stopAll = outcome.status;
      await repos.audits.append({
        actor: PIPELINE_ACTOR,
        action: "cycle.stopped",
        entityType: "watchlist",
        entityId: cycleId,
        at,
        beforeHash: null,
        afterHash: null,
      });
    }
  }

  if (stopAll !== null) {
    // The abort marks every row blocked watchlist-wide; rows keep the
    // `lastCycleAt` of the evaluation that did run (no `at` passed).
    for (const member of members) {
      await repos.watchlist.setStatus(member.rwaId, "blocked", stopAll);
    }
  }

  // §4.3/§4.4: `/key` is polled after each run — drop the 15-min cache
  // entry first so the read is fresh. The prior snapshot is restored when
  // the poll fails, so it stays the breaker's and key-usage dashboard's
  // stored `/key` value until the next successful poll (and a later poll
  // keeps the client's beyond-TTL stale-serve fallback). Catch-and-log:
  // the shared in-cycle call bills after the members, so a scope:cycle
  // crossing here must never abort an otherwise-complete cycle.
  recorder.endMember();
  const priorKey = await repos.cache.get(KEY_CACHE_KEY);
  await repos.cache.delete(KEY_CACHE_KEY);
  try {
    await deps.client.key();
  } catch {
    if (priorKey !== null) await repos.cache.put(priorKey);
    await repos.audits.append({
      actor: PIPELINE_ACTOR,
      action: "cycle.key_poll_failed",
      entityType: "watchlist",
      entityId: cycleId,
      at,
      beforeHash: null,
      afterHash: null,
    });
  }

  let editionDraft: EditionDraft | null = null;
  if (stopAll === null && evaluatedAny) {
    // §9.5: an all-no-claim cycle still yields the honest no-claim edition.
    // A cycle that evaluated nothing (open breaker, every member
    // reserve-skipped) or was hard-stopped publishes no edition at all —
    // the no-claim copy would claim an evaluation that never happened.
    const weekStart = weekStartOf(deps.now());
    if (candidates.length > 0) {
      const meta = new Map<string, SelectionMeta>();
      for (const claim of candidates) {
        meta.set(claim.claimId, {
          z1dp: z1dpOf(claim.robustScore),
          cohortQualifiedVolumeUsd: volumes.get(claim.claimId) ?? 0,
        });
      }
      const { selected, selectedFrom } = selectCanonicalEdition(candidates, meta);
      editionDraft = {
        cycleId,
        weekStart,
        kind: "claim",
        claim: selected,
        rejections,
        selectedFrom,
      };
    } else {
      editionDraft = { cycleId, weekStart, kind: "no-claim", rejections };
    }
  }

  const rwaIds = new Set(members.map((member) => member.rwaId));
  const rows = (await repos.watchlist.all()).filter((row) => rwaIds.has(row.rwaId));
  return { cycleId, rows, candidates, skipped, editionDraft };
}
