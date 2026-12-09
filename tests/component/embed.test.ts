import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";

import { GET as embedGET } from "@/app/embed/[claimId]/route";
import { GET as brandCssGET } from "@/app/embed/t/[claimId]/route";
import { EvidenceBundleResponseSchema } from "@/lib/api/contracts";
import type { ApiDeps } from "@/lib/api/runtime";
import { excessDivergence } from "@/lib/formula/score";
import { formatAge, formatBaseHour, formatPct, formatRobustScore } from "@/lib/format";
import { buildBrandCss, brandRamp, contrastRatio } from "@/lib/embed/theme";
import type { EvidenceBundleV1 } from "@/lib/evidence/bundle";
import {
  createRepos,
  type ClaimInsert,
  type Repos,
} from "@/lib/repositories/types";
import { buildEmbedTokensCss } from "../../scripts/build-embed-assets";
import { EMBED_PLAIN_HEADLINE, embedPlainStatus } from "@/lib/reader";

// The embed surfaces (plan Task 32, SPEC-FE §9/§11.1): `/embed/{claimId}` is
// a standalone script-free document — zero `<script>`, zero `style=`, zero
// `<style>`, exactly two same-origin stylesheets — and `/embed/t/{claimId}`
// serves the per-edition brand vars as text/css. Each handler runs against
// seeded memory repositories and a constructed Request, never a live
// service; the rate limiter is reset before every test so the shared
// in-process buckets cannot leak between cases.

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

const CLAIM_ID = "claim-embed-001";
const CANONICAL_ID = "wrapped-bitcoin";
const ISSUER_ID = "issuer-a";
const COHORT_HASH = "c0ffee1234567890abcdef";
const AS_OF = "2026-12-05T12:00:00.000Z";
const COMPLETED_AT = "2026-12-05T12:03:00.000Z";
const NOW = "2026-12-06T12:03:00.000Z";

function deps(repos: Repos): ApiDeps {
  return { repos, healthProbe: async () => {} };
}

function req(path: string): Request {
  return new Request(`http://localhost${path}`);
}

function ctx(claimId: string): { params: Promise<{ claimId: string }> } {
  return { params: Promise.resolve({ claimId }) };
}

const TARGET = ISSUER_ID;

/** The pinned bundle fixture: three issuers, five hourly buckets. */
function bundleFixture(
  over: Partial<EvidenceBundleV1> & Record<string, unknown> = {},
): EvidenceBundleV1 {
  return {
    schemaVersion: "1",
    bundleHash: "a".repeat(64),
    claim: {
      claimId: CLAIM_ID,
      formulaVersion: "v1.2.0",
      cohortHash: COHORT_HASH,
      baseHour: 14,
      asOf: AS_OF,
      completedAt: COMPLETED_AT,
      sign: "positive",
    },
    cohort: {
      canonicalId: CANONICAL_ID,
      targetIssuerId: TARGET,
      issuerTokenIds: [
        { coinId: "coin-a", issuerId: TARGET },
        { coinId: "coin-b", issuerId: "issuer-b" },
        { coinId: "coin-c", issuerId: "issuer-c" },
      ],
      exclusions: [],
    },
    buckets: {
      bucketMs: [0, 3_600_000, 7_200_000, 10_800_000, 14_400_000],
      prices: {
        [TARGET]: [100, 101, 102, 103, 104],
        "issuer-b": [50, 50.2, 50.4, 50.6, 50.8],
        "issuer-c": [80, 80.1, 80.3, 80.2, 80.5],
      },
    },
    computed: {
      currentDivergence: 0.0042,
      medianDivergence: 0.0002,
      mad: 0.0001,
      robustScore: 3.4,
      excessDivergence: excessDivergence(0.0042, 0.0002),
      persistence: [
        { snapshotAt: "2026-12-05T10:00:00.000Z", divergence: 0.004, sign: 1 },
        { snapshotAt: "2026-12-05T11:00:00.000Z", divergence: 0.0041, sign: 1 },
        { snapshotAt: AS_OF, divergence: 0.0042, sign: 1 },
      ],
    },
    sourceCalls: [
      {
        provider: "coingecko",
        endpoint: "GET /rwas/{id}/tickers",
        sanitizedParams: {},
        requestId: "req-1",
        fetchedAt: "2026-12-05T12:02:18.000Z",
        httpStatus: 200,
        responseHash: "b".repeat(64),
        cacheStatus: "LIVE",
        rateHeaders: null,
      },
    ],
    quoteCheck: {
      outUsdValue: 100,
      priceImpact: 0.0001,
      feeBps: 0,
      routePlanSummary: "1 hop",
      quoteFetchedAt: "2026-12-05T12:02:20.000Z",
      tolerance: 0.011,
      difference: -0.004,
    },
    mintCheck: {
      mint: "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU",
      ownerProgram: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
      decimals: 6,
      supplyRaw: "1000000000000",
      supplyUi: "1000000",
      accountSlot: 314159265,
      supplySlot: 314159266,
      status: "OK",
      rpcUrlLabel: "devnet",
    },
    corporateAction: [],
    ...over,
  } as EvidenceBundleV1;
}

