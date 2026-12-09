import Link from "next/link";

import {
  CohortResponseSchema,
  EvaluationResponseSchema,
  RwasResponseSchema,
} from "@/lib/api/contracts";
import { apiFetch } from "@/lib/api/client";
import { CoinGeckoAttribution } from "@/components/attribution/coingecko-attribution";
import { RwaSelector } from "@/components/workspace/rwa-selector";
import {
  CohortTable,
  DayOneGateStatus,
  InsufficientCohortNotice,
} from "@/components/workspace/cohort-table";
import { EvaluationStatus } from "@/components/workspace/evaluation-status";
import { FloorWarnings } from "@/components/workspace/floor-warnings";
import { workspaceLead } from "@/lib/reader";

// The per-RWA workspace (SPEC-FE §2): the plain-sentence lead, the canonical
// RWA selector, the frozen cohort review with visible floors, and the
// evaluation status with its technical disclosure. Same fail-closed contract as the watchlist front door: the API
// responses arrive contract-validated, and an unreachable surface degrades
// to its labeled state — never a partial render, never a 500.

const MIN_COHORT_ISSUERS = 4;

export default async function RwaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [rwas, cohort, evaluation] = await Promise.all([
    apiFetch("/api/rwas", RwasResponseSchema).catch(() => null),
    apiFetch(`/api/rwas/${id}/cohort`, CohortResponseSchema).catch(() => null),
    apiFetch(`/api/rwas/${id}/evaluation`, EvaluationResponseSchema).catch(
      () => null,
    ),
  ]);

  const selected = rwas?.rwas.find((rwa) => rwa.id === id);
  const insufficient =
    cohort !== null && cohort.issuers.length < MIN_COHORT_ISSUERS;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="motion-safe:animate-fade-in-up">
        <p className="text-xs text-foreground-muted">Workspace</p>
        <h1 className="font-display text-2xl text-foreground-emphasis">
          {selected?.name ?? id}
        </h1>
        {selected ? (
          <p className="mt-1 text-sm text-foreground-subtle">
            {selected.symbol} · {selected.assetType}: one formula, one frozen
            cohort, every failure named.
          </p>
        ) : null}
        {/* Reader-first lead (reader-first plan): the typed sentence, never the enum. */}
        <p data-testid="workspace-lead" className="mt-2 text-sm text-foreground">
          {workspaceLead(evaluation === null ? null : evaluation.status)}
        </p>
        {rwas !== null ? (
          <div className="mt-4">
            <RwaSelector rwas={rwas.rwas} selectedId={id} />
          </div>
        ) : (
          <p className="mt-4 text-sm text-foreground-subtle">
            The canonical RWA list is not reachable right now, so the selector is
            withheld rather than rendered unvalidated.
          </p>
        )}
      </header>

      {cohort === null ? (
        <section className="mt-8">
          <DayOneGateStatus />
        </section>
      ) : (
        <>
          <section className="mt-8">
            <h2 className="font-display text-lg text-foreground-emphasis">
              Cohort review
            </h2>
            {insufficient ? (
              <div className="mt-3">
                <InsufficientCohortNotice
                  issuers={cohort.issuers}
                  exclusions={cohort.exclusions}
                />
              </div>
            ) : null}
            <div className="mt-3">
              <CohortTable cohort={cohort} />
            </div>
          </section>

          <section className="mt-6">
            <FloorWarnings floors={cohort.floors} />
          </section>

          <section className="mt-6">
            {evaluation === null ? (
              <section className="glass-panel rounded-2xl p-4 text-sm text-foreground-subtle">
                <h2 className="font-display text-base text-foreground-emphasis">
                  Evaluation status
                </h2>
                <p className="mt-2">
                  The evaluation service is not reachable right now. ClaimFlow
                  fails closed: no status is rendered from unvalidated data; the
                  next scheduled cycle re-reads the stored evaluation.
                </p>
              </section>
            ) : (
              <EvaluationStatus evaluation={evaluation} />
            )}
          </section>
        </>
      )}

      <footer className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-glass-border pt-4">
        <CoinGeckoAttribution />
        <Link
          href="/methodology"
          className="text-xs text-foreground-subtle underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          Methodology
        </Link>
        <Link
          href="/"
          className="text-xs text-foreground-subtle underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          Watchlist
        </Link>
      </footer>
    </main>
  );
}
