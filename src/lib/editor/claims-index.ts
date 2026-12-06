import { apiDeps } from "@/lib/api/runtime";
import type { Status } from "@/lib/status";

// The claims-review index's data seam (T34 review Minor 1 carry, plan
// Task 35): the claims-table read the console index renders. Without the
// index the publication workflow is reachable only by typed URL, so the
// ⌘K palette's claims-review chip resolves here. Rows come from the
// persistence boundary's validated records — the same rows the public
// claim route serves — over the recent-claims window the revision scan
// already uses; page tests substitute fixtures at this seam the way they
// do for the dossier of record.

/** The read window: claims completed within the last 30 days. */
const CLAIMS_INDEX_WINDOW_MS = 30 * 24 * 3_600_000;

export type ClaimsIndexRow = {
  claimId: string;
  status: Status;
  completedAt: string;
};

/**
 * Claims completed in the window, oldest first — the §9.2 status each
 * carries decides whether it is a publication candidate awaiting the
 * editor's decision (`VERIFIED`) or recorded state.
 */
export async function claimsIndexRows(): Promise<ClaimsIndexRow[]> {
  const cutoff = new Date(Date.now() - CLAIMS_INDEX_WINDOW_MS).toISOString();
  const claims = await apiDeps().repos.claims.recent(cutoff);
  return claims.map((claim) => ({
    claimId: claim.claimId,
    status: claim.status,
    completedAt: claim.completedAt,
  }));
}