function claimFixture(over: Partial<ClaimInsert> = {}): ClaimInsert {
  return {
    claimId: CLAIM_ID,
    canonicalId: CANONICAL_ID,
    issuerId: ISSUER_ID,
    formulaVersion: "v1.2.0",
    cohortHash: COHORT_HASH,
    baseHour: 14,
    asOf: AS_OF,
    completedAt: COMPLETED_AT,
    sign: "positive",
    currentDivergence: 0.0042,
    medianDivergence: 0.0002,
    mad: 0.0001,
    robustScore: 3.4,
    persistenceCount: 3,
    evidenceGrade: "A",
    status: "VERIFIED",
    counterarguments: [
      "Venue Xdex: converted_volume.usd 8210 USD is below the 10000 USD floor.",
    ],
    ...over,
  };
}

async function seed(
  repos: Repos,
  bundle = bundleFixture(),
  claim = claimFixture(),
): Promise<void> {
  void repos.issuers.put({
    id: ISSUER_ID,
    name: "Wrapper A",
    termsUrl: "https://example.com/terms/issuer-a",
    termsReviewStatus: "approved",
    reviewer: "reviewer",
    brandColor: "#2563eb",
    darkBrandColor: "#60a5fa",
  });
  void repos.cohorts.put({
    cohortHash: COHORT_HASH,
    canonicalId: CANONICAL_ID,
    issuerTokenIds: ["coin-a", "coin-b", "coin-c"],
    baseHour: 14,
    formulaVersion: "v1.2.0",
    createdAt: AS_OF,
    completeBucketCount: 5,
  });
  await repos.claims.insert(claim);
  await repos.evidence.put({
    claimId: CLAIM_ID,
    bundleJson: bundle,
    bundleHash: bundle.bundleHash,
    previousBundleHash: null,
    createdAt: COMPLETED_AT,
  });
  // The live state of the evidence for this RWA: a current verified claim —
  // no stale banner. The stale tests overwrite this row.
  await repos.watchlist.upsert({
    rwaId: CANONICAL_ID,
    slot: 1,
    status: "claim-detected",
    lastCycleAt: NOW,
  });
}

async function renderEmbed(
  repos: Repos,
  claimId = CLAIM_ID,
  search = "",
): Promise<Response> {
  return embedGET(req(`/embed/${claimId}${search}`), ctx(claimId), deps(repos));
}

