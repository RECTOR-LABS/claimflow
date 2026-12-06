import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  classifyVenue,
  qualifiedVolume,
  VENUE_FLOORS,
} from "../src/lib/cohort/venues";
import { CoinGeckoClient, RateLimiter } from "../src/lib/cg/client";
import type { Ticker, TickerPage } from "../src/lib/cg/schemas";
import { requireEnv } from "../src/lib/env";
import { z } from "zod";
import { createMemoryRepos } from "../src/lib/repositories/memory";
import { loadDotEnv } from "./lib/dotenv";

// Gate G5 — venue and corporate-action feasibility on real data (Day-1 gate
// step, SPEC-BE §3.1 G5). For each ratified watchlist member: fetch the
// member's ticker page fresh (≥ 3 s spacing enforced by the Task 8 limiter at
// its 20 req/min sustained default), classify every venue with the Task 5
// floors, and record each frozen-cohort issuer as `supported` (≥ 1 qualified
// venue) or `unsupported` with the exact failing datum — never a guess.
// Corporate action: the xStocks public multiplier endpoint is probed for a
// member's target only when the target's frozen Solana mint matches a
// verified Solana deployment of the derived xStocks symbol; every other
// target's corporate-action check is recorded `manual-review` with the
// documented page URL (SPEC-BE §6 — fields the RPC/docs do not expose are
// never inferred). Fail action: "Exclude and record; never guess" — an
// unsupported issuer never fails the gate; a member whose ticker page cannot
// be fetched does (the classification is then not runnable at all).
// The CoinGecko API key lives only in the request header and is never
// printed. The xStocks public endpoints are keyless and polled (no webhook).

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DOSSIER_PATH = `${ROOT}/evidence/day-1/g3-dossier.json`;
const RATIFIED_PATH = `${ROOT}/evidence/day-1/g3-ratified.json`;
const FIXTURE_DIR = `${ROOT}/fixtures/cg`;
const EVIDENCE_PATH = `${ROOT}/evidence/day-1/g5-venue-feasibility.json`;

const FIXTURE_LABEL =
  "synthetic-data: recorded sanitized fixture; never presented as observed market data";

const XSTOCKS_API_BASE = "https://api.xstocks.fi/api/v2";
const XSTOCKS_MULTIPLIER_DOC =
  "https://docs.xstocks.fi/apis/openapi/assets/get_public_assets_multiplier_by_symbol";
const XSTOCKS_MULTIPLIER_GUIDE = "https://docs.xstocks.fi/developers/multipliers";

// xStocks public response boundaries (docs.xstocks.fi v2 OpenAPI): the asset
// body's deployments list and the multiplier document. Everything outside
// these fields is ignored — never inferred into evidence.
const XstocksDeploymentSchema = z.looseObject({
  network: z.string(),
  address: z.string(),
});

const XstocksAssetSchema = z.looseObject({
  deployments: z.array(XstocksDeploymentSchema).optional(),
});

const XstocksMultiplierSchema = z.object({
  currentMultiplier: z.number(),
  newMultiplier: z.number(),
  activationDateTime: z.number(),
  reason: z.string().nullable(),
});

/** Issuer rows the gate consumes from the frozen G3 dossier. */
interface FrozenIssuer {
  issuerId: string;
  name: string;
  coinId: string;
  solanaAddress: string | null;
}

interface FrozenDossier {
  rwaId: string;
  symbol: string;
  targetIssuerId: string | null;
  issuers: FrozenIssuer[];
}

interface VenueRecord {
  venue: string;
  identifier: string;
  pair: string;
  qualified: boolean;
  /** Exact failing datum (classifyVenue floor precedence); null when qualified. */
  datum: string | null;
}

interface IssuerRecord {
  issuerId: string;
  name: string;
  coinId: string;
  solanaAddress: string | null;
  classification: "supported" | "unsupported";
  venueCount: number;
  qualifiedVenueCount: number;
  qualifiedVolumeUsd: number;
  unsupportedDatums: string[];
  venues: VenueRecord[];
  corporateAction: IssuerCorporateAction;
}

interface IssuerCorporateAction {
  check: "automated-multiplier" | "manual-review";
  /** Member whose target this issuer is; null for non-target issuers. */
  targetOfRwaId: string | null;
}

interface MultiplierProbe {
  check: "automated";
  issuerId: string;
  mint: string;
  symbol: string;
  symbolResolution: string;
  sourceUrl: string;
  endpoint: string;
  httpStatus: number;
  observed: Record<string, unknown>;
  observedShape: Record<string, string>;
  activationPauseMinutes: number;
  guideUrl: string;
}

