// Gates as a visual state machine (static render, no client JS): the
// monitoring state, the four gate conditions as the labeled edges, and the
// three outcomes — exactly one of which every cycle publishes. The blocked
// outcome carries its named §9.2 reason, in the same plain-words register
// as the status rows.

const GATE_EDGES = [
  "Divergence large — excess ≥ 25 bp vs the peer median",
  "Divergence unusual — robust |z| ≥ 3 vs its own trailing median/MAD",
  "Persistent — 3 consecutive same-sign snapshots, one cohort hash",
  "Verified — fresh venues, $100 Jupiter quote, Solana RPC mint/supply/slot",
] as const;

const OUTCOMES = [
  {
    status: "claim-detected",
    body: "All four gates pass on the same frozen cohort — exactly one canonical edition publishes.",
    tone: "text-emerald-500",
  },
  {
    status: "no-claim",
    body: "A gate fails on live data — an honest no-claim publishes, with the exact reason.",
    tone: "text-foreground",
  },
  {
    status: "blocked",
    body: "A dependency is down (e.g. COINGECKO_REQUIRED, STALE_CACHE) — nothing is evaluated on stale inputs.",
    tone: "text-amber-500",
  },
] as const;

export function GateMachine() {
  return (
    <div className="glass-panel rounded-2xl p-5">
      <ol className="space-y-3">
        <li className="flex items-center gap-3">
          <span className="inline-flex shrink-0 items-center rounded-md bg-subtle px-2 py-1 font-mono text-xs text-foreground">
            monitoring
          </span>
          <span className="text-xs text-foreground-muted">
            every cycle, every watchlist member
          </span>
        </li>
        {GATE_EDGES.map((edge, i) => (
          <li key={edge} className="flex items-start gap-3 pl-6">
            <span className="mt-0.5 font-mono text-xs text-primary" aria-hidden="true">
              {i < GATE_EDGES.length - 1 ? "├─" : "└─"}
            </span>
            <span className="text-xs text-foreground-subtle">{edge}</span>
          </li>
        ))}
        <li className="border-t border-glass-border pt-3">
          <p className="text-xs text-foreground-muted">
            the gate stack resolves to exactly one outcome:
          </p>
        </li>
        {OUTCOMES.map(({ status, body, tone }) => (
          <li key={status} className="flex items-start gap-3">
            <span
              className={`inline-flex shrink-0 items-center rounded-md bg-subtle px-2 py-1 font-mono text-xs ${tone}`}
            >
              {status}
            </span>
            <span className="text-xs text-foreground-subtle">{body}</span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-foreground-muted">
        Thresholds and the full gate checklist:{" "}
        <a
          href="/methodology"
          className="underline underline-offset-4 transition-colors hover:text-foreground"
        >
          the methodology
        </a>
        .
      </p>
    </div>
  );
}
