import type { Metadata } from "next";

import { EvidenceInspector } from "@/components/evidence/inspector";
import { apiFetch } from "@/lib/api/client";
import { EvidenceBundleResponseSchema } from "@/lib/api/contracts";

// The evidence inspector route (SPEC-FE §94): `/evidence/{claimId}` — the
// pinned bundle rendered as a readable document. The sibling
// `/evidence/{claimId}.json` URL is middleware-rewritten onto the §11.1 API
// route and serves the hash-addressed bytes themselves; this page fetches
// the same bundle through the validated FE contract and fails closed to a
// designed state when it cannot be served. One head per claim: the page
// never mutates what publication pinned.

export async function generateMetadata({
  params,
}: {
  params: Promise<{ claimId: string }>;
}): Promise<Metadata> {
  const { claimId } = await params;
  // SPEC-FE §2 (plan Task 42): the evidence page carries the canonical
  // social-sharing URL of the publication it evidences — same value the
  // publish pipeline pins for the claim.
  return {
    title: `Evidence ${claimId} · ClaimFlow`,
    alternates: { canonical: `/evidence/${claimId}` },
    openGraph: { url: `/evidence/${claimId}` },
  };
}

export default async function EvidencePage({
  params,
}: {
  params: Promise<{ claimId: string }>;
}) {
  const { claimId } = await params;
  const bundle = await apiFetch(
    `/api/evidence/${claimId}`,
    EvidenceBundleResponseSchema,
  ).catch(() => null);

  return <EvidenceInspector claimId={claimId} bundle={bundle} />;
}