interface ManualReviewProbe {
  check: "manual-review";
  issuerId: string;
  mint: string | null;
  attemptedSymbol: string;
  note: string;
  sourceUrl: string;
}

type MemberProbe = MultiplierProbe | ManualReviewProbe;

interface MemberRecord {
  rwaId: string;
  targetIssuerId: string;
  targetMint: string | null;
  completedAt: string;
  tickerPage: number;
  tickerCount: number;
  issuersClassified: number;
  supportedIssuers: number;
  unsupportedIssuers: number;
  issuers: IssuerRecord[];
  multiplierProbe: MemberProbe;
}

interface MemberFailure {
  rwaId: string;
  reason: string;
}

interface FrozenRatification {
  gate: string;
  watchlist: string[];
  dossierHash: string;
}

function loadFrozenDossiers(memberIds: string[]): Map<string, FrozenDossier> {
  const ratified: FrozenRatification = JSON.parse(
    readFileSync(RATIFIED_PATH, "utf8"),
  );
  const dossierBody = readFileSync(DOSSIER_PATH, "utf8");
  // The gate anchors to the cohort RECTOR ratified: the dossier must be
  // byte-identical to the file the ratified dossierHash was computed over.
  const actualHash = createHash("sha256").update(dossierBody).digest("hex");
  if (actualHash !== ratified.dossierHash) {
    throw new Error(
      `frozen dossier hash mismatch: ${DOSSIER_PATH} hashes ${actualHash}, ratified ${ratified.dossierHash}`,
    );
  }
  const parsed: { dossiers: FrozenDossier[] } = JSON.parse(dossierBody);
  const byId = new Map(parsed.dossiers.map((d) => [d.rwaId, d]));
  for (const rwaId of memberIds) {
    if (!byId.has(rwaId)) {
      throw new Error(`frozen dossier has no member ${rwaId}`);
    }
  }
  return byId;
}

/**
 * The recency anchor: the newest venue fetch in the page (SPEC-BE §7.2
 * timestamps — floors are relative to the data, not the wall clock;
 * deterministic for recorded fixtures). Falls back to wall clock only when
 * the page carries no fetch timestamp at all.
 */
function completedAtOf(page: TickerPage): Date {
  let newestMs = Number.NEGATIVE_INFINITY;
  for (const ticker of page.tickers) {
    if (ticker.last_fetch_at !== null) {
      newestMs = Math.max(newestMs, Date.parse(ticker.last_fetch_at));
    }
  }
  return Number.isFinite(newestMs) ? new Date(newestMs) : new Date();
}

/** Age of a venue timestamp relative to completedAt, in minutes; null when absent/unparseable. */
function ageMinutes(timestamp: string | null, completedAtMs: number): number | null {
  if (timestamp === null) return null;
  const ms = Date.parse(timestamp);
  return Number.isFinite(ms) ? (completedAtMs - ms) / 60_000 : null;
}

/**
 * The exact failing datum for one venue, in classifyVenue's floor precedence
 * (stale/anomaly exclusion first, then volume, spread, trade recency, fetch
 * recency). The classification itself always comes from classifyVenue — this
 * only describes the first failing floor with the observed number.
 */
function venueDatum(ticker: Ticker, completedAtMs: number): string | null {
  const venue = `${ticker.market.name} (${ticker.market.identifier})`;
  if (ticker.is_stale) {
    return `${venue}: is_stale=true (excluded from venue evidence)`;
  }
  if (ticker.is_anomaly) {
    return `${venue}: is_anomaly=true (excluded from venue evidence)`;
  }
  if (ticker.converted_volume.usd < VENUE_FLOORS.minVolumeUsd) {
    return `${venue}: converted_volume.usd ${ticker.converted_volume.usd} (< ${VENUE_FLOORS.minVolumeUsd} limit)`;
  }
  if (ticker.bid_ask_spread_percentage === null) {
    return `${venue}: bid_ask_spread_percentage missing (fails closed against ≤ ${VENUE_FLOORS.maxSpreadPct} limit)`;
  }
  if (ticker.bid_ask_spread_percentage > VENUE_FLOORS.maxSpreadPct) {
    return `${venue}: bid_ask_spread_percentage ${ticker.bid_ask_spread_percentage} (> ${VENUE_FLOORS.maxSpreadPct} limit)`;
  }
  const tradeAge = ageMinutes(ticker.last_traded_at, completedAtMs);
  if (tradeAge === null || tradeAge > VENUE_FLOORS.maxTradeAgeMin) {
    const observed = tradeAge === null ? "never traded" : `${Math.round(tradeAge)} min ago`;
    return `${venue}: last_traded_at ${observed} (> ${VENUE_FLOORS.maxTradeAgeMin} min limit)`;
  }
  const fetchAge = ageMinutes(ticker.last_fetch_at, completedAtMs);
  if (fetchAge === null || fetchAge > VENUE_FLOORS.maxFetchAgeMin) {
    const observed = fetchAge === null ? "never fetched" : `${Math.round(fetchAge)} min ago`;
    return `${venue}: last_fetch_at ${observed} (> ${VENUE_FLOORS.maxFetchAgeMin} min limit)`;
  }
  return null;
}

