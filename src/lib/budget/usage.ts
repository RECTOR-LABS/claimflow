import { projectBudget, type BudgetProjection } from "@/lib/budget/projection";
import type { UsageCountArgs, UsageRepo } from "@/lib/repositories/types";

// Usage service (SPEC-BE §2 service 6, §4.4): per-member and per-cycle
// budget circuit breakers over the usage_events ledger. The recorder is
// the synchronous `{ count }` port the CoinGecko client injects (plan
// Task 8); a ceiling crossing throws BudgetExceededError and must
// propagate — the caller skips the member whole (never partially
// evaluated) and the cycle moves on.

/** Ratified watchlist size (gate G3): the projection's member count. */
export const WATCHLIST_MEMBERS = 3;
/** Hourly snapshot cadence (§4.4): cycles per projected day. */
export const CYCLES_PER_DAY = 24;
/** Projection horizon (gate G8). */
export const PROJECTION_DAYS = 14;
/** Planning contingency applied to the raw 14-day projection (§4.4). */
export const PLANNING_CONTINGENCY = 0.5;
/** Gate G8 ceiling: the contingency-bearing projection must stay under it. */
export const PROJECTION_CEILING = 60_000;
/** Per-member external-call ceiling (23 CoinGecko + 2 Jupiter, §4.4). */
export const PER_MEMBER_CEILING = 25;
/** Per-cycle ceiling across the K = 3 watchlist (§4.4). */
export const PER_CYCLE_CEILING = 75;

/** Thrown by `count` when a call would cross the per-member or per-cycle ceiling. */
export class BudgetExceededError extends Error {
  readonly scope: "member" | "cycle";
  readonly rwaId?: string;

  constructor(scope: "member" | "cycle", message: string, rwaId?: string) {
    super(message);
    this.name = "BudgetExceededError";
    this.scope = scope;
    this.rwaId = rwaId;
  }
}

export type UsageRecorderOptions = {
  /** External-call ceiling per member per evaluation (default 25). */
  perMember?: number;
  /** External-call ceiling per cycle across the watchlist (default 75). */
  perCycle?: number;
  /**
   * Latest `current_remaining_monthly_calls` observed from `/key`
   * (§4.4: polled 15-min and after each run). Unknown until the first
   * poll, so the key-remaining breaker branch cannot fire before then.
   */
  keyRemaining?: number | null;
};

export class UsageRecorder {
  private readonly repo: UsageRepo;
  /** External-call ceilings (§4.4) — the cycle's reserve check reads them. */
  readonly perMember: number;
  readonly perCycle: number;
  private readonly keyRemaining: number | null;
  private cycleId: string | null = null;
  private activeMember: string | null = null;
  private readonly memberCounts = new Map<string, number>();
  private cycleTotal = 0;
  /** Latest ledger-write rejection; the sync port has no other channel. */
  private lastWriteError: unknown = null;

  constructor(repo: UsageRepo, opts: UsageRecorderOptions = {}) {
    this.repo = repo;
    this.perMember = opts.perMember ?? PER_MEMBER_CEILING;
    this.perCycle = opts.perCycle ?? PER_CYCLE_CEILING;
    this.keyRemaining = opts.keyRemaining ?? null;
  }

  /** Opens a fresh cycle: counters reset, the ledger rows keep their cycleId. */
  startCycle(cycleId: string): void {
    this.cycleId = cycleId;
    this.activeMember = null;
    this.memberCounts.clear();
    this.cycleTotal = 0;
    this.lastWriteError = null;
  }

  /**
   * Attributes subsequent `count` calls to a member. An existing count is
   * never reset on re-entry — restarting a member cannot launder its
   * usage past the ceiling.
   */
  startMember(rwaId: string): void {
    if (this.cycleId === null) {
      throw new Error("startCycle(cycleId) must run before startMember(rwaId)");
    }
    this.activeMember = rwaId;
    if (!this.memberCounts.has(rwaId)) this.memberCounts.set(rwaId, 0);
  }

  /**
   * Closes the active member: subsequent `count` calls bill to the cycle
   * alone (the shared after-run `/key` read), never to the last member.
   */
  endMember(): void {
    this.activeMember = null;
  }

  /**
   * Counts one upstream attempt — success or failure alike (§4.4: errors
   * count toward the budget). Synchronous by contract (the client never
   * awaits the port), so the ceiling throw aborts the evaluation in the
   * caller's stack; the crossing call itself is neither counted nor
   * persisted — the caller records a whole-member skip instead.
   */
  count(provider: string, endpoint: string, ok: boolean): void {
    if (this.cycleId === null) {
      // Outside a cycle there is nothing to bill (e.g. the standalone
      // 15-min `/key` poll); ceilings protect evaluations, not ad-hoc calls.
      return;
    }
    const active = this.activeMember;
    if (
      active !== null &&
      (this.memberCounts.get(active) ?? 0) + 1 > this.perMember
    ) {
      throw new BudgetExceededError(
        "member",
        `per-member ceiling ${this.perMember} would be crossed (${active})`,
        active,
      );
    }
    if (this.cycleTotal + 1 > this.perCycle) {
      throw new BudgetExceededError(
        "cycle",
        `per-cycle ceiling ${this.perCycle} would be crossed`,
      );
    }
    if (active !== null) {
      this.memberCounts.set(active, (this.memberCounts.get(active) ?? 0) + 1);
    }
    this.cycleTotal += 1;
    const args: UsageCountArgs =
      active !== null
        ? { cycleId: this.cycleId, rwaId: active, provider, endpoint, ok }
        : { cycleId: this.cycleId, provider, endpoint, ok };
    // The ledger write rides along asynchronously; ceilings are enforced
    // from the in-memory counters, so a failed write cannot overspend
    // within this process. The sync port has no error channel, so the
    // rejection is retained here rather than crashing the caller's cycle.
    this.repo.count(args).catch((error: unknown) => {
      this.lastWriteError = error;
    });
  }

  /** Calls counted for one member in the current cycle. */
  memberCount(rwaId: string): number {
    return this.memberCounts.get(rwaId) ?? 0;
  }

  /** Calls counted across all members in the current cycle. */
  cycleCount(): number {
    return this.cycleTotal;
  }

  /** The gate G8 planning projection over the K = 3 watchlist. */
  projection(): BudgetProjection {
    return projectBudget(
      WATCHLIST_MEMBERS,
      this.perMember,
      CYCLES_PER_DAY,
      PROJECTION_DAYS,
      PLANNING_CONTINGENCY,
    );
  }

  /**
   * The circuit breaker (§4.4): open when the contingency-bearing 14-day
   * projection reaches the gate G8 ceiling, or when the `/key` credit
   * balance no longer covers the projected need. The projection uses the
   * contingency-bearing figure — the planning posture the run committed
   * to — so the breaker trips before the raw projection could be
   * overspent; with `/key` unknown only the projection branch applies.
   */
  breakerOpen(): boolean {
    const need = this.projection().withContingency;
    if (need >= PROJECTION_CEILING) return true;
    return this.keyRemaining !== null && this.keyRemaining < need;
  }
}
