import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { CoinGeckoClient, RateLimiter } from "../src/lib/cg/client";
import {
  OnchainInfoSchema,
  OnchainPoolsSchema,
  OnchainTradesSchema,
} from "../src/lib/cg/schemas-onchain";
import { classifyVenue } from "../src/lib/cohort/venues";
import { requireEnv } from "../src/lib/env";
import {
  QUOTE_NOTIONAL_USD,
  USDC_MINT,
  fetchQuoteOrder,
  quoteInputAmount,
} from "../src/lib/jupiter";
import type { MintCheck } from "../src/lib/solana";
import {
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  assertRpcHostAllowed,
  parseScaledUiAmount,
  verifyMint,
} from "../src/lib/solana";
import { createMemoryRepos } from "../src/lib/repositories/memory";
import { loadDotEnv } from "./lib/dotenv";
import { z } from "zod";

// Gate G6 — live quote and RPC evidence run (Day-1 gate step, SPEC-BE §3.1
// G6). For the judge-path member's target issuer (the RECTOR-ratified G3
// dossier's solanaAddress): read the mint twice (getAccountInfo jsonParsed +
// getTokenSupply) through the Task 11 verifier for the quote's decimals, run
// the $100 quote-only Jupiter check cross-checked against the live
// /coins/markets price, read the mint again recording both slots, and record
// the target's onchain context (pools / info / trades) as sanitized fixtures.
// Every recorded fixture is re-parsed from disk — the onchain ones with the
// Task 8 zod schemas, the Jupiter and Solana ones against the Task 11
// contracts — and any failed assertion fails the gate. Pass criterion
// (§3.1 G6): "One quote + both RPC calls succeed, slot recorded." Fail action:
// "Stop-and-fix on provider access" — a provider failure here is BLOCKED for
// the lane, never a substituted endpoint. No transaction is ever built,
// signed, simulated, or submitted (PRD §8 KEEP-OUT permanent). The CoinGecko
// key lives only in the request header and is never printed, logged, or
// recorded; the Solana RPC URL is likewise never printed or recorded — only
// its documented provider label.

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DOSSIER_PATH = `${ROOT}/evidence/day-1/g3-dossier.json`;
const RATIFIED_PATH = `${ROOT}/evidence/day-1/g3-ratified.json`;
const FIXTURE_DIR = `${ROOT}/fixtures`;
const EVIDENCE_PATH = `${ROOT}/evidence/day-1/g6-quote-rpc.json`;

const FIXTURE_LABEL =
  "synthetic-data: recorded sanitized fixture; never presented as observed market data";

const TOKEN_PROGRAMS = new Set([TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID]);

/** Issuer rows the gate consumes from the frozen G3 dossier. */
interface FrozenIssuer {
  issuerId: string;
  coinId: string;
  solanaAddress: string | null;
}

interface FrozenDossier {
  rwaId: string;
  targetIssuerId: string | null;
  issuers: FrozenIssuer[];
}

interface FrozenRatification {
  judgePathRwa: string;
  dossierHash: string;
}

/** The judge-path target resolved from the ratified dossier. */
interface GateTarget {
  rwaId: string;
  issuerId: string;
  coinId: string;
  mint: string;
}

/** Quote and mint evidence, mirrored into the evidence file and the log. */
interface GateSummary {
  quote: { difference: number; tolerance: number };
  mint: { accountSlot: number; supplySlot: number; decimals: number };
}

interface GateEvidence {
  gate: "G6";
  checkedAt: string;
  passCriterion: string;
  failAction: string;
  pass: boolean;
  dossierHashVerified?: boolean;
  rwaId?: string;
  targetIssuerId?: string;
  targetMint?: string;
  coinId?: string;
  rpcUrlLabel?: string;
  quote?: Record<string, unknown>;
  mint?: Record<string, unknown>;
  fixtures?: Record<string, string>;
  reparse?: Record<string, boolean>;
  upstreamCalls?: number;
  jupiterCalls?: number;
  rpcReads?: number;
  error?: string;
}

