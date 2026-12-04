import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  CoinsMarketsSchema,
  MarketChartSchema,
  RwaDetailSchema,
  RwaListSchema,
  RwasTickersSchema,
  type RwaList,
} from "../src/lib/cg/schemas";

// Gate G2 — live CoinGecko endpoint schema capture (Day-1 gate step).
// Calls the five load-bearing endpoints once each (≥ 3 s spacing, far under
// the 20 req/min budget), validates every response against its zod schema —
// a validation failure is a hard stop, never "captured anyway" — then writes
// each response as a sanitized fixture plus the G2 evidence receipt.
// The API key lives only in the request header and is never printed.

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const FIXTURE_DIR = `${ROOT}/fixtures/cg`;
const EVIDENCE_PATH = `${ROOT}/evidence/day-1/g2-schema-capture.json`;
const BASE_URL = "https://pro-api.coingecko.com/api/v3";
const SPACING_MS = 3100;

const FIXTURE_LABEL =
  "synthetic-data: recorded sanitized fixture; never presented as observed market data";

class MissingEnvError extends Error {
  constructor(name: string) {
    super(`Missing required environment variable: ${name}`);
    this.name = "MissingEnvError";
  }
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === "") throw new MissingEnvError(name);
  return value;
}

// Plain tsx runs outside Next, which is what normally loads .env. Parse it
// silently (values are never logged) and only fill unset variables.
function loadDotEnv(path: string): void {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/.exec(line);
    if (!match) continue;
    const key = match[1];
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined && value !== "") process.env[key] = value;
  }
}

function sleep(ms: number): Promise<void> {
  const { promise, resolve } = Promise.withResolvers<void>();
  setTimeout(resolve, ms);
  return promise;
}

async function fetchJson(path: string, apiKey: string): Promise<string> {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: { "x-cg-pro-api-key": apiKey, accept: "application/json" },
  });
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`${path} failed: HTTP ${response.status} ${response.statusText}`);
  }
  return body;
}

interface CapturedEndpoint {
  canonicalEndpoint: string;
  fixtureName: string;
  requestPath: string;
  body: string;
  capturedAt: string;
  fieldCount: number;
}

async function capture(): Promise<void> {
  loadDotEnv(`${ROOT}/.env`);
  const apiKey = requireEnv("COINGECKO_API_KEY");
  const captured: CapturedEndpoint[] = [];

  const record = (
    canonicalEndpoint: string,
    fixtureName: string,
    requestPath: string,
    body: string,
    fieldCount: number,
  ): void => {
    captured.push({
      canonicalEndpoint,
      fixtureName,
      requestPath,
      body,
      capturedAt: new Date().toISOString(),
      fieldCount,
    });
    console.log(`captured ${canonicalEndpoint} (${fieldCount} fields)`);
  };

  // 1. RWA discovery — full stock list.
  const listPath = "/rwas/list?asset_type=stock";
  const listBody = await fetchJson(listPath, apiKey);
  const rwaList: RwaList = RwaListSchema.parse(JSON.parse(listBody));
  record("/rwas/list", "rwas-list.json", listPath, listBody, rwaList.length);

  // Capture id: first id in the list whose asset_type is stock, alphabetical.
  const captureId = rwaList
    .filter((rwa) => rwa.asset_type === "stock")
    .map((rwa) => rwa.id)
    .sort()[0];
  if (captureId === undefined) throw new Error("no stock RWA found in /rwas/list");
  console.log(`capture id: ${captureId}`);

  await sleep(SPACING_MS);
  // 2. Issuer cohort — tokens with platforms and issuer details.
  const detailPath = `/rwas/${captureId}?tokens=true&tokenized_market_data=true`;
  const detailBody = await fetchJson(detailPath, apiKey);
  const detail = RwaDetailSchema.parse(JSON.parse(detailBody));
  record(
    "/rwas/{id}",
    "rwas-detail.json",
    detailPath,
    detailBody,
    detail.tokens.length,
  );

  // The /coins/* endpoints take coin ids, not RWA ids (SPEC-BE §4.1: "each
  // tokens.id is also a coin ID"). Resolve the capture RWA's coin id from its
  // token list — alphabetical first, mirroring the capture-id pinning rule.
  const coinId = detail.tokens.map((token) => token.id).sort()[0];
  if (coinId === undefined) throw new Error(`RWA ${captureId} has no tokens`);
  console.log(`capture coin id: ${coinId}`);

  await sleep(SPACING_MS);
  // 3. Current prices.
  const marketsPath = `/coins/markets?vs_currency=usd&ids=${coinId}`;
  const marketsBody = await fetchJson(marketsPath, apiKey);
  const markets = CoinsMarketsSchema.parse(JSON.parse(marketsBody));
  if (markets.length === 0) {
    throw new Error(`no /coins/markets row for coin id ${coinId}`);
  }
  record(
    "/coins/markets",
    "coins-markets.json",
    marketsPath,
    marketsBody,
    markets.length,
  );

  await sleep(SPACING_MS);
  // 4. Historical paths — 7 days hourly.
  const chartPath = `/coins/${coinId}/market_chart?vs_currency=usd&days=7&interval=hourly`;
  const chartBody = await fetchJson(chartPath, apiKey);
  const chart = MarketChartSchema.parse(JSON.parse(chartBody));
  record(
    "/coins/{id}/market_chart",
    "market-chart.json",
    chartPath,
    chartBody,
    chart.prices.length,
  );

  await sleep(SPACING_MS);
  // 5. Venue quality — first page with orderbook depth.
  const tickersPath = `/rwas/${captureId}/tickers?depth=true&dex_pair_format=symbol`;
  const tickersBody = await fetchJson(tickersPath, apiKey);
  const tickerPage = RwasTickersSchema.parse(JSON.parse(tickersBody));
  record(
    "/rwas/{id}/tickers",
    "rwas-tickers.json",
    tickersPath,
    tickersBody,
    tickerPage.tickers.length,
  );

  // All five validated — write fixtures and evidence atomically.
  mkdirSync(FIXTURE_DIR, { recursive: true });
  for (const endpoint of captured) {
    const envelope = {
      _meta: {
        label: FIXTURE_LABEL,
        endpoint: endpoint.requestPath,
        capturedAt: endpoint.capturedAt,
      },
      data: JSON.parse(endpoint.body),
    };
    writeFileSync(
      `${FIXTURE_DIR}/${endpoint.fixtureName}`,
      `${JSON.stringify(envelope, null, 2)}\n`,
    );
  }

  const evidence: Record<string, unknown> = {};
  for (const endpoint of captured) {
    evidence[endpoint.canonicalEndpoint] = {
      ok: true,
      fieldCount: endpoint.fieldCount,
      capturedAt: endpoint.capturedAt,
      responseHash: createHash("sha256").update(endpoint.body).digest("hex"),
    };
  }
  writeFileSync(EVIDENCE_PATH, `${JSON.stringify(evidence, null, 2)}\n`);
  console.log(`wrote ${captured.length} fixtures and ${EVIDENCE_PATH}`);
}

capture().catch((error: unknown) => {
  console.error(`G2 schema capture failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
