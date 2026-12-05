import type {
  MarketRow,
  RwaDetail,
  TickerPage,
} from "@/lib/cg/schemas";
import { classifyVenue, qualifiedVolume } from "@/lib/cohort/venues";

// Cohort/target selection (SPEC-BE §3.4 steps 2–6, §7.1): group tokens by
// issuer, keep one token per issuer, apply the venue floors, and rank
// candidates deterministically for RECTOR ratification. Pure selection
// logic — the caller supplies fetched data through `deps`, so the same
// functions serve the Day-1 gate and the lazy in-cycle freeze alike.

export type DossierIssuer = {
  issuerId: string;
  name: string;
  coinId: string;
  solanaAddress: string | null;
  qualifiedVolumeUsd: number;
  floorsPassed: boolean;
};

export type CandidateDossier = {
  rwaId: string;
  symbol: string;
  name: string;
  issuerCount: number;
  solanaIssuerCount: number;
  aggregateQualifiedVolumeUsd: number;
  targetIssuerId: string | null;
  eligible: boolean;
  reason?: string;
  issuers: DossierIssuer[];
};

/** Cohort size floor: a candidate needs ≥ 4 issuers to be eligible. */
export const MIN_COHORT_ISSUERS = 4;

/**
 * Dossier-level pre-freeze rejection reasons. `SOLANA_TARGET_REQUIRED` is the
 * §9.2 status value; the other two are selection-time diagnostics (no token
 * may repeat an issuer/coin pair, and a cohort below four issuers never
 * reaches evaluation).
 */
export const DUPLICATE_ISSUER_TOKEN = "DUPLICATE_ISSUER_TOKEN";
export const INSUFFICIENT_ISSUERS = "INSUFFICIENT_ISSUERS";
export const SOLANA_TARGET_REQUIRED = "SOLANA_TARGET_REQUIRED";

export type DossierDeps = {
  detail: (id: string) => Promise<RwaDetail>;
  markets: (ids: string[]) => Promise<MarketRow[]>;
  tickers: (rwaId: string) => Promise<TickerPage>;
};

function ineligible(
  base: Omit<CandidateDossier, "eligible" | "targetIssuerId" | "issuers">,
  issuers: DossierIssuer[],
  reason: string,
): CandidateDossier {
  return { ...base, issuers, targetIssuerId: null, eligible: false, reason };
}

/**
 * Build the §3.4 dossier for one candidate RWA: tokens grouped by issuer,
 * one token per issuer (highest fresh `/coins/markets` total_volume, ties by
 * coinId ascending), Solana deployment check, venue floors per issuer, and
 * deterministic target selection among Solana-deployed, floor-passing
 * issuers (highest qualified volume, ties by issuerId ascending).
 */
