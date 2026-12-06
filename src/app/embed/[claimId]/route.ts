import { z } from "zod";

import { EVIDENCE_CSP } from "@/app/api/evidence/[claimId]/route";
import {
  EvidenceBundleResponseSchema,
  type ClaimPayload,
} from "@/lib/api/contracts";
import { composeClaimPayload } from "@/lib/api/claim-payload";
import { apiError } from "@/lib/api/respond";
import {
  PUBLIC_RATE_LIMIT_PER_MIN,
  rateLimit,
} from "@/lib/api/rate-limit";
import { apiDeps, type ApiDeps } from "@/lib/api/runtime";
import { formatAge } from "@/lib/format";
import { embedCardMarkup } from "@/components/embed/embed-card";
import { escapeHtml } from "@/components/embed/escape-html";
import type { WatchlistRow } from "@/lib/status";

// §11.1 GET /embed/{claimId} (plan Task 32, SPEC-FE §9): the claim card as a
// standalone, script-free document. This is a Route Handler, not a page — a
// page renders inside src/app/layout.tsx and Next injects hydration/flight
// `<script>` tags that can never satisfy the zero-script contract. The
// document renders fully formed with no animation and loads exactly two
// same-origin stylesheets: the generated token file and the per-edition
// brand vars. A claim renders only with its pinned bundle head (§9.3): the
// served bytes are the published artifact, so non-VERIFIED candidates and
// bundle-less claims fail closed to 404 rather than render partial evidence.
//
// The embed carries the live §3.5 state of the evidence for its RWA as a
// stale banner: when the newest evaluation is stale or found no claim, the
// last publication stays visible with its completion age (SPEC-FE §3).
// Because that banner is request-time state, the HTML is cached briefly —
// the numbers inside are still the immutable pinned values.

/** Short cache: the pinned values are immutable, the staleness age is not. */
const EMBED_CACHE_CONTROL = "public, max-age=60, must-revalidate";

/** The synthetic-data extension slot (Task 36): the one permitted extra
 * key on a stored bundle, validated with the FE contract it extends. */
const StoredBundleSchema = EvidenceBundleResponseSchema.extend({
  _meta: z
    .object({ synthetic: z.boolean(), label: z.string().optional() })
    .optional(),
});

/** The standalone document wrapper: doctype, charset, viewport, and the
 * two stylesheet links — nothing else (zero script, zero inline style). */
function embedDocument(input: {
  cardMarkup: string;
  dark: boolean;
  title: string;
  claimId: string;
}): string {
  return [
    "<!DOCTYPE html>",
    `<html lang="en"${input.dark ? ' class="dark"' : ""}>`,
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(input.title)}</title>`,
    '<link rel="stylesheet" href="/embed/tokens.css">',
    `<link rel="stylesheet" href="/embed/t/${encodeURIComponent(input.claimId)}">`,
    "</head>",
    '<body class="cf-embed-doc">',
    input.cardMarkup,
    "</body>",
    "</html>",
  ].join("");
}

/**
 * The stale banner text for the claim's RWA, or undefined while the newest
 * evaluation is live (verified or in flight): the banner covers only the
 * §3 cases — the newest evaluation is stale, found no claim, or is
 * missing. Other blocked reasons name an existing evaluation, not a
 * stale or missing one, so the last publication renders bare.
 */
function staleBanner(
  row: WatchlistRow | null,
  payload: ClaimPayload,
  now: string,
): string | undefined {
  const age = formatAge(payload.completedAt, now);
  const tail = `— this embed shows the last published claim, completed ${age}.`;
  if (row === null) {
    return `No current evaluation is available for ${payload.rwaName} ${tail}`;
  }
  if (row.status === "claim-detected" || row.status === "monitoring") {
    return undefined;
  }
  if (row.blockedReason === "STALE") {
    return `The newest evaluation for ${payload.rwaName} is stale ${tail}`;
  }
  if (row.status === "no-claim") {
    return `The newest evaluation for ${payload.rwaName} found no claim ${tail}`;
  }
  return undefined;
}

export async function GET(
  req: Request,
  ctx: { params: Promise<{ claimId: string }> },
  deps: ApiDeps = apiDeps(),
): Promise<Response> {
  const limited = rateLimit(req, { perMin: PUBLIC_RATE_LIMIT_PER_MIN });
  if (limited !== null) return limited;

  const { claimId } = await ctx.params;
  const claim = await deps.repos.claims.byId(claimId);
  if (claim === null || claim.status !== "VERIFIED") {
    return apiError("NOT_FOUND", `No embeddable claim exists for ${claimId}.`);
  }
  const row = await deps.repos.evidence.getByClaimId(claimId);
  if (row === null) {
    return apiError(
      "NOT_FOUND",
      `No pinned evidence bundle exists for ${claimId}.`,
    );
  }
  // Fail closed on malformed pinned bytes: render the contract-valid core
  // (with its validated `_meta` slot), never a partial document.
  const parsed = StoredBundleSchema.safeParse(row.bundleJson);
  if (!parsed.success) {
    return apiError(
      "SCHEMA_DRIFT",
      "the pinned evidence bundle violates its contract.",
    );
  }
  const { _meta: meta, ...bundle } = parsed.data;

  const [payload, watchlistRows] = await Promise.all([
    composeClaimPayload(deps.repos, claim),
    deps.repos.watchlist.all(),
  ]);
  const watchRow =
    watchlistRows.find((candidate) => candidate.rwaId === claim.canonicalId) ??
    null;

  // The only theming knob is light/dark via the shared token file
  // (SPEC-UIUX §11): `?theme=dark` puts the document in the dark theme.
  const dark = new URL(req.url).searchParams.get("theme") === "dark";

  const cardMarkup = embedCardMarkup({
    claim: payload,
    bundle,
    meta,
    staleBanner: staleBanner(watchRow, payload, new Date().toISOString()),
  });
  const html = embedDocument({
    cardMarkup,
    dark,
    title: `${payload.issuerName} · ClaimFlow`,
    claimId,
  });

  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": EMBED_CACHE_CONTROL,
      "content-security-policy": EVIDENCE_CSP,
    },
  });
}