function venueRecord(ticker: Ticker, completedAtMs: number): VenueRecord {
  return {
    venue: ticker.market.name,
    identifier: ticker.market.identifier,
    pair: `${ticker.base}/${ticker.target}`,
    qualified: classifyVenue(ticker, new Date(completedAtMs)).qualified,
    datum: venueDatum(ticker, completedAtMs),
  };
}

interface XstocksFetch {
  status: number;
  body: unknown;
  /** Transport/parse failure reason; null when a response was received and parsed. */
  transportError: string | null;
}

async function fetchXstocksJson(url: string): Promise<XstocksFetch> {
  let response: Response;
  try {
    response = await fetch(url, { headers: { accept: "application/json" } });
  } catch (cause: unknown) {
    return {
      status: 0,
      body: null,
      transportError: cause instanceof Error ? cause.message : String(cause),
    };
  }
  const text = await response.text();
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = null; // empty/non-JSON body — the schema parse below fails closed
  }
  return { status: response.status, body: parsed, transportError: null };
}

/** Short transport status for probe notes: the failure mode, never guessed. */
function xstocksStatus(fetch: XstocksFetch): string {
  return fetch.transportError !== null
    ? `transport error: ${fetch.transportError}`
    : `HTTP ${fetch.status}`;
}

/** The Solana deployment address of an xStocks asset body, if one is recorded. */
function solanaAddressOf(assetBody: unknown): string | null {
  const asset = XstocksAssetSchema.safeParse(assetBody);
  if (!asset.success) return null;
  return (
    asset.data.deployments?.find(
      (deployment) => deployment.network === "Solana",
    )?.address ?? null
  );
}

/**
 * Corporate-action feasibility for a member's target issuer. The xStocks
 * public multiplier endpoint is probed only when the frozen target mint
 * matches the verified Solana deployment of the derived xStocks symbol
 * (symbol = uppercase member symbol + "x"); any other outcome is recorded
 * `manual-review` — never guessed (SPEC-BE §6).
 */