beforeEach(() => {
  vi.setSystemTime(new Date(NOW));
  vi.resetAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("GET /embed/[claimId]", () => {
  it("handler output contains zero script tags", async () => {
    const repos = createRepos("memory");
    await seed(repos);
    const res = await renderEmbed(repos);
    expect(res.status).toBe(200);
    const html = await res.text();
    // Standalone document: no hydration, no flight data, no framework
    // scripts — a page.tsx under the root layout could never guarantee this.
    expect(html.toLowerCase()).not.toContain("<script");
    expect(html).not.toContain("__next_f");
  });

  it("zero style attributes and zero style elements", async () => {
    const repos = createRepos("memory");
    await seed(repos);
    const html = await (await renderEmbed(repos)).text();
    expect(html.toLowerCase()).not.toContain("style=");
    expect(html.toLowerCase()).not.toContain("<style");
  });

  it("standalone doctype charset and content type", async () => {
    const repos = createRepos("memory");
    await seed(repos);
    const res = await renderEmbed(repos);
    const html = await res.text();
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain('<meta charset="utf-8">');
    expect(res.headers.get("content-type")).toBe("text/html; charset=utf-8");
  });

  it("links exactly two stylesheets tokens and per edition brand", async () => {
    const repos = createRepos("memory");
    await seed(repos);
    const html = await (await renderEmbed(repos)).text();
    const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(
      (m) => m[1],
    );
    expect(links).toEqual(["/embed/tokens.css", `/embed/t/${CLAIM_ID}`]);
  });

  it("embed numbers string-match the bundle", async () => {
    const repos = createRepos("memory");
    await seed(repos);
    const html = await (await renderEmbed(repos)).text();
    const bundle = EvidenceBundleResponseSchema.parse(bundleFixture());
    // Timestamps render verbatim from the pinned bytes.
    expect(html).toContain(bundle.claim.asOf);
    expect(html).toContain(bundle.claim.completedAt);
    // Numbers render through the shared formatters applied to the bundle's
    // own computed fields — the card never shows a value the pinned bundle
    // does not carry.
    expect(html).toContain(formatPct(bundle.computed.currentDivergence));
    expect(html).toContain(formatPct(bundle.computed.excessDivergence));
    expect(html).toContain(formatRobustScore(bundle.computed.robustScore));
    // The RWA renders under the bundle's canonical id (no cached display
    // name is seeded), and the chart names the bundle's target issuer.
    expect(html).toContain(bundle.cohort.canonicalId);
    expect(html).toContain(bundle.cohort.targetIssuerId);
    // The plain headline and status line open the card, and the claim
    // sentence stays the card's first heading.
    expect(html).toContain('data-testid="embed-headline"');
    expect(html).toContain(EMBED_PLAIN_HEADLINE);
    expect(html).toContain('data-testid="embed-status-line"');
    expect(html).toContain(embedPlainStatus(claimFixture()));
    const cardStart = html.indexOf('data-testid="embed-card"');
    const headlineIdx = html.indexOf('data-testid="embed-headline"');
    const statusIdx = html.indexOf('data-testid="embed-status-line"');
    const sentenceIdx = html.indexOf('data-testid="embed-claim-sentence"');
    expect(headlineIdx).toBeGreaterThan(cardStart);
    expect(statusIdx).toBeGreaterThan(headlineIdx);
    expect(sentenceIdx).toBeGreaterThan(statusIdx);
    const card = html.slice(cardStart);
    const sentenceIdx2 = card.indexOf('data-testid="embed-claim-sentence"');
    const sentence = card.slice(sentenceIdx2);
    expect(sentence).toContain("Wrapper A");
    expect(sentence.indexOf("<h1")).toBeLessThan(
      sentence.indexOf("Wrapper A"),
    );
    // The sentence stays first: its index precedes every other section.
    for (const section of [
      'class="cf-embed__stats"',
      'class="cf-embed__figure"',
      'aria-label="Claim context"',
      'aria-label="Independent verification"',
      'data-testid="embed-tech-link"',
      'aria-label="Counterarguments"',
      'data-testid="embed-attribution"',
    ]) {
      const idx = card.indexOf(section);
      expect(idx, `${section} before the sentence`).toBeGreaterThan(
        sentenceIdx2,
      );
    }
    // The context row renders the formatted base hour, not the raw pin — the
    // seed's plain-hour 14 keeps today's bytes.
    expect(html).toContain(formatBaseHour(bundle.claim.baseHour));
  });

  it("technical fields become a link-out to the evidence page", async () => {
    const repos = createRepos("memory");
    await seed(repos);
    const html = await (await renderEmbed(repos)).text();
    expect(html).toContain('data-testid="embed-tech-link"');
    expect(html).toContain(`href="/evidence/${CLAIM_ID}"`);
    // Link-out opens a new tab: navigating the iframe itself would hit the
    // app CSP's frame-ancestors 'none' and destroy the embed.
    expect(html).toContain('target="_blank"');
    // No disclosure inside the iframe: the formula version, cohort hash,
    // and RPC slot bytes must not render anywhere in the document.
    expect(html).not.toContain("v1.2.0");
    expect(html).not.toContain(COHORT_HASH.slice(0, 8));
    expect(html).not.toContain("314159265");
  });

  it("base hour renders the human UTC hour for an epoch-ms pin, never the raw number", async () => {
    const repos = createRepos("memory");
    const claim = claimFixture({ baseHour: 1796709600000 });
    await seed(
      repos,
      bundleFixture({ claim: { ...bundleFixture().claim, baseHour: 1796709600000 } }),
      claim,
    );
    const html = await (await renderEmbed(repos)).text();
    expect(html).toContain("2026-12-08 06:00 UTC");
    expect(html).not.toContain("1796709600000");
  });

  it("payload stays under 50kb", async () => {
    const repos = createRepos("memory");
    await seed(repos);
    const html = await (await renderEmbed(repos)).text();
    expect(html.length).toBeLessThan(51_200);
  });

  it("attribution and evidence link are present", async () => {
    const repos = createRepos("memory");
    await seed(repos);
    const html = await (await renderEmbed(repos)).text();
    expect(html).toContain("Data powered by CoinGecko");
    expect(html).toContain('src="/brand/coingecko-mark.svg"');
    expect(html).toContain(`href="/evidence/${CLAIM_ID}"`);
  });

  it("stale banner shows age when newest evaluation is stale", async () => {
    const repos = createRepos("memory");
    await seed(repos);
    await repos.watchlist.setStatus(CANONICAL_ID, "blocked", "STALE", NOW);
    const html = await (await renderEmbed(repos)).text();
    expect(html).toContain('data-testid="embed-stale-banner"');
    expect(html).toContain("is stale");
    // Visible age: exactly one day elapsed against the frozen clock.
    expect(html).toContain(formatAge(COMPLETED_AT, NOW));
  });

  it("stale banner shows when the newest evaluation found no claim", async () => {
    const repos = createRepos("memory");
    await seed(repos);
    await repos.watchlist.setStatus(CANONICAL_ID, "no-claim", undefined, NOW);
    const html = await (await renderEmbed(repos)).text();
    expect(html).toContain('data-testid="embed-stale-banner"');
    expect(html).toContain("found no claim");
    expect(html).toContain(formatAge(COMPLETED_AT, NOW));
  });

  it("no stale banner while the newest evaluation is live", async () => {
    const repos = createRepos("memory");
    await seed(repos);
    const html = await (await renderEmbed(repos)).text();
    expect(html).not.toContain("embed-stale-banner");
  });

  it("synthetic watermark renders for synthetic bundles", async () => {
    const repos = createRepos("memory");
    const label = "synthetic demonstration data — never observed market data";
    await seed(repos, bundleFixture({ _meta: { synthetic: true, label } }));
    const html = await (await renderEmbed(repos)).text();
    expect(html).toContain('data-testid="embed-watermark"');
    expect(html).toContain(label);
  });

  it("no watermark for ordinary bundles", async () => {
    const repos = createRepos("memory");
    await seed(repos);
    const html = await (await renderEmbed(repos)).text();
    expect(html).not.toContain("embed-watermark");
  });

  it("omits the chart entirely when the bucket series is incomplete", async () => {
    const repos = createRepos("memory");
    const bundle = bundleFixture();
    bundle.buckets.prices["issuer-b"] = [50, 50.2]; // gap mid-series
    await seed(repos, bundle);
    const html = await (await renderEmbed(repos)).text();
    // A missing value never becomes zero: no fabricated line, no figure.
    expect(html).not.toContain("<svg");
  });

  it("fails closed with 404 for an unknown claim", async () => {
    const repos = createRepos("memory");
    await seed(repos);
    const res = await renderEmbed(repos, "claim-missing");
    expect(res.status).toBe(404);
  });

  it("fails closed with 404 for a claim without a pinned bundle", async () => {
    const repos = createRepos("memory");
    await repos.claims.insert(claimFixture());
    const res = await renderEmbed(repos);
    expect(res.status).toBe(404);
  });

  it("no animation or transition anywhere in the document", async () => {
    const repos = createRepos("memory");
    await seed(repos);
    const html = await (await renderEmbed(repos)).text();
    expect(html).not.toMatch(/animate|transition/i);
  });
});

describe("GET /embed/t/[claimId]", () => {
  it("serves the per-edition brand ramp as text/css", async () => {
    const repos = createRepos("memory");
    await seed(repos);
    const res = await brandCssGET(
      req(`/embed/t/${CLAIM_ID}`),
      ctx(CLAIM_ID),
      deps(repos),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/css; charset=utf-8");
    const css = await res.text();
    const light = brandRamp("#2563eb");
    const dark = brandRamp("#60a5fa");
    expect(css).toContain(":root .cf-embed {");
    expect(css).toContain(".dark .cf-embed {");
    expect(css).toContain(`--primary: ${light.primary}`);
    expect(css).toContain(`--primary-emphasis: ${light.primaryEmphasis}`);
    expect(css).toContain(`--primary-subtle: ${light.primarySubtle}`);
    expect(css).toContain(`--primary-text: ${light.primaryText}`);
    expect(css).toContain(`--primary: ${dark.primary}`);
  });

  it("emits no brand overrides when the issuer stores no colors", async () => {
    const repos = createRepos("memory");
    await seed(repos);
    // Overwrite the issuer with no stored brand colors.
    await repos.issuers.put({
      id: ISSUER_ID,
      name: "Wrapper A",
      termsUrl: "https://example.com/terms/issuer-a",
      termsReviewStatus: "approved",
      reviewer: "reviewer",
    });
    const res = await brandCssGET(
      req(`/embed/t/${CLAIM_ID}`),
      ctx(CLAIM_ID),
      deps(repos),
    );
    const css = await res.text();
    // Fallback to the token --primary by absence: no var declarations.
    expect(css).not.toContain("--primary:");
    expect(css).toContain(".cf-embed");
  });

  it("fails closed with 404 for an unknown claim", async () => {
    const repos = createRepos("memory");
    await seed(repos);
    const res = await brandCssGET(
      req("/embed/t/claim-missing"),
      ctx("claim-missing"),
      deps(repos),
    );
    expect(res.status).toBe(404);
  });
});

describe("brandRamp", () => {
  it("brand ramp picks readable primary text", () => {
    expect(brandRamp("#ffffff").primaryText).toBe("#000000");
    expect(brandRamp("#000000").primaryText).toBe("#ffffff");
    // A mid color keeps at least 4.5:1 with whichever text it picks.
    const mid = brandRamp("#757575");
    expect(contrastRatio(mid.primaryText, mid.primary)).toBeGreaterThanOrEqual(
      4.5,
    );
    // A hostile saturated mid-tone still lands at or above 4.5:1.
    const hostile = brandRamp("#7f6000");
    expect(
      contrastRatio(hostile.primaryText, hostile.primary),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it("normalizes hex and validates", () => {
    expect(brandRamp("#abc").primary).toBe("#aabbcc");
    expect(brandRamp(" #AbCdEf ").primary).toBe("#abcdef");
    expect(() => brandRamp("blue")).toThrow(RangeError);
    expect(() => brandRamp("#12345")).toThrow(RangeError);
  });

  it("is deterministic and produces the full quad", () => {
    const a = brandRamp("#2563eb");
    const b = brandRamp("#2563eb");
    expect(a).toEqual(b);
    expect(a.primary).toBe("#2563eb");
    expect(a.primaryEmphasis).not.toBe(a.primary);
    expect(a.primarySubtle).not.toBe(a.primary);
  });
});

describe("buildBrandCss", () => {
  it("scopes overrides per theme and falls back by absence", () => {
    const css = buildBrandCss(brandRamp("#2563eb"), brandRamp("#60a5fa"));
    expect(css).toContain(":root .cf-embed {");
    expect(css).toContain(".dark .cf-embed {");
    const fallback = buildBrandCss(null, null);
    expect(fallback).not.toContain("--primary:");
    expect(fallback).toContain(".cf-embed");
  });
});

describe("buildEmbedTokensCss", () => {
  const source = readFileSync(join(repoRoot, "styles/tokens.css"), "utf8");
  const generated = buildEmbedTokensCss(source);

  it("scopes every token under .cf-embed for both themes", () => {
    expect(generated).toContain(".cf-embed {");
    expect(generated).toContain(".dark .cf-embed {");
    for (const token of [
      "--background",
      "--foreground",
      "--foreground-emphasis",
      "--border-subtle",
      "--primary",
      "--primary-emphasis",
      "--primary-subtle",
      "--primary-text",
      "--chart-1",
      "--font-display-embed",
    ]) {
      expect(generated, `missing ${token}`).toContain(`${token}:`);
    }
  });

  it("ships no font-face and no tailwind block", () => {
    expect(generated).not.toMatch(/@font-face/);
    expect(generated).not.toMatch(/@theme/);
  });

  it("styles every class the embed card ships", () => {
    for (const cls of [
      "cf-embed-doc",
      "cf-embed",
      "cf-embed__sentence",
      "cf-embed__banner",
      "cf-embed__stats",
      "cf-embed__figure",
      "cf-embed__chart-line",
      "cf-embed__chart-baseline",
      "cf-embed__context",
      "cf-embed__verification",
      "cf-embed__counter",
      "cf-embed__footer",
      "cf-embed__evidence-link",
      "cf-embed__attribution",
      "cf-embed__watermark",
      "cf-embed__pill",
      "cf-embed__grade",
    ]) {
      expect(generated, `no rule for .${cls}`).toContain(`.${cls}`);
    }
  });

  it("committed public/embed/tokens.css matches the generator", () => {
    const committed = readFileSync(
      join(repoRoot, "public/embed/tokens.css"),
      "utf8",
    );
    expect(committed).toBe(generated);
  });
});
