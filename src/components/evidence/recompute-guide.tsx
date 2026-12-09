import { EPSILON, MAD_SCALE } from "@/lib/formula/constants";

// The recomputation guide (SPEC-BE §12): the public procedure, rendered from
// the docs copy of record — how a stranger re-derives divergence, robust
// score, and persistence from `buckets` + `cohortHash` + `formulaVersion`
// alone, without access to any private session. Editorial register per
// design.md: Space Grotesk (`font-display`) heading over body text; the
// formula line is monospace and tabular. Any
// difference between a reader's re-derivation and `computed` is shown,
// never hidden.

export function RecomputeGuide({ className }: { className?: string }) {
  return (
    <section
      data-testid="recompute-guide"
      aria-labelledby="recompute-guide-heading"
      className={className}
    >
      <h2
        id="recompute-guide-heading"
        className="font-display text-xl text-foreground-emphasis"
      >
        Recompute this claim yourself
      </h2>
      <p className="mt-2 text-sm text-foreground-subtle">
        The bundle is the complete recomputation contract: every load-bearing
        input, and nothing else. From a clean clone and the pinned JSON below,
        the headline numbers reproduce without access to any private session.
      </p>
      <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm text-foreground">
        <li>
          Verify the record: drop{" "}
          <code className="font-mono text-xs">bundleHash</code> from the bundle,
          serialize the remaining fields canonically (object keys sorted at
          every level, no insignificant whitespace), and take the SHA-256. It
          must equal <code className="font-mono text-xs">bundleHash</code>.
        </li>
        <li>
          Check the pinned inputs: the claim&apos;s{" "}
          <code className="font-mono text-xs">cohortHash</code>,{" "}
          <code className="font-mono text-xs">formulaVersion</code>, and{" "}
          <code className="font-mono text-xs">cohort.canonicalId</code> name the
          exact cohort and formula this evidence was computed under. A different
          cohort hash is a different cohort: the return path is never silently
          rebased.
        </li>
        <li>
          Re-derive the return paths from{" "}
          <code className="font-mono text-xs">buckets</code>: for every complete
          bucket b and issuer i: R_i(b) = P_i(b) / P_i(b₀) − 1, anchored at the
          pinned <code className="font-mono text-xs">claim.baseHour</code> b₀.
        </li>
        <li>
          Re-derive the divergence: the target&apos;s path difference D(b) =
          R_target(b) − median of its peers&apos; returns, the target excluded
          from its own peer median (leave-one-out).
        </li>
        <li>
          Re-derive the baseline and score: the median and the MAD of D over the
          divergence history, the MAD scaled by {MAD_SCALE} with ε = {EPSILON}:{" "}
          <span className="font-mono text-xs tabular-nums">
            z = (d − m) / ({MAD_SCALE} × s + ε)
          </span>
          .
          <span className="text-foreground-subtle">
            {" "}
            (robust score, not a probability)
          </span>
        </li>
        <li>
          Re-derive persistence: three consecutive same-sign snapshots at least
          5 minutes apart on one{" "}
          <code className="font-mono text-xs">cohortHash</code>; a missing,
          stale, or invalid snapshot resets the count, as does any cohort-hash
          change or sign flip.
        </li>
        <li>
          Compare: every re-derived headline must match{" "}
          <code className="font-mono text-xs">computed</code> exactly. Any
          difference is shown, never hidden.
        </li>
      </ol>
      <p className="mt-4 text-sm text-foreground-subtle">
        The cache ages on every source call (the badges in the tree above) are
        part of the record: a stale cache cannot create a new live claim.
      </p>
    </section>
  );
}
