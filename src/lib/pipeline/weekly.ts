import { createHash } from "node:crypto";
import { stableStringify } from "@/lib/cohort/freeze";
import type { EditionDraft } from "@/lib/pipeline/watchlist";
import type { CacheEntry, Edition, Repos } from "@/lib/repositories/types";
import { nowIso } from "@/lib/repositories/types";

// Weekly edition draft (SPEC-BE §10, plan Task 15): one draft per ISO week
// keyed by `weekStart` (Monday 00:00 UTC, `YYYY-MM-DD`). `buildWeeklyDraft`
// is the shared entry the `/api/cron/weekly` route and
// `scripts/run-weekly.ts` (manual catch-up) both call: it stores the
// structured claim/cycle JSON of the latest cycle's canonical edition as
// the week's draft row — the claim candidate itself, never rendered prose
// (the edition page renders Markdown at read time via the prose module).
// Prose editing, review, and publication timestamps stay null until the
// editor flow (Task 33) writes them.

/** Cache-repo handoff key the snapshot job writes each cycle's draft to. */
export const LATEST_EDITION_CACHE_KEY = "cron:latest-edition-draft";

export type WeeklyDeps = {
  repos: Repos;
  latestEditionDraft: () => Promise<EditionDraft | null>;
};

/** Guard shape for the handoff payload — a corrupt entry reads as absent. */
function isEditionDraft(value: unknown): value is EditionDraft {
  if (value === null || typeof value !== "object") return false;
  const draft = value as Record<string, unknown>;
  return (
    typeof draft.cycleId === "string" &&
    typeof draft.weekStart === "string" &&
    (draft.kind === "claim" || draft.kind === "no-claim") &&
    Array.isArray(draft.rejections)
  );
}

/** Called by the snapshot job after each cycle so the week's draft is ready. */
export async function recordLatestEditionDraft(
  draft: EditionDraft,
  repos: Repos,
): Promise<void> {
  const at = nowIso();
  const entry: CacheEntry = {
    key: LATEST_EDITION_CACHE_KEY,
    payload: draft,
    fetchedAt: at,
    asOf: at,
    cacheStatus: "LIVE",
    responseHash: createHash("sha256")
      .update(stableStringify(draft))
      .digest("hex"),
  };
  await repos.cache.put(entry);
}

/**
 * The production `latestEditionDraft` source: the snapshot job's handoff
 * under {@link LATEST_EDITION_CACHE_KEY}. Never invents a draft — a missing
 * or malformed entry reads as null and the week simply stays undrafted.
 */
export async function readLatestEditionDraft(
  repos: Repos,
): Promise<EditionDraft | null> {
  const entry = await repos.cache.get(LATEST_EDITION_CACHE_KEY);
  return entry !== null && isEditionDraft(entry.payload) ? entry.payload : null;
}

/** Monday+6 of the ISO week — the `weekEnd` date string (`YYYY-MM-DD`). */
export function weekEndDate(weekStart: string): string {
  const start = Date.parse(`${weekStart}T00:00:00.000Z`);
  if (Number.isNaN(start)) {
    throw new RangeError(`weekStart must be a YYYY-MM-DD date, got ${weekStart}`);
  }
  return new Date(start + 6 * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Store the ISO week's edition draft — exactly once per week. An existing
 * row wins untouched: the draft the week was seeded with is the edition the
 * editor reviews, and a later cycle never rewrites it. No cycle has
 * produced an edition yet → nothing is stored and `null` is returned (an
 * undrafted week is honest; a fabricated no-claim week is not).
 */
export async function buildWeeklyDraft(
  weekStart: string,
  deps: WeeklyDeps,
): Promise<Edition | null> {
  const existing = await deps.repos.editions.byWeek(weekStart);
  if (existing !== null) return existing;

  const draft = await deps.latestEditionDraft();
  if (draft === null) return null;

  await deps.repos.editions.upsert({
    weekStart,
    weekEnd: weekEndDate(weekStart),
    claim: draft.claim ?? null,
    rejection: {
      cycleId: draft.cycleId,
      kind: draft.kind,
      rejections: draft.rejections,
    },
    selectedFrom: draft.selectedFrom ?? [],
    reviewedBy: null,
    reviewedAt: null,
    publishedAt: null,
    // Prose is rendered from the structured JSON at read time (Task 33);
    // the stored body stays empty until the editor saves prose.
    bodyMarkdown: "",
    canonicalUrl: null,
  });
  return deps.repos.editions.byWeek(weekStart);
}
