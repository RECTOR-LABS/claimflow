// Display formatters for computed values (SPEC-FE §4): pure, locale-pinned,
// deterministic — the same number always renders the same string, so published
// prose can string-match computed JSON and the editor approves copy without
// ever authoring numbers.

export function formatPct(fraction: number): string {
  return `${(fraction * 100).toFixed(2)}%`;
}

export function formatRobustScore(z: number): string {
  return z.toFixed(1);
}

/** Compact USD for 24 h volumes: "$1.23B", "$12.4M", "$850". */
export function formatUsd(v: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumSignificantDigits: 3,
  }).format(v);
}

const SECOND_MS = 1_000;
const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/**
 * Human age between two ISO timestamps: "45s ago", "23 min ago", "1 h ago",
 * "3 d ago". A `toIso` earlier than `fromIso` clamps to the present — never a
 * negative age.
 */
export function formatAge(fromIso: string, toIso: string): string {
  const elapsed = Math.max(0, Date.parse(toIso) - Date.parse(fromIso));
  if (elapsed < MINUTE_MS) return `${Math.floor(elapsed / SECOND_MS)}s ago`;
  if (elapsed < HOUR_MS) return `${Math.floor(elapsed / MINUTE_MS)} min ago`;
  if (elapsed < DAY_MS) return `${Math.floor(elapsed / HOUR_MS)} h ago`;
  return `${Math.floor(elapsed / DAY_MS)} d ago`;
}

/**
 * Display form for one data-quality floor threshold (SPEC-BE §4.1): the
 * direction comes from the floors' `min*`/`max*` key convention, so every
 * surface renders the same symbol for the same floor. Volume floors render
 * in USD; every other floor renders as a bare number with its unit named in
 * the surrounding label.
 */
export function formatFloorThreshold(threshold: number, key: string): string {
  const symbol = key.startsWith("min") ? "≥" : "≤";
  if (key === "minVolumeUsd") {
    return `${symbol} $${threshold.toLocaleString("en-US")}`;
  }
  return `${symbol} ${threshold}`;
}

/** Values at or above this are epoch milliseconds, not a plain UTC hour
 * (1e12 ms ≈ 2001-09-09 — no plausible plain-hour convention reaches it). */
const BASE_HOUR_EPOCH_MS_MIN = 1e12;

/**
 * Display form for a claim's pinned base hour (SPEC-FE §7): the live
 * pipeline pins full-precision epoch-ms (the cohort's earliest complete
 * bucket), while the synthetic seed's claims table stores a plain hour of
 * day. Both conventions render the same human UTC-hour shape — epoch-ms as
 * `2026-12-08 06:00 UTC`, a plain hour keeping today's `6:00 UTC` — so the
 * seed demo bytes are unchanged and the live cycle stays legible. Pure and
 * locale-pinned: UTC getters only, never the host timezone.
 */
export function formatBaseHour(baseHour: number): string {
  if (baseHour >= BASE_HOUR_EPOCH_MS_MIN) {
    const date = new Date(baseHour);
    const pad = (n: number): string => String(n).padStart(2, "0");
    return (
      `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-` +
      `${pad(date.getUTCDate())} ${pad(date.getUTCHours())}:00 UTC`
    );
  }
  return `${baseHour}:00 UTC`;
}
