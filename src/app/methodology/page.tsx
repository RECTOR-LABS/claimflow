import {
  EPSILON,
  MAD_SCALE,
  Z_GATE,
  EXCESS_GATE,
  MIN_BUCKETS,
  GRADE_A_BUCKETS,
} from "@/lib/formula/constants";
import { FORMULA_VERSION } from "@/lib/cohort/freeze";
import { VENUE_FLOORS } from "@/lib/cohort/venues";
import { formatFloorThreshold, formatPct } from "@/lib/format";
import { BudgetWidget } from "@/components/watchlist/budget-widget";

// The methodology reference (SPEC-FE §2, /methodology): the formula
// with its exact constants, units, cohort rules, gates, thresholds, and the
// editorial vocabulary policy — versioned with FORMULA_VERSION. The reference
// content renders from the pinned constant modules, never re-authored here;
// the call-budget panel is the one request-time read (`/api/key-usage`),
// fetched by BudgetWidget at request time and degraded to its labeled
// unavailable state when the ledger is unreachable.

const EXCESS_BP = Math.round(EXCESS_GATE * 10_000);

const VENUE_FLOOR_ROWS: ReadonlyArray<{ rule: string; limit: string }> = [
  ...(
    [
      { key: "minVolumeUsd", rule: "Qualified venue 24 h converted volume (USD)" },
      { key: "maxSpreadPct", rule: "Bid-ask spread (%)" },
      { key: "maxTradeAgeMin", rule: "Last trade age (min)" },
      { key: "maxFetchAgeMin", rule: "Venue fetch age (min)" },
    ] as const
  ).map(({ key, rule }) => ({
    rule,
    limit: formatFloorThreshold(VENUE_FLOORS[key], key),
  })),
  { rule: "Venue staleness (is_stale / is_anomaly)", limit: "false" },
];

const PROHIBITED_TERMS = [
  "mispricing",
  "arbitrage",
  "fair value gap",
  "expected reversion",
  "buy",
  "sell",
] as const;

const REQUIRED_VOCABULARY = ["dislocation", "divergence", "path difference"] as const;

export const metadata = {
  title: "Methodology: ClaimFlow",
  description:
    "The return-path divergence formula: constants, units, cohort rules, gates and thresholds.",
};

