// Per-surface CSP policies (§11 CSP matrices, plan Task 35): the app
// surface runs a per-request nonce policy stamped by src/middleware.ts; the
// embed surface — the embed card and the pinned evidence JSON — carries the
// frozen zero-script policy applied by next.config.ts headers and echoed by
// the embed/evidence route handlers. Pure string contracts, defined once:
// every surface imports the same verbatim policy, never a re-typed copy.

/** The frozen §11.1 embed-surface policy: zero scripts, zero inline style,
 * no connections, and frame-ancestors open so third parties can embed. */
export const EMBED_CSP =
  "default-src 'none'; img-src 'self'; style-src 'self'; script-src 'none'; connect-src 'none'; frame-ancestors *";

/**
 * The app-surface policy (§11) with a per-request nonce: Next 15 parses the
 * forwarded request CSP during SSR and attaches the nonce to its
 * framework/flight scripts, which then legitimize everything else under
 * `strict-dynamic`.
 */
export function nonceCsp(nonce: string): string {
  return `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`;
}