async function probeTargetCorporateAction(
  dossier: FrozenDossier,
): Promise<{ probe: MemberProbe; publicCalls: number }> {
  const issuer = dossier.issuers.find(
    (candidate) => candidate.issuerId === dossier.targetIssuerId,
  );
  const attemptedSymbol = `${dossier.symbol.toUpperCase()}x`;
  if (issuer === undefined || issuer.solanaAddress === null) {
    return {
      probe: {
        check: "manual-review",
        issuerId: dossier.targetIssuerId ?? "unknown",
        mint: issuer?.solanaAddress ?? null,
        attemptedSymbol,
        note: "target issuer has no Solana address in the frozen dossier; no automated multiplier check attempted",
        sourceUrl: XSTOCKS_MULTIPLIER_DOC,
      },
      publicCalls: 0,
    };
  }
  const mint = issuer.solanaAddress;

  // Symbol verification: the derived symbol must exist and its Solana
  // deployment must be exactly the frozen target mint — a same-named asset
  // on different rails is not evidence for this issuer.
  const asset = await fetchXstocksJson(
    `${XSTOCKS_API_BASE}/public/assets/${encodeURIComponent(attemptedSymbol)}`,
  );
  let publicCalls = 1;
  if (asset.transportError !== null || asset.status !== 200 || solanaAddressOf(asset.body) !== mint) {
    return {
      probe: {
        check: "manual-review",
        issuerId: issuer.issuerId,
        mint,
        attemptedSymbol,
        note: `derived xStocks symbol ${attemptedSymbol} did not resolve to the frozen target mint on Solana (${xstocksStatus(asset)}); corporate-action/unit status established editorially (SPEC-BE §6, §7.1 step 4) — never inferred`,
        sourceUrl: XSTOCKS_MULTIPLIER_DOC,
      },
      publicCalls,
    };
  }

  const multiplier = await fetchXstocksJson(
    `${XSTOCKS_API_BASE}/public/assets/${encodeURIComponent(attemptedSymbol)}/multiplier?network=Solana`,
  );
  publicCalls += 1;
  const parsed = XstocksMultiplierSchema.safeParse(multiplier.body);
  if (multiplier.transportError !== null || multiplier.status !== 200 || !parsed.success) {
    return {
      probe: {
        check: "manual-review",
        issuerId: issuer.issuerId,
        mint,
        attemptedSymbol,
        note: `multiplier endpoint did not return the documented shape (${xstocksStatus(multiplier)}); corporate-action/unit status established editorially (SPEC-BE §6, §7.1 step 4) — never inferred`,
        sourceUrl: XSTOCKS_MULTIPLIER_DOC,
      },
      publicCalls,
    };
  }

  return {
    probe: {
      check: "automated",
      issuerId: issuer.issuerId,
      mint,
      symbol: attemptedSymbol,
      symbolResolution: `xStocks symbol derived from member symbol ("${dossier.symbol}" → ${attemptedSymbol}) and verified: /public/assets/${attemptedSymbol} Solana deployment address equals the frozen target mint`,
      sourceUrl: XSTOCKS_MULTIPLIER_DOC,
      endpoint: `${XSTOCKS_API_BASE}/public/assets/${attemptedSymbol}/multiplier?network=Solana`,
      httpStatus: multiplier.status,
      observed: { ...parsed.data },
      observedShape: {
        currentMultiplier: "number — multiplier in force",
        newMultiplier: "number — pending multiplier; 0 when none pending",
        activationDateTime: "number — pending activation epoch seconds; 0 when none pending",
        reason: "null, or one of FeeAccrual|Dividend|Split|ReverseSplit|Administrative for a pending multiplier",
      },
      activationPauseMinutes: 15,
      guideUrl: XSTOCKS_MULTIPLIER_GUIDE,
    },
    publicCalls,
  };
}

async function classifyMember(
  dossier: FrozenDossier,
  client: CoinGeckoClient,
): Promise<{ member: MemberRecord; fixturePath: string; publicCalls: number }> {
  const page = await client.tickers(dossier.rwaId);
  const completedAtMs = completedAtOf(page.data).getTime();

  const byCoin = new Map<string, Ticker[]>();
  for (const ticker of page.data.tickers) {
    const group = byCoin.get(ticker.coin_id) ?? [];
    group.push(ticker);
    byCoin.set(ticker.coin_id, group);
  }

  const issuers: IssuerRecord[] = [];
  for (const frozen of dossier.issuers) {
    const venues = byCoin.get(frozen.coinId) ?? [];
    const venueRecords = venues.map((ticker) =>
      venueRecord(ticker, completedAtMs),
    );
    const unsupportedDatums = venueRecords
      .filter((venue) => venue.datum !== null)
      .map((venue) => venue.datum as string);
    if (venues.length === 0) {
      unsupportedDatums.unshift(
        `no venue tickers returned for coin ${frozen.coinId}`,
      );
    }
    const qualifiedVenueCount = venueRecords.filter(
      (venue) => venue.qualified,
    ).length;
    issuers.push({
      issuerId: frozen.issuerId,
      name: frozen.name,
      coinId: frozen.coinId,
      solanaAddress: frozen.solanaAddress,
      classification: qualifiedVenueCount > 0 ? "supported" : "unsupported",
      venueCount: venues.length,
      qualifiedVenueCount,
      qualifiedVolumeUsd: qualifiedVolume(venues, new Date(completedAtMs)),
      unsupportedDatums,
      venues: venueRecords,
      corporateAction: {
        check: "manual-review",
        targetOfRwaId:
          frozen.issuerId === dossier.targetIssuerId ? dossier.rwaId : null,
      },
    });
  }

  const { probe, publicCalls } = await probeTargetCorporateAction(dossier);
  for (const issuer of issuers) {
    if (issuer.corporateAction.targetOfRwaId !== null) {
      issuer.corporateAction.check =
        probe.check === "automated" ? "automated-multiplier" : "manual-review";
    }
  }

  const fixturePath = `${FIXTURE_DIR}/rwas-tickers-${dossier.rwaId}.json`;
  const envelope = {
    _meta: {
      label: FIXTURE_LABEL,
      endpoint: `/rwas/${dossier.rwaId}/tickers?depth=true&dex_pair_format=symbol`,
      capturedAt: page.meta.fetchedAt,
    },
    data: page.data,
  };
  writeFileSync(fixturePath, `${JSON.stringify(envelope, null, 2)}\n`);

  const supportedIssuers = issuers.filter(
    (issuer) => issuer.classification === "supported",
  ).length;
  return {
    member: {
      rwaId: dossier.rwaId,
      targetIssuerId: dossier.targetIssuerId ?? "unknown",
      targetMint:
        dossier.issuers.find((i) => i.issuerId === dossier.targetIssuerId)
          ?.solanaAddress ?? null,
      completedAt: new Date(completedAtMs).toISOString(),
      tickerPage: 1,
      tickerCount: page.data.tickers.length,
      issuersClassified: issuers.length,
      supportedIssuers,
      unsupportedIssuers: issuers.length - supportedIssuers,
      issuers,
      multiplierProbe: probe,
    },
    fixturePath,
    publicCalls,
  };
}