export default async function MethodologyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="motion-safe:animate-fade-in-up">
        <p className="text-xs text-foreground-muted">Reference</p>
        <h1 className="font-display text-2xl text-foreground-emphasis">
          Methodology
        </h1>
        <p className="mt-1 text-sm text-foreground-subtle">
          One formula, frozen cohorts, every failure named. This page is the
          static reference for formula version{" "}
          <span className="font-mono tabular-nums">{FORMULA_VERSION}</span>; the
          version pins the published copy to the constants below.
        </p>
      </header>

      <section className="mt-8">
        <h2 className="font-display text-lg text-foreground-emphasis">
          Day-1 cohort terms approvals — basis of record
        </h2>
        <p className="mt-2 text-sm text-foreground">
          The Day-1 watchlist cohorts were ratified from the committed G3
          dossier ranking (
          <span className="font-mono text-xs">
            evidence/day-1/g3-dossier.json
          </span>
          ). The issuer terms-review approvals recorded in the production
          audit trail for these cohorts stand on that ratified ranking and the
          owner&apos;s delegation — not on a per-issuer terms-document review;
          each registry row links the issuer&apos;s CoinGecko page as its
          reference. A per-issuer terms pass by a named reviewer is required
          before any post-hackathon cohort freeze. The fail-closed review
          doctrine governs every live pipeline action: no approval, no cohort;
          no named reviewer, no publication.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-lg text-foreground-emphasis">
          The formula
        </h2>
        <p className="mt-2 text-sm text-foreground">
          For each issuer in the frozen cohort, cumulative returns are computed
          over complete hourly buckets anchored at the cohort&apos;s base hour.
          The divergence of issuer i is the difference between its cumulative
          return and the peer cohort median at the same bucket. The standardized
          score (robust score, not a probability) is the divergence divided by
          the scaled median absolute deviation of the cohort, with a denominator
          floor of <span className="tabular-nums">{EPSILON}</span> (one basis
          point) keeping the score finite when the MAD is zero, and the MAD
          scaled by <span className="tabular-nums">{MAD_SCALE}</span> for
          normal-law consistency.
        </p>
        <p className="mt-2 text-sm text-foreground">
          The score is always labeled (robust score, not a probability): it is a
          standardized distance, never a likelihood.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-lg text-foreground-emphasis">
          Gates and thresholds
        </h2>
        <ul className="mt-2 space-y-1 text-sm text-foreground">
          <li>
            Dislocation gate:{" "}
            <span className="tabular-nums">
              |z| ≥ {Z_GATE}
            </span>{" "}
            AND excess divergence{" "}
            <span className="tabular-nums">
              ≥ {EXCESS_BP} bp
            </span>{" "}
            ({formatPct(EXCESS_GATE)}).
          </li>
          <li>
            Persistence: 3 consecutive same-sign snapshots at least 5 minutes
            apart on one cohort hash. A missing, stale or invalid snapshot, a
            sign change, or any cohort-hash change resets the chain to zero.
          </li>
          <li>
            Evidence: at least{" "}
            <span className="tabular-nums">{MIN_BUCKETS}</span> complete hourly
            buckets are required;{" "}
            <span className="tabular-nums">{GRADE_A_BUCKETS}</span> complete
            buckets earn evidence grade A.
          </li>
        </ul>
        <table className="mt-3 w-full text-sm">
          <caption className="text-left text-xs text-foreground-subtle">
            Venue floors: every qualified venue must pass all of them.
          </caption>
          <thead>
            <tr className="border-b border-border-subtle">
              <th scope="col" className="py-1 text-left font-medium">
                Rule
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                Limit
              </th>
            </tr>
          </thead>
          <tbody>
            {VENUE_FLOOR_ROWS.map((row) => (
              <tr key={row.rule} className="border-b border-border-subtle">
                <th scope="row" className="py-1 text-left font-normal text-foreground-subtle">
                  {row.rule}
                </th>
                <td className="py-1 text-right tabular-nums text-foreground">
                  {row.limit}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-lg text-foreground-emphasis">
          Call budget
        </h2>
        <div className="mt-3">{await BudgetWidget()}</div>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-lg text-foreground-emphasis">
          Cohort rules
        </h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-foreground">
          <li>
            A cohort requires at least four issuers and at least one
            Solana-deployed target, ranked by aggregate qualified 24 h USD
            volume.
          </li>
          <li>
            The cohort hash pins issuer membership, target token, base hour and
            formula version before any calculation; any change yields a new hash
            and resets persistence.
          </li>
          <li>
            A bucket is complete only when every issuer has a valid price;
            missing values are never interpolated or forward-filled, and never
            become zero.
          </li>
          <li>
            Issuers failing venue, multiplier or corporate-action checks are
            excluded with a recorded reason code, never guessed.
          </li>
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-lg text-foreground-emphasis">
          Editorial vocabulary
        </h2>
        <p className="mt-2 text-sm text-foreground">
          Published copy describes what the data shows, in the journal&apos;s
          own vocabulary. These terms are prohibited in published copy:
        </p>
        <ul className="mt-2 flex flex-wrap gap-2 text-sm">
          {PROHIBITED_TERMS.map((term) => (
            <li
              key={term}
              className="rounded-md border border-border-subtle px-2 py-0.5 text-foreground-subtle"
            >
              {term}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-foreground">
          Required vocabulary instead:{" "}
          {REQUIRED_VOCABULARY.map((term, i) => (
            <span key={term}>
              {i > 0 ? ", " : ""}
              <span className="font-medium text-foreground-emphasis">{term}</span>
            </span>
          ))}
          . Computed values are immutable server-side and disabled in the UI;
          the editor approves copy, and never authors numbers.
        </p>
      </section>

      <footer className="mt-10 border-t border-border-subtle pt-4">
        <p className="text-xs text-foreground-subtle">
          Formula version{" "}
          <span className="font-mono tabular-nums">{FORMULA_VERSION}</span>{" "}
          constants pinned: ε = {EPSILON}, MAD scale {MAD_SCALE}, |z| ≥{" "}
          {Z_GATE}, excess ≥ {EXCESS_BP} bp, ≥ {MIN_BUCKETS} buckets (
          {GRADE_A_BUCKETS} for grade A).
        </p>
      </footer>
    </main>
  );
}
