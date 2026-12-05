import { optionalEnv } from "@/lib/env";

// Ratified watchlist membership (SPEC-BE §3.5): exactly three CoinGecko RWA
// IDs in slots 1–3 (WATCHLIST_1_ID..WATCHLIST_3_ID). Fewer than three set
// fails closed: `degraded: true` and only the ratified slots are monitored —
// an empty list monitors nothing, rather than guessing members.

export type WatchlistMember = { slot: 1 | 2 | 3; rwaId: string };

export type WatchlistConfig = {
  members: WatchlistMember[];
  degraded: boolean;
};

const SLOTS = [1, 2, 3] as const;

export function watchlistConfig(): WatchlistConfig {
  const members: WatchlistMember[] = [];
  for (const slot of SLOTS) {
    const rwaId = optionalEnv(`WATCHLIST_${slot}_ID`);
    if (rwaId !== undefined) members.push({ slot, rwaId });
  }
  return { members, degraded: members.length < SLOTS.length };
}