function readJson(path: string): Record<string, unknown> {
  return JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
}

/** A validated object view; null when the value is not an object. */
function asRecord(value: unknown): Record<string, unknown> | null {
  return value != null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;
}

/** Coerce a JSON number to a finite number; null otherwise. */
function asFiniteNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  return null;
}

function writeFixture(path: string, envelope: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(envelope, null, 2)}\n`);
}

/**
 * Resolve the judge-path target from the ratified G3 dossier: the dossier
 * must be byte-identical to the file the ratified dossierHash was computed
 * over (the gate anchors to the cohort RECTOR ratified).
 */
function loadTarget(): GateTarget {
  const ratified: FrozenRatification = JSON.parse(
    readFileSync(RATIFIED_PATH, "utf8"),
  );
  const dossierBody = readFileSync(DOSSIER_PATH, "utf8");
  const actualHash = createHash("sha256").update(dossierBody).digest("hex");
  if (actualHash !== ratified.dossierHash) {
    throw new Error(
      `frozen dossier hash mismatch: ${DOSSIER_PATH} hashes ${actualHash}, ratified ${ratified.dossierHash}`,
    );
  }
  const parsed: { dossiers: FrozenDossier[] } = JSON.parse(dossierBody);
  const dossier = parsed.dossiers.find(
    (d) => d.rwaId === ratified.judgePathRwa,
  );
  if (dossier === undefined) {
    throw new Error(
      `frozen dossier has no judge-path member ${ratified.judgePathRwa}`,
    );
  }
  const issuer = dossier.issuers.find(
    (d) => d.issuerId === dossier.targetIssuerId,
  );
  if (issuer === undefined || issuer.solanaAddress === null) {
    throw new Error(
      `dossier ${dossier.rwaId} target issuer ${dossier.targetIssuerId ?? "unknown"} carries no solanaAddress — no mint to verify`,
    );
  }
  return {
    rwaId: dossier.rwaId,
    issuerId: issuer.issuerId,
    coinId: issuer.coinId,
    mint: issuer.solanaAddress,
  };
}

/**
 * A fetch shim that performs the real request and records the public
 * response as a sanitized fixture. The Solana RPC URL is never recorded;
 * only the mint address (a public dossier value) appears in _meta.
 */
function rpcFixtureTee(
  mint: string,
  state: { pass: number; reads: number },
): typeof fetch {
  return async (input, init) => {
    const response = await globalThis.fetch(input, init);
    const text = await response.text();
    try {
      const body = asRecord(JSON.parse(String(init?.body)));
      const method = typeof body?.method === "string" ? body.method : null;
      if (method !== null) {
        state.reads += 1;
        const path =
          method === "getAccountInfo"
            ? `${FIXTURE_DIR}/solana/get-account-info.json`
            : method === "getTokenSupply"
              ? `${FIXTURE_DIR}/solana/get-token-supply.json`
              : null;
        if (path !== null) {
          const data: unknown = JSON.parse(text);
          const slot = asFiniteNumber(
            asRecord(asRecord(asRecord(data)?.result)?.context)?.slot,
          );
          const meta: Record<string, unknown> = {
            label: FIXTURE_LABEL,
            endpoint:
              method === "getAccountInfo"
                ? "getAccountInfo (jsonParsed)"
                : method,
            sanitizedParams: { mint },
            capturedAt: new Date().toISOString(),
            pass: state.pass,
          };
          if (slot !== null) meta.slot = slot;
          writeFixture(path, { _meta: meta, data });
        }
      }
    } catch {
      // Recording never masks the RPC call itself: the live response is
      // always forwarded below regardless of what the fixture write did.
    }
    return new Response(text, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
  };
}

/**
 * Records the quote-only order response and its public request parameters.
 * The Jupiter key (when one is configured) travels only in the request
 * header and is never recorded.
 */
function jupiterFixtureTee(state: { calls: number }): typeof fetch {
  return async (input, init) => {
    const response = await globalThis.fetch(input, init);
    const text = await response.text();
    state.calls += 1;
    try {
      const url = new URL(String(input));
      let data: unknown;
      try {
        data = JSON.parse(text) as unknown;
      } catch {
        data = text;
      }
      writeFixture(`${FIXTURE_DIR}/jupiter/order.json`, {
        _meta: {
          label: FIXTURE_LABEL,
          endpoint: "/swap/v2/order (GET, quote-only, no taker)",
          requestParams: Object.fromEntries(url.searchParams),
          capturedAt: new Date().toISOString(),
        },
        data,
      });
    } catch {
      // Same discipline as the RPC tee: forward regardless.
    }
    return new Response(text, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
  };
}

function writeCgFixture(
  path: string,
  endpoint: string,
  cached: { data: unknown; meta: { fetchedAt: string; cacheStatus: string } },
): void {
  if (cached.meta.cacheStatus !== "LIVE") {
    throw new Error(
      `${endpoint} served ${cached.meta.cacheStatus} — a stale cache cannot create live gate evidence`,
    );
  }
  writeFixture(`${FIXTURE_DIR}/cg/${path}`, {
    _meta: {
      label: FIXTURE_LABEL,
      endpoint,
      capturedAt: cached.meta.fetchedAt,
    },
    data: cached.data,
  });
}

/**
 * Re-parse the three recorded onchain fixtures with the Task 8 zod schemas
 * (the live-shape check the schemas-onchain module names for Task 26).
 */
function reparseOnchainFixtures(): void {
  const onchainFixtures: readonly (readonly [string, z.ZodType])[] = [
    ["onchain-pools.json", OnchainPoolsSchema],
    ["onchain-info.json", OnchainInfoSchema],
    ["onchain-trades.json", OnchainTradesSchema],
  ];
  for (const [file, schema] of onchainFixtures) {
    const data = asRecord(readJson(`${FIXTURE_DIR}/cg/${file}`))?.data;
    if (data === undefined) {
      throw new Error(`recorded ${file} fixture has no data`);
    }
    schema.parse(data);
  }
}

/**
 * Re-parse the two recorded Solana fixtures against the Task 11 contract:
 * token-program owner, parsed mint decimals, a well-formed supply with
 * agreeing decimals, and slots that match the recorded evidence.
 */
function assertRecordedMintFixtures(
  decimals: number,
  mintCheck: MintCheck,
): {
  scaledUi: unknown;
  accountSlot: number;
  supplySlot: number;
} {
  if (mintCheck.accountSlot === null || mintCheck.supplySlot === null) {
    throw new Error("evidence carries no slot — the gate needs one recorded");
  }
  const account = asRecord(
    readJson(`${FIXTURE_DIR}/solana/get-account-info.json`),
  );
  const accountValue = asRecord(asRecord(account?.data)?.result)?.value;
  const accountRecord = asRecord(accountValue);
  if (accountRecord === null) {
    throw new Error("recorded getAccountInfo fixture has no account value");
  }
  const owner =
    typeof accountRecord.owner === "string" ? accountRecord.owner : null;
  if (owner === null || !TOKEN_PROGRAMS.has(owner)) {
    throw new Error(
      `recorded mint account owner ${String(accountRecord.owner)} is neither SPL Token nor Token-2022`,
    );
  }
  const accountDecimals = asFiniteNumber(
    asRecord(asRecord(asRecord(accountRecord.data)?.parsed)?.info)?.decimals,
  );
  if (accountDecimals !== decimals) {
    throw new Error(
      `recorded mint account decimals ${String(accountDecimals)} disagree with the quote decimals ${decimals}`,
    );
  }
  if (
    asFiniteNumber(asRecord(account?._meta)?.slot) !== mintCheck.accountSlot
  ) {
    throw new Error(
      `recorded getAccountInfo slot ${String(asRecord(account?._meta)?.slot)} does not match the evidence slot ${mintCheck.accountSlot}`,
    );
  }

  const supply = asRecord(
    readJson(`${FIXTURE_DIR}/solana/get-token-supply.json`),
  );
  const supplyRecord = asRecord(
    asRecord(asRecord(supply?.data)?.result)?.value,
  );
  if (
    supplyRecord === null ||
    typeof supplyRecord.amount !== "string" ||
    typeof supplyRecord.uiAmountString !== "string"
  ) {
    throw new Error(
      "recorded getTokenSupply fixture is not a well-formed supply (amount/uiAmountString)",
    );
  }
  if (asFiniteNumber(supplyRecord.decimals) !== decimals) {
    throw new Error(
      `recorded supply decimals ${String(supplyRecord.decimals)} disagree with the quote decimals ${decimals}`,
    );
  }
  if (asFiniteNumber(asRecord(supply?._meta)?.slot) !== mintCheck.supplySlot) {
    throw new Error(
      `recorded getTokenSupply slot ${String(asRecord(supply?._meta)?.slot)} does not match the evidence slot ${mintCheck.supplySlot}`,
    );
  }
  return {
    scaledUi: parseScaledUiAmount(accountRecord.data),
    accountSlot: mintCheck.accountSlot,
    supplySlot: mintCheck.supplySlot,
  };
}

/**
 * Re-parse the recorded Jupiter order fixture against the quote-only
 * contract: the request parameters, a positive outUsdValue, and a recomputed
 * difference that matches the recorded evidence within tolerance.
 */
function assertRecordedOrderFixture(
  target: GateTarget,
  priceUsd: number,
  decimals: number,
  quote: { difference: number; tolerance: number },
): void {
  const fixture = asRecord(readJson(`${FIXTURE_DIR}/jupiter/order.json`));
  const params = asRecord(asRecord(fixture?._meta)?.requestParams);
  const inputAmount = quoteInputAmount(priceUsd, decimals);
  if (
    params === null ||
    params.inputMint !== target.mint ||
    params.outputMint !== USDC_MINT ||
    params.swapMode !== "ExactIn" ||
    params.slippageBps !== "50" ||
    params.amount !== String(inputAmount) ||
    "taker" in params
  ) {
    throw new Error(
      `recorded Jupiter request is not the quote-only contract: ${JSON.stringify(params)}`,
    );
  }
  const outUsdValue = asFiniteNumber(asRecord(fixture?.data)?.outUsdValue);
  if (outUsdValue === null || outUsdValue <= 0) {
    throw new Error("recorded Jupiter quote has no positive outUsdValue");
  }
  const difference =
    outUsdValue / (inputAmount / 10 ** decimals) / priceUsd - 1;
  if (Math.abs(difference - quote.difference) > 1e-12) {
    throw new Error(
      `recorded quote recomputes to difference ${difference.toPrecision(12)} but the evidence records ${quote.difference.toPrecision(12)}`,
    );
  }
  if (Math.abs(difference) > quote.tolerance) {
    throw new Error(
      `recorded quote difference ${difference.toPrecision(12)} exceeds tolerance ${quote.tolerance.toPrecision(12)}`,
    );
  }
}

async function runGate(evidence: GateEvidence): Promise<GateSummary> {
  loadDotEnv(`${ROOT}/.env`);
  const apiKey = requireEnv("COINGECKO_API_KEY");
  const rpcUrl = requireEnv("SOLANA_RPC_URL");
  const rpc = assertRpcHostAllowed(rpcUrl);

  const target = loadTarget();
  evidence.dossierHashVerified = true;
  evidence.rwaId = target.rwaId;
  evidence.targetIssuerId = target.issuerId;
  evidence.targetMint = target.mint;
  evidence.coinId = target.coinId;
  evidence.rpcUrlLabel = rpc.label;
  evidence.fixtures = {
    jupiterOrder: "fixtures/jupiter/order.json",
    solanaAccountInfo: "fixtures/solana/get-account-info.json",
    solanaTokenSupply: "fixtures/solana/get-token-supply.json",
    onchainPools: "fixtures/cg/onchain-pools.json",
    onchainInfo: "fixtures/cg/onchain-info.json",
    onchainTrades: "fixtures/cg/onchain-trades.json",
  };

  let upstreamCalls = 0;
  const client = new CoinGeckoClient({
    apiKey,
    // Sustained 20 req/min ⇒ at most 20 attempts in any 60 s window (sliding
    // window + semaphore); ≤ 4 concurrent. Errors count toward the window.
    limiter: new RateLimiter(),
    cache: createMemoryRepos().cache,
    usage: {
      count: () => {
        upstreamCalls += 1;
      },
    },
  });

  // The quote's priceUsd comes from the production source: the live
  // /coins/markets row for the target's coin id (evaluate.ts).
  const markets = await client.markets([target.coinId]);
  const marketRow = markets.data.find((row) => row.id === target.coinId);
  if (marketRow === undefined) {
    throw new Error(
      `no /coins/markets row for ${target.coinId} — the quote's priceUsd has no live source`,
    );
  }
  const priceUsd = marketRow.current_price;
  if (!(priceUsd > 0)) {
    throw new Error(
      `/coins/markets row for ${target.coinId} carries a non-positive price ${priceUsd}`,
    );
  }

  // The tolerance's spreadFraction comes from the production rule: the best
  // floors-passing venue's bid_ask_spread_percentage / 100, null when none.
  const tickerPage = await client.tickers(target.rwaId);
  const qualified = tickerPage.data.tickers.filter(
    (ticker) => classifyVenue(ticker, new Date()).qualified,
  );
  const spreadTicker = [...qualified].sort(
    (a, b) => b.converted_volume.usd - a.converted_volume.usd,
  )[0];
  const spreadFraction =
    spreadTicker === undefined ||
    spreadTicker.bid_ask_spread_percentage === null
      ? null
      : spreadTicker.bid_ask_spread_percentage / 100;

  // First mint pass: decimals for the quote's input amount come from
  // getTokenSupply (agreeing with the mint account), per the Task 11
  // verifier's own status contract.
  const rpcState = { pass: 1, reads: 0 };
  const firstPass: MintCheck = await verifyMint(target.mint, rpcUrl, {
    fetchImpl: rpcFixtureTee(target.mint, rpcState),
  });
  if (firstPass.status !== "OK" || firstPass.decimals === null) {
    throw new Error(
      `first mint pass did not verify: ${firstPass.status}${firstPass.reason === undefined ? "" : ` — ${firstPass.reason}`}`,
    );
  }
  const decimals = firstPass.decimals;

  // Quote-only Jupiter check against the live price. Never cached, never a
  // transaction; the tee records the public quote as a fixture.
  const jupiterState = { calls: 0 };
  const quote = await fetchQuoteOrder({
    inputMint: target.mint,
    priceUsd,
    decimals,
    spreadFraction,
    fetchImpl: jupiterFixtureTee(jupiterState),
  });
  if (!quote.ok) {
    throw new Error(
      `quote failed: ${quote.status} — ${quote.detail} (stop-and-fix on provider access)`,
    );
  }

  // Second mint pass: the recorded state — both slots come from this pass,
  // and the fixtures on disk are this pass's live responses.
  rpcState.pass = 2;
  const mintCheck: MintCheck = await verifyMint(target.mint, rpcUrl, {
    fetchImpl: rpcFixtureTee(target.mint, rpcState),
  });
  if (mintCheck.status !== "OK" || mintCheck.decimals === null) {
    throw new Error(
      `second mint pass did not verify: ${mintCheck.status}${mintCheck.reason === undefined ? "" : ` — ${mintCheck.reason}`}`,
    );
  }
  if (mintCheck.decimals !== decimals) {
    throw new Error(
      `mint decimals moved between passes: ${decimals} then ${mintCheck.decimals}`,
    );
  }

  // Onchain context for the target, recorded as sanitized fixtures.
  const pools = await client.onchainPools(target.mint);
  writeCgFixture(
    "onchain-pools.json",
    "/onchain/networks/solana/tokens/{address}/pools?include=base_token,quote_token,dex",
    pools,
  );
  const info = await client.onchainInfo(target.mint);
  writeCgFixture(
    "onchain-info.json",
    "/onchain/networks/solana/tokens/{address}/info",
    info,
  );
  const trades = await client.onchainTrades(target.mint);
  writeCgFixture(
    "onchain-trades.json",
    "/onchain/networks/solana/tokens/{address}/trades?trading_period=1d&include_anomalous=false",
    trades,
  );

  // Live-shape evidence: everything recorded re-parses from disk.
  reparseOnchainFixtures();
  const { scaledUi, accountSlot, supplySlot } = assertRecordedMintFixtures(
    decimals,
    mintCheck,
  );
  assertRecordedOrderFixture(target, priceUsd, decimals, quote);

  evidence.quote = {
    ok: quote.ok,
    difference: quote.difference,
    tolerance: quote.tolerance,
    outUsdValue: quote.outUsdValue,
    priceImpact: quote.priceImpact,
    feeBps: quote.feeBps,
    routePlanSummary: quote.routePlanSummary,
    inputAmount: quoteInputAmount(priceUsd, decimals),
    notionalUsd: QUOTE_NOTIONAL_USD,
    priceUsd,
    spreadFraction,
    fetchedAt: quote.quoteFetchedAt,
  };
  evidence.mint = {
    status: mintCheck.status,
    accountSlot,
    supplySlot,
    decimals: mintCheck.decimals,
    ownerProgram: mintCheck.ownerProgram,
    supplyRaw: mintCheck.supplyRaw,
    supplyUi: mintCheck.supplyUi,
    scaledUiExtension: scaledUi,
    firstPass: {
      status: firstPass.status,
      accountSlot: firstPass.accountSlot,
      supplySlot: firstPass.supplySlot,
      decimals: firstPass.decimals,
    },
  };
  evidence.reparse = {
    "fixtures/cg/onchain-pools.json": true,
    "fixtures/cg/onchain-info.json": true,
    "fixtures/cg/onchain-trades.json": true,
    "fixtures/jupiter/order.json": true,
    "fixtures/solana/get-account-info.json": true,
    "fixtures/solana/get-token-supply.json": true,
  };
  evidence.upstreamCalls = upstreamCalls;
  evidence.jupiterCalls = jupiterState.calls;
  evidence.rpcReads = rpcState.reads;
  return {
    quote: { difference: quote.difference, tolerance: quote.tolerance },
    mint: { accountSlot, supplySlot, decimals },
  };
}

