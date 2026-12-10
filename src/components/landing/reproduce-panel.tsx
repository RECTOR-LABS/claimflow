"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Loader2, TriangleAlert, X } from "lucide-react";

import type { VerifyTrace } from "@/lib/verify/recompute";

// The landing showpiece: the panel calls the public verification route
// (GET /api/verify/seed-demo-001), which runs the repo's independent
// recomputation of record (src/lib/evidence/recompute via
// src/lib/verify/recompute) over the stored evidence bundle and returns a
// published-vs-recomputed trace. The trace itself renders through the
// exported presentational `ReproduceTrace` (unit-tested with the seed
// fixture and axe-checked). A failed request or an unverifiable bundle
// renders its designed degraded state — never fabricated numbers.

type PanelState =
  | { phase: "loading" }
  | { phase: "error"; reason: string }
  | { phase: "done"; trace: VerifyTrace };

function FormulaTrace() {
  return (
    <div className="mt-4 overflow-x-auto rounded-xl bg-muted p-3 font-mono text-[11px] leading-5 text-foreground-subtle">
      <p>path_i(h) = price_i(h) / price_i(baseHour) − 1</p>
      <p>median_peer(h) = median&#123; path_peer(h) &#125; over the cohort peers</p>
      <p>divergence(h) = path_target(h) − median_peer(h)</p>
      <p>m = median(divergence) · s = median(|divergence − m|)</p>
      <p>z = (divergence_T − m) / (1.4826 × s + 0.0001)</p>
      <p>excess = |divergence_T − m| · gates: excess ≥ 25 bp, |z| ≥ 3, 3 same-sign snapshots</p>
    </div>
  );
}

export function ReproduceTrace({ trace }: { trace: VerifyTrace }) {
  return (
    <>
      <dl className="mt-4 grid gap-x-6 gap-y-1 text-xs sm:grid-cols-2">
        <div className="flex gap-2">
          <dt className="text-foreground-muted">Formula</dt>
          <dd className="font-mono text-foreground">{trace.formulaVersion}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-foreground-muted">As of</dt>
          <dd className="font-mono tabular-nums text-foreground">
            {trace.asOf.slice(0, 16)} UTC
          </dd>
        </div>
        <div className="flex gap-2 sm:col-span-2">
          <dt className="text-foreground-muted">Cohort hash</dt>
          <dd className="break-all font-mono text-foreground">
            {trace.cohortHash}
          </dd>
        </div>
      </dl>

      <FormulaTrace />

      <ul className="mt-4 space-y-1.5">
        {trace.rows.map((row) => (
          <li key={row.field} className="flex items-start gap-2 text-sm">
            {row.match ? (
              <Check
                className="mt-0.5 size-4 shrink-0 text-success-emphasis"
                aria-hidden="true"
              />
            ) : (
              <X
                className="mt-0.5 size-4 shrink-0 text-destructive"
                aria-hidden="true"
              />
            )}
            <span className={row.match ? "text-foreground" : "text-foreground-emphasis"}>
              {row.field}:{" "}
              <span className="font-mono tabular-nums">{row.recomputed}</span>
              <span className="text-foreground-muted">
                {" "}
                — published {row.published}
              </span>
            </span>
          </li>
        ))}
      </ul>

      <p
        className={`mt-3 text-sm ${
          trace.matched ? "text-foreground" : "text-destructive"
        }`}
      >
        {trace.matched
          ? "Every recomputed value matches the published record."
          : "A recomputed value does not match the published record — the claim card must not be trusted until this is resolved."}
      </p>

      <ul className="mt-3 space-y-1.5 border-t border-glass-border pt-3">
        {trace.gates.map((gate) => (
          <li key={gate.name} className="flex items-start gap-2 text-sm">
            {gate.passed ? (
              gate.recomputed ? (
                <Check
                  className="mt-0.5 size-4 shrink-0 text-success-emphasis"
                  aria-hidden="true"
                />
              ) : (
                // ◐ marks a record-consistency verdict: the published
                // snapshot records agree with the recomputed sign, but the
                // intra-hour snapshots are not derivable from the hourly
                // bucket series — so this is not a ✓ recomputation.
                <span
                  className="mt-0.5 shrink-0 text-sm text-success-emphasis"
                  aria-label="record-consistency check"
                >
                  ◐
                </span>
              )
            ) : (
              <X
                className="mt-0.5 size-4 shrink-0 text-destructive"
                aria-hidden="true"
              />
            )}
            <span className={gate.passed ? "text-foreground" : "text-foreground-emphasis"}>
              Gate — {gate.name}:{" "}
              <span className="font-mono tabular-nums">{gate.measured}</span>
              <span className="text-foreground-muted"> ({gate.required})</span>
              {gate.recomputed ? null : (
                <span className="block text-xs text-foreground-muted">
                  published record — consistent with the recomputed sign;
                  intra-hour snapshots are not derivable from the hourly
                  buckets.
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

export function ReproducePanel() {
  const [state, setState] = useState<PanelState>({ phase: "loading" });

  useEffect(() => {
    let cancelled = false;
    fetch("/api/verify/seed-demo-001")
      .then(async (res) => {
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as {
            error?: { message?: string };
          } | null;
          throw new Error(
            body?.error?.message ?? `the verification request returned ${res.status}`,
          );
        }
        return res.json() as Promise<VerifyTrace>;
      })
      .then((trace) => {
        if (!cancelled) setState({ phase: "done", trace });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setState({
          phase: "error",
          reason:
            err instanceof Error ? err.message : "verification is unavailable",
        });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="glass-panel rounded-2xl p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-lg text-foreground-emphasis">
          Reproduce this claim yourself
        </h3>
        <p className="text-xs text-foreground-muted">
          synthetic data — never observed market data
        </p>
      </div>
      <p className="mt-1 text-sm text-foreground-subtle">
        The pinned evidence bundle is recomputed by an independent
        implementation — one that shares no derivation code with the formula
        that produced the claim — and every headline value is checked
        against the published record, value by value.
      </p>

      {state.phase === "loading" ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-foreground-subtle">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Recomputing from the pinned bundle…
        </p>
      ) : null}

      {state.phase === "error" ? (
        <div className="mt-4 rounded-xl border border-destructive/40 bg-destructive/10 p-3">
          <p className="flex items-center gap-2 text-sm text-destructive">
            <TriangleAlert className="size-4" aria-hidden="true" />
            Reproduction unavailable
          </p>
          <p className="mt-1 text-xs text-foreground-subtle">{state.reason}</p>
          <p className="mt-1 text-xs text-foreground-subtle">
            The raw inputs stay pinned in the{" "}
            <Link
              href="/evidence/seed-demo-001"
              className="underline underline-offset-4 hover:text-foreground"
            >
              evidence bundle
            </Link>
            ; ClaimFlow fails closed rather than render a partial check.
          </p>
        </div>
      ) : null}

      {state.phase === "done" ? <ReproduceTrace trace={state.trace} /> : null}
    </div>
  );
}
