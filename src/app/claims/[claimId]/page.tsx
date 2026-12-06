import type { Metadata } from "next";
import Link from "next/link";

import { ClaimResponseSchema } from "@/lib/api/contracts";
import { apiFetch } from "@/lib/api/client";
import { ClaimCard } from "@/components/claim-card/claim-card";
import { CoinGeckoAttribution } from "@/components/attribution/coingecko-attribution";
import { EmptyScreen } from "@/components/states/empty-screen";
import { StatusState } from "@/components/states/status-state";

// The canonical claim page (SPEC-FE §2): the claim card alone — the §11.6
// signature reveal lives on the card. Any non-`VERIFIED` status renders its
// failure-gallery state instead of a card (§4 screen inventory), and an
// unreachable claim fails closed to a designed state, never a 500.

export async function generateMetadata({
  params,
}: {
  params: Promise<{ claimId: string }>;
}): Promise<Metadata> {
  const { claimId } = await params;
  return { title: `Claim ${claimId} · ClaimFlow` };
}

export default async function ClaimPage({
  params,
}: {
  params: Promise<{ claimId: string }>;
}) {
  const { claimId } = await params;
  const claim = await apiFetch(`/api/claims/${claimId}`, ClaimResponseSchema).catch(
    () => null,
  );

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      {claim === null ? (
        <>
          <h1 className="font-display text-2xl text-foreground-emphasis">
            Claim {claimId}
          </h1>
          <div className="mt-6">
            <EmptyScreen
              title="Claim unavailable"
              body={`The claim ${claimId} could not be served. ClaimFlow fails closed: rather than render partial evidence, this page stays down until the claim responds.`}
              cta={
                <Link
                  href="/methodology"
                  className="rounded-lg border border-border-subtle px-3 py-1.5 text-sm text-foreground transition-colors hover:border-border-emphasis hover:bg-muted"
                >
                  Read the methodology
                </Link>
              }
            />
          </div>
        </>
      ) : claim.status !== "VERIFIED" ? (
        <>
          <h1 className="font-display text-2xl text-foreground-emphasis">
            Claim {claim.claimId}
          </h1>
          <div className="mt-6">
            <StatusState status={claim.status} />
          </div>
        </>
      ) : (
        <ClaimCard claim={claim} />
      )}

      <footer className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border-subtle pt-4">
        <CoinGeckoAttribution />
        <Link
          href="/methodology"
          className="text-xs text-foreground-subtle underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          Methodology
        </Link>
      </footer>
    </main>
  );
}