async function main(): Promise<void> {
  const evidence: GateEvidence = {
    gate: "G6",
    checkedAt: new Date().toISOString(),
    passCriterion:
      "One quote + both RPC calls succeed, slot recorded (SPEC-BE §3.1 G6)",
    failAction:
      "stop-and-fix on provider access — never a substituted endpoint",
    pass: false,
  };
  let summary: GateSummary | null = null;
  try {
    summary = await runGate(evidence);
    evidence.pass = true;
  } catch (error: unknown) {
    evidence.error = error instanceof Error ? error.message : String(error);
    console.error(
      `G6 quote/RPC evidence failed: ${evidence.error} — BLOCKED (stop-and-fix on provider access)`,
    );
  }
  writeFileSync(EVIDENCE_PATH, `${JSON.stringify(evidence, null, 2)}\n`);
  console.log(`wrote ${EVIDENCE_PATH}`);
  if (summary === null) {
    process.exit(1);
    return;
  }
  console.log(
    `G6 PASS: quote difference ${summary.quote.difference.toPrecision(6)} within tolerance ${summary.quote.tolerance.toPrecision(6)}; mint ${evidence.targetMint} verified (${summary.mint.decimals} decimals) at slots ${summary.mint.accountSlot}/${summary.mint.supplySlot} via ${evidence.rpcUrlLabel}`,
  );
}

main();
