// Markup escaping for the embed surface (plan Task 32): the embed is a
// string-built document, so every untrusted string — claim sentence, issuer
// names, counterarguments, ids — passes through here before it enters an
// element body or a double-quoted attribute.
export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