async function runGate(): Promise<void> {
  loadDotEnv(`${ROOT}/.env`);
  const apiKey = requireEnv("COINGECKO_API_KEY");
  const memberIds = [
    requireEnv("WATCHLIST_1_ID"),
    requireEnv("WATCHLIST_2_ID"),
    requireEnv("WATCHLIST_3_ID"),
  ];
  const frozen = loadFrozenDossiers(memberIds);

  let upstreamCalls = 0;
  const client = new CoinGeckoClient({
    apiKey,
    // Sustained 20 req/min ⇒ ≥ 3 s spacing between attempts; ≤ 4 concurrent.
    limiter: new RateLimiter(),
    cache: createMemoryRepos().cache,
    usage: {
      count: () => {
        upstreamCalls += 1;
      },
    },
  });

  const members: MemberRecord[] = [];
  const failures: MemberFailure[] = [];
  let xstocksPublicCalls = 0;
  for (const rwaId of memberIds) {
    const dossier = frozen.get(rwaId);
    if (dossier === undefined) continue;
    try {
      const { member, fixturePath, publicCalls } = await classifyMember(
        dossier,
        client,
      );
      members.push(member);
      xstocksPublicCalls += publicCalls;
      console.log(
        `${rwaId}: ${member.supportedIssuers}/${member.issuersClassified} issuers supported (${member.unsupportedIssuers} unsupported, exclude-and-record); corporate action ${member.multiplierProbe.check}; fixture ${fixturePath}`,
      );
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.message : String(error);
      failures.push({ rwaId, reason });
      console.error(`${rwaId}: ${reason}`);
    }
  }

  // Pass criterion (§3.1 G5): every issuer of every ratified member carries a
  // definite supported/unsupported classification. Unsupported issuers are
  // the fail action working (exclude and record), never a gate failure; a
  // member whose ticker page could not be fetched is.
  const pass =
    failures.length === 0 &&
    members.length === memberIds.length &&
    members.every(
      (member) =>
        member.issuersClassified === member.issuers.length &&
        member.issuers.every(
          (issuer) =>
            (issuer.classification === "supported" &&
              issuer.qualifiedVenueCount > 0) ||
            (issuer.classification === "unsupported" &&
              issuer.unsupportedDatums.length > 0),
        ),
    );

  const evidence = {
    gate: "G5",
    checkedAt: new Date().toISOString(),
    cohortDefinition:
      "ratified G3 frozen cohorts (hash-verified): every issuer of each member classified on a fresh ticker page; unsupported issuers are excluded-and-recorded (target-eligible evaluation subset = floor-passing ∧ terms-approved per the 2026-12-06 cohort ruling)",
    dossierHashVerified: true,
    venueFloors: VENUE_FLOORS,
    recencyAnchor:
      "completedAt = newest venue last_fetch_at in the member's ticker page (SPEC-BE §7.2); floors measured against it",
    passCriteria:
      "every issuer of every ratified member classified supported/unsupported with the exact failing datum; corporate action probed (verified xStocks multiplier endpoint) or recorded manual-review — never guessed",
    upstreamCalls,
    xstocksPublicCalls,
    members,
    failures,
    pass,
  };
  writeFileSync(EVIDENCE_PATH, `${JSON.stringify(evidence, null, 2)}\n`);
  console.log(`wrote ${EVIDENCE_PATH}`);

  if (!pass) {
    console.error(
      "G5 FAIL: a ratified member could not be classified on fresh data — exclude-and-record applies to issuers, not to unfetchable members; BLOCKED",
    );
    process.exit(1);
  }
}

runGate().catch((error: unknown) => {
  console.error(
    `G5 venue feasibility failed: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
});
