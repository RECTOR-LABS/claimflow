import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Coins,
  FileText,
  Link2,
  Newspaper,
  Scale,
} from "lucide-react";

import {
  EvidenceBundleResponseSchema,
  KeyUsageResponseSchema,
  WatchlistResponseSchema,
} from "@/lib/api/contracts";
import { apiFetch } from "@/lib/api/client";
import { CoinGeckoAttribution } from "@/components/attribution/coingecko-attribution";
import { GateMachine } from "@/components/landing/gate-machine";
import { ReproducePanel } from "@/components/landing/reproduce-panel";
import { TelemetryStrip } from "@/components/landing/telemetry-strip";
import { EmptyScreen } from "@/components/states/empty-screen";
import { WatchlistRow } from "@/components/watchlist/watchlist-row";
import { Button } from "@/components/ui/button";
import { summarizeWatchlist } from "@/lib/reader";

// The product landing (reader-first register, dark-field design.md): what
// ClaimFlow is, the machinery demonstrated — the pinned seed claim
// recomputed by the repo's independent verifier and rendered value by
// value — then the artifacts, the gate state machine, and the live
// watchlist state (the §4 rows embedded verbatim: same data flow, same
// fail-closed states, same testids). Every section links to a page that
// renders; demo artifacts stay labeled synthetic; never a claim the
// pipeline has not computed.

const ARTIFACTS = [
  {
    icon: FileText,
    title: "The claim card",
    body: "One deterministic sentence, its computed stats, the formula version, and a counterargument — every number string-matches computed JSON.",
    href: "/claims/seed-demo-001",
    label: "Read the demo claim",
  },
  {
    icon: Newspaper,
    title: "The weekly note",
    body: "The edition carries the claim sentence verbatim plus the divergence paragraph — or an honest no-claim with the exact rejection reason.",
    href: "/editions/2026-12-07",
    label: "Read the latest edition",
  },
  {
    icon: Scale,
    title: "The counterargument",
    body: "Every claim card argues against itself — what would make this divergence benign — so a stranger reads both sides before citing it.",
    href: "/claims/seed-demo-001",
    label: "See it on the card",
  },
  {
    icon: Link2,
    title: "The evidence bundle",
    body: "Hash-pinned and reproducible: cohort, peer paths, quote check, and Solana mint/supply/slot records, exported as verifiable JSON.",
    href: "/evidence/seed-demo-001",
    label: "Inspect the bundle",
  },
] as const;

const GATES = [
  {
    title: "Divergence, large",
    body: "The target's return path diverges from the leave-one-out median of its issuer cohort by at least 25 basis points.",
  },
  {
    title: "Divergence, unusual",
    body: "A robust score of |z| ≥ 3 against the target's own trailing median/MAD pattern — not noise it exhibits every week.",
  },
  {
    title: "Persistent",
    body: "Three consecutive same-sign snapshots measured over one frozen cohort hash — the same cohort, so the comparison cannot drift.",
  },
  {
    title: "Independently verified",
    body: "Fresh venues, a quote-only $100 Jupiter check, and Solana RPC mint, supply, and slot evidence — all inside tolerance.",
  },
] as const;

const UNDER_THE_HOOD = [
  {
    icon: Coins,
    title: "CoinGecko API",
    body: "Cohort discovery, hourly prices, and 24-hour volumes for every issuer in a cohort.",
  },
  {
    icon: BadgeCheck,
    title: "Jupiter",
    body: "A quote-only $100 swap check confirming the divergence is real on a live route before anything publishes.",
  },
  {
    icon: ArrowRight,
    title: "Solana RPC",
    body: "Mint decimals, supply, and slot evidence pulled straight from the chain for the verification record.",
  },
] as const;