export async function buildDossier(
  rwaId: string,
  deps: DossierDeps,
): Promise<CandidateDossier> {
  const detail = await deps.detail(rwaId);
  const base = { rwaId, symbol: detail.symbol, name: detail.name };

  // Pre-cohort integrity: the same issuer/coin pair appearing twice can never
  // form a coherent cohort — reject before any grouping or ranking.
  const seen = new Set<string>();
  for (const token of detail.tokens) {
    const pair = `${token.issuer_details.id}\u0000${token.id}`;
    if (seen.has(pair)) {
      return ineligible(
        { ...base, issuerCount: 0, solanaIssuerCount: 0, aggregateQualifiedVolumeUsd: 0 },
        [],
        DUPLICATE_ISSUER_TOKEN,
      );
    }
    seen.add(pair);
  }

  // §7.1 step 2: a token without any platform address is not cohort material.
  const tokens = detail.tokens.filter(
    (token) => Object.keys(token.platforms).length > 0,
  );

  const markets = await deps.markets(tokens.map((token) => token.id));
  const volumeByCoin = new Map(
    markets.map((row) => [row.id, row.total_volume] as const),
  );

  // Group by issuer and keep one token per issuer.
  const tokensByIssuer = new Map<string, typeof tokens>();
  for (const token of tokens) {
    const group = tokensByIssuer.get(token.issuer_details.id) ?? [];
    group.push(token);
    tokensByIssuer.set(token.issuer_details.id, group);
  }

  const tickersPage = await deps.tickers(rwaId);
  // completedAt is the evaluation recency anchor: the newest venue fetch in
  // the page (SPEC-BE §7.2 timestamps), so floors are relative to the data,
  // not the wall clock. Deterministic for recorded fixtures.
  let completedAtMs = Number.NEGATIVE_INFINITY;
  for (const ticker of tickersPage.tickers) {
    if (ticker.last_fetch_at !== null) {
      completedAtMs = Math.max(completedAtMs, Date.parse(ticker.last_fetch_at));
    }
  }
  const completedAt = Number.isFinite(completedAtMs)
    ? new Date(completedAtMs)
    : new Date();

  const tickersByCoin = new Map<string, typeof tickersPage.tickers>();
  for (const ticker of tickersPage.tickers) {
    const group = tickersByCoin.get(ticker.coin_id) ?? [];
    group.push(ticker);
    tickersByCoin.set(ticker.coin_id, group);
  }

  const issuers: DossierIssuer[] = [];
  for (const [issuerId, issuerTokens] of tokensByIssuer) {
    // Highest fresh total_volume wins; a token with no markets row has no
    // fresh volume and ranks below any token with one. Ties by coinId asc.
    let chosen = issuerTokens[0];
    for (const token of issuerTokens.slice(1)) {
      const chosenVolume = volumeByCoin.get(chosen.id) ?? Number.NEGATIVE_INFINITY;
      const tokenVolume = volumeByCoin.get(token.id) ?? Number.NEGATIVE_INFINITY;
      if (
        tokenVolume > chosenVolume ||
        (tokenVolume === chosenVolume && token.id < chosen.id)
      ) {
        chosen = token;
      }
    }

    const issuerTickers = tickersByCoin.get(chosen.id) ?? [];
    const floorsPassed = issuerTickers.some(
      (ticker) => classifyVenue(ticker, completedAt).qualified,
    );
    issuers.push({
      issuerId,
      name: chosen.issuer_details.name,
      coinId: chosen.id,
      solanaAddress: chosen.platforms.solana || null,
      qualifiedVolumeUsd: qualifiedVolume(issuerTickers, completedAt),
      floorsPassed,
    });
  }
  issuers.sort((a, b) => (a.issuerId < b.issuerId ? -1 : 1));

  const solanaIssuerCount = issuers.filter(
    (issuer) => issuer.solanaAddress !== null,
  ).length;
  const aggregateQualifiedVolumeUsd = issuers.reduce(
    (total, issuer) => total + issuer.qualifiedVolumeUsd,
    0,
  );

  if (issuers.length < MIN_COHORT_ISSUERS) {
    return ineligible(
      { ...base, issuerCount: issuers.length, solanaIssuerCount, aggregateQualifiedVolumeUsd },
      issuers,
      INSUFFICIENT_ISSUERS,
    );
  }

  // Exactly one target: Solana-deployed, floor-passing, highest qualified
  // volume, ties by issuerId ascending — deterministic, no hardcoded pick.
  let target: DossierIssuer | null = null;
  for (const issuer of issuers) {
    if (issuer.solanaAddress === null || !issuer.floorsPassed) continue;
    if (
      target === null ||
      issuer.qualifiedVolumeUsd > target.qualifiedVolumeUsd ||
      (issuer.qualifiedVolumeUsd === target.qualifiedVolumeUsd &&
        issuer.issuerId < target.issuerId)
    ) {
      target = issuer;
    }
  }
  if (target === null) {
    return ineligible(
      { ...base, issuerCount: issuers.length, solanaIssuerCount, aggregateQualifiedVolumeUsd },
      issuers,
      SOLANA_TARGET_REQUIRED,
    );
  }

  return {
    ...base,
    issuerCount: issuers.length,
    solanaIssuerCount,
    aggregateQualifiedVolumeUsd,
    targetIssuerId: target.issuerId,
    eligible: true,
    issuers,
  };
}

/**
 * Rank candidates for ratification (§3.4 step 5): eligible first, then
 * aggregate qualified 24 h USD volume descending, ties by rwaId ascending.
 * Returns a new array — the input is never mutated.
 */
export function rankCandidates(
  dossiers: CandidateDossier[],
): CandidateDossier[] {
  return [...dossiers].sort((a, b) => {
    if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
    if (a.aggregateQualifiedVolumeUsd !== b.aggregateQualifiedVolumeUsd) {
      return b.aggregateQualifiedVolumeUsd - a.aggregateQualifiedVolumeUsd;
    }
    return a.rwaId < b.rwaId ? -1 : 1;
  });
}
