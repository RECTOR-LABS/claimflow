import Link from "next/link";

import { WatchlistResponseSchema } from "@/lib/api/contracts";
import { apiFetch } from "@/lib/api/client";
import { CoinGeckoAttribution } from "@/components/attribution/coingecko-attribution";
import { EmptyScreen } from "@/components/states/empty-screen";
import { WatchlistRow } from "@/components/watchlist/watchlist-row";
import { summarizeWatchlist } from "@/lib/reader";

// The watchlist front door (SPEC-UIUX §4, dark-field register per design.md):
// the K = 3 "state of the evidence" rows, the one-sentence watchlist summary
// line, and attribution — one screen deep, every row a designed state, with
// the technical §9.2 codes tucked into per-row disclosures. The call budget
// lives on /methodology. Fail closed to the labeled
// unavailable state, never a 500 or a partial render. Glass panels float on
// the near-black field; status and emphasis arrive as accent glow, never as
// color alone (enum text + icon carry the state).

export default async function WatchlistPage() {
  const data = await apiFetch("/api/watchlist", WatchlistResponseSchema).catch(
    () => null,
  );
  const rows = data === null ? [] : [...data.rows].sort((a, b) => a.slot - b.slot);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="accent-wash motion-safe:animate-fade-in-up">
        <h1 className="font-display text-2xl text-foreground-emphasis">
          ClaimFlow
        </h1>
        <p className="mt-1 text-sm text-foreground-subtle">
          Weekly, evidence-grade divergence research for real-world-asset
          corridors: one formula, frozen cohorts, every failure named.
        </p>
      </header>

      <section className="mt-8">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-lg text-foreground-emphasis">
            State of the evidence
          </h2>
          <p className="text-xs text-foreground-muted">K = 3 members, one row each</p>
        </div>
        {rows.length > 0 ? (
          <p data-testid="watchlist-summary" className="mt-2 text-sm text-foreground">
            {summarizeWatchlist(rows)}
          </p>
        ) : null}
        {rows.length === 0 ? (
          <div className="mt-3">
            <EmptyScreen
              title={
                data === null
                  ? "Watchlist unavailable"
                  : "No watchlist members ratified yet"
              }
              body={
                data === null
                  ? "The watchlist service could not be reached. ClaimFlow fails closed — rather than render partial evidence, the rows are withheld until the service responds."
                  : "The editor has not ratified the K = 3 watchlist set. The Day-1 gate checklist lives in the workspace; no evidence is presented before ratification."
              }
              cta={
                <Link
                  href="/methodology"
                  className="glass-panel rounded-lg px-3 py-1.5 text-sm text-foreground transition-colors hover:bg-glass-bg-raised hover:ring-4 hover:ring-border-subtle focus-visible:border-border-emphasis focus-visible:glow-accent"
                >
                  Read the methodology
                </Link>
              }
            />
          </div>
        ) : (
          <ol className="glass-panel mt-3 divide-y divide-glass-border rounded-2xl">
            {rows.map((row) => (
              <WatchlistRow key={`${row.slot}-${row.rwaId}`} row={row} />
            ))}
          </ol>
        )}
      </section>

      <section className="mt-6">
        <h2 className="font-display text-lg text-foreground-emphasis">
          Demo recording
        </h2>
        <p className="mt-1 text-xs text-foreground-muted">2:51</p>
        <video
          className="glass-panel mt-3 aspect-video w-full rounded-2xl"
          src="https://zbflo2nkteyqpkj1.public.blob.vercel-storage.com/demo/claimflow-demo.mp4"
          poster="/demo/claimflow-demo-poster.png"
          controls
          preload="metadata"
        />
      </section>

      <footer className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-glass-border pt-4">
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