export default async function WatchlistPage() {
  const data = await apiFetch("/api/watchlist", WatchlistResponseSchema).catch(
    () => null,
  );
  const rows = data === null ? [] : [...data.rows].sort((a, b) => a.slot - b.slot);
  // Telemetry strip payloads: the pinned seed bundle's publication metadata
  // and the real CoinGecko key budget — each failing to its own null slot.
  // One parallel round trip, not three serial ones.
  const [seedBundle, keyUsage] = await Promise.all([
    apiFetch("/api/evidence/seed-demo-001", EvidenceBundleResponseSchema).catch(
      () => null,
    ),
    apiFetch("/api/key-usage", KeyUsageResponseSchema).catch(() => null),
  ] as const);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      {/* 1. Hero */}
      <header className="accent-wash motion-safe:animate-fade-in-up">
        <h1 className="font-display text-3xl text-foreground-emphasis">
          ClaimFlow
        </h1>
        <p className="mt-2 max-w-xl text-base text-foreground">
          Deterministic, evidence-pinned claims about tokenized-stock
          dislocations on Solana — published weekly, or honestly not at all.
        </p>
        <p className="mt-2 max-w-xl text-sm text-foreground-subtle">
          One formula, frozen cohorts, every failure named — for the writers
          and researchers who would rather have nothing to say than be
          publicly wrong.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button asChild size="lg">
            <Link href="/claims/seed-demo-001">
              Read the demo claim
              <ArrowRight data-icon="inline-end" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/editions/2026-12-07">Latest edition</Link>
          </Button>
          <Button asChild size="lg" variant="ghost">
            <Link href="/methodology">How it works</Link>
          </Button>
        </div>
        <p className="mt-2 text-xs text-foreground-muted">
          The demo claim uses synthetic data — never observed market data.
        </p>

        {/* Demo recording, first fold (design.md §7: the section stays,
            relocated into the hero by RECTOR's submission-polish directive). */}
        <section className="mt-6">
          <h2 className="font-display text-xl text-foreground-emphasis">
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
      </header>

      {/* 2. Reproduce panel — the machinery, demonstrated */}
      <section className="mt-10 motion-safe:animate-fade-in-up">
        <ReproducePanel />
        <div className="mt-2">
          <TelemetryStrip bundle={seedBundle} keyUsage={keyUsage} />
        </div>
      </section>

      {/* 3. What a claim looks like */}
      <section className="mt-12 motion-safe:animate-fade-in-up" aria-labelledby="artifacts-heading">
        <h2
          id="artifacts-heading"
          className="font-display text-xl text-foreground-emphasis"
        >
          What a claim looks like
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {ARTIFACTS.map(({ icon: Icon, title, body, href, label }) => (
            <li key={title} className="glass-panel rounded-2xl p-4">
              <div className="flex items-center gap-2">
                <span className="flex size-6 items-center justify-center rounded-md bg-subtle text-foreground-subtle">
                  <Icon className="size-3.5" aria-hidden="true" />
                </span>
                <h3 className="font-display text-sm text-foreground-emphasis">
                  {title}
                </h3>
              </div>
              <p className="mt-2 text-xs text-foreground-subtle">{body}</p>
              <Link
                href={href}
                className="mt-2 inline-flex items-center gap-1 text-xs text-primary underline-offset-4 transition-colors hover:underline"
              >
                {label}
                <ArrowRight className="size-3" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* 4. The gates as a state machine */}
      <section className="mt-12 motion-safe:animate-fade-in-up" aria-labelledby="gate-machine-heading">
        <h2
          id="gate-machine-heading"
          className="font-display text-xl text-foreground-emphasis"
        >
          How the pipeline decides
        </h2>
        <p className="mt-1 text-sm text-foreground-subtle">
          A claim publishes only when all four gates pass on the same frozen
          cohort — the gate stack has exactly three outcomes, and every cycle
          lands in one of them.
        </p>
        <div className="mt-4">
          <GateMachine />
        </div>
      </section>

      {/* 5. The gates in plain language */}
      <section className="mt-12 motion-safe:animate-fade-in-up" aria-labelledby="gates-heading">
        <h2
          id="gates-heading"
          className="font-display text-xl text-foreground-emphasis"
        >
          The four gates, in plain language
        </h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2">
          {GATES.map(({ title, body }, i) => (
            <li key={title} className="glass-panel rounded-2xl p-4">
              <p className="flex items-center gap-2 text-sm font-medium text-foreground-emphasis">
                <span className="font-mono text-xs text-primary">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {title}
              </p>
              <p className="mt-2 text-xs text-foreground-subtle">{body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-sm text-foreground-subtle">
          Anything short of all four publishes as an honest no-claim, with
          the exact reason —{" "}
          <Link
            href="/methodology"
            className="underline underline-offset-4 transition-colors hover:text-foreground-emphasis"
          >
            the methodology
          </Link>{" "}
          shows every threshold.
        </p>
      </section>

      {/* 6. Live pipeline status — the §4 rows embedded verbatim */}
      <section className="mt-12 motion-safe:animate-fade-in-up">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-xl text-foreground-emphasis">
            The watchlist runs on a schedule
          </h2>
          <p className="text-xs text-foreground-muted">K = 3 members, one row each</p>
        </div>
        <p className="mt-1 text-sm text-foreground-subtle">
          This is its state right now — every member always shows an exact
          status, never a blank.
        </p>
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

      {/* 7. Under the hood */}
      <section className="mt-12" aria-labelledby="under-the-hood-heading">
        <h2
          id="under-the-hood-heading"
          className="font-display text-xl text-foreground-emphasis"
        >
          Under the hood
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {UNDER_THE_HOOD.map(({ icon: Icon, title, body }) => (
            <li key={title} className="glass-panel rounded-2xl p-4">
              <p className="flex items-center gap-2 text-sm font-medium text-foreground-emphasis">
                <Icon className="size-4 text-foreground-subtle" aria-hidden="true" />
                {title}
              </p>
              <p className="mt-2 text-xs text-foreground-subtle">{body}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-foreground-muted">
          Market data by{" "}
          <a
            href="https://www.coingecko.com/en/api"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 transition-colors hover:text-foreground"
          >
            CoinGecko
          </a>
          .
        </p>
      </section>

      {/* 8. Footer */}
      <footer className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-glass-border pt-4">
        <CoinGeckoAttribution />
        <a
          href="https://github.com/RECTOR-LABS/claimflow"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-foreground-subtle underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          GitHub
        </a>
        <Link
          href="/methodology"
          className="text-xs text-foreground-subtle underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          Methodology
        </Link>
        <p className="w-full text-xs text-foreground-muted">
          Built for the Long Tail hackathon — Analytics, Data &amp; Media with
          CoinGecko Data. Data powered by CoinGecko.
        </p>
      </footer>
    </main>
  );
}
