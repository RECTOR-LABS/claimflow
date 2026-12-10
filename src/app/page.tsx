import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Check } from "lucide-react";

import { WatchlistResponseSchema } from "@/lib/api/contracts";
import { apiFetch } from "@/lib/api/client";
import { CoinGeckoAttribution } from "@/components/attribution/coingecko-attribution";
import { EmptyScreen } from "@/components/states/empty-screen";
import { WatchlistRow } from "@/components/watchlist/watchlist-row";
import { summarizeWatchlist } from "@/lib/reader";

export default async function WatchlistPage() {
  const data = await apiFetch("/api/watchlist", WatchlistResponseSchema).catch(
    () => null,
  );
  const rows = data === null ? [] : [...data.rows].sort((a, b) => a.slot - b.slot);

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <nav
          aria-label="Main navigation"
          className="flex h-[4.5rem] items-center justify-between border-b border-glass-border"
        >
          <Link href="/" className="flex items-center gap-3 rounded-md focus-visible:glow-accent">
            <h1 className="font-display text-lg font-semibold tracking-tight text-foreground-emphasis">
              ClaimFlow
            </h1>
            <span className="hidden border-l border-glass-border pl-3 text-xs text-foreground-muted sm:inline">
              Independent RWA research
            </span>
          </Link>
          <Link
            href="/methodology"
            className="group inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-foreground-subtle transition-colors hover:text-foreground focus-visible:glow-accent"
          >
            Methodology
            <ArrowUpRight
              aria-hidden="true"
              className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </Link>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-12 sm:px-6 lg:px-8">
        <section className="grid gap-5 border-b border-glass-border py-6 sm:py-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(17rem,0.6fr)] lg:items-end lg:gap-12 lg:py-4">
          <div className="motion-safe:animate-fade-in-up">
            <p className="mb-4 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-primary-emphasis">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-primary glow-accent" />
              Evidence-led market research
            </p>
              <h2 className="max-w-3xl font-display text-balance text-3xl font-medium leading-tight tracking-[-0.04em] text-foreground-emphasis sm:text-5xl lg:text-5xl">
                The evidence comes first.
              </h2>
            <p className="mt-4 max-w-2xl text-pretty text-base leading-relaxed text-foreground-subtle sm:text-lg">
              Weekly, evidence-grade divergence research for real-world-asset
              corridors: one formula, frozen cohorts, every failure named.
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-4">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-foreground-muted">
              The research standard
            </p>
            <ul className="mt-3 flex flex-col gap-2">
              <li className="flex items-center gap-3 text-sm text-foreground">
                <Check aria-hidden="true" className="size-4 shrink-0 text-primary-emphasis" />
                One consistent measurement formula
              </li>
              <li className="flex items-center gap-3 text-sm text-foreground">
                <Check aria-hidden="true" className="size-4 shrink-0 text-primary-emphasis" />
                Cohorts frozen before evaluation
              </li>
              <li className="flex items-center gap-3 text-sm text-foreground">
                <Check aria-hidden="true" className="size-4 shrink-0 text-primary-emphasis" />
                Every publication gate disclosed
              </li>
            </ul>
          </div>
        </section>

        <section aria-labelledby="evidence-heading" className="pt-6 sm:pt-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-foreground-muted">
                The live watchlist
              </p>
              <h2
                id="evidence-heading"
                className="mt-2 font-display text-2xl font-medium tracking-tight text-foreground-emphasis sm:text-3xl"
              >
                State of the evidence
              </h2>
            </div>
            <p className="text-sm text-foreground-muted">
              Each member assessed on its own evidence.
            </p>
          </div>

          {rows.length > 0 ? (
            <div className="glass-panel mt-3 rounded-2xl px-4 py-2 sm:px-5">
              <p
                data-testid="watchlist-summary"
                className="max-w-4xl text-pretty text-base leading-relaxed text-foreground-emphasis sm:text-lg"
              >
                {summarizeWatchlist(rows)}
              </p>
            </div>
          ) : null}

          {rows.length === 0 ? (
            <div className="mt-5">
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
                    className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-text transition-colors hover:bg-primary-emphasis focus-visible:glow-accent"
                  >
                    Read the methodology
                    <ArrowUpRight aria-hidden="true" className="size-4" />
                  </Link>
                }
              />
            </div>
          ) : (
            <ol className="glass-panel mt-5 divide-y divide-glass-border overflow-hidden rounded-2xl">
              {rows.map((row) => (
                <WatchlistRow key={`${row.slot}-${row.rwaId}`} row={row} />
              ))}
            </ol>
          )}
        </section>

        <section aria-labelledby="demo-heading" className="mt-12 sm:mt-16">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-foreground-muted">
                See the process
              </p>
              <h2
                id="demo-heading"
                className="mt-2 font-display text-xl font-medium tracking-tight text-foreground-emphasis sm:text-2xl"
              >
                From evidence to edition
              </h2>
            </div>
            <span className="rounded-md border border-glass-border px-2.5 py-1 font-mono text-xs tabular-nums text-foreground-subtle">
              2:51
            </span>
          </div>
          <video
            className="glass-panel aspect-video w-full rounded-2xl bg-muted object-cover"
            src="https://zbflo2nkteyqpkj1.public.blob.vercel-storage.com/demo/claimflow-demo.mp4"
            poster="/demo/claimflow-demo-poster.png"
            controls
            preload="metadata"
            aria-label="ClaimFlow research walkthrough"
          />
        </section>

        <footer className="mt-10 flex flex-col gap-4 border-t border-glass-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <CoinGeckoAttribution />
            <Link
              href="/methodology"
              className="text-xs text-foreground-subtle underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              Methodology
            </Link>
          </div>
          <p className="flex items-center gap-2 text-xs text-foreground-muted">
            Research you can inspect
            <ArrowDownRight aria-hidden="true" className="size-3.5" />
          </p>
        </footer>
      </main>
    </div>
  );
}
