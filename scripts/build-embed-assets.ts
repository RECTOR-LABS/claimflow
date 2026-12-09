import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Build-time embed asset generation (plan Task 32): `public/embed/tokens.css`
// is written before every `pnpm build` and `pnpm dev` (prebuild/predev) —
// Vercel's runtime FS is read-only, so every embed static asset is generated
// at build time, never by publish at runtime.
//
// The file scopes the token declarations from `styles/tokens.css` under the
// shared root class `.cf-embed` (light defaults) and `.dark .cf-embed` (dark
// overrides) — shadow-DOM-compatible by construction, the vars never assume
// `documentElement` — and carries the embed's component styles for the
// markup `EmbedCard` ships. It is the embed's ONLY static stylesheet: the
// frozen §11.1 CSP (`default-src 'none'; style-src 'self'`) admits same-origin
// CSS and no `@font-face`, so the display face is the system serif stack.

const scriptDir = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(scriptDir, "..");
const SOURCE_PATH = join(REPO_ROOT, "styles/tokens.css");
const OUT_PATH = join(REPO_ROOT, "public/embed/tokens.css");

const FONT_VARS = [
  // The embed display face: system serif (SPEC-FE §9; the `font-src 'self'`
  // amendment stays pending RECTOR — no web fonts ship).
  "--font-display-embed: Georgia, 'Times New Roman', serif;",
  "--font-ui-embed: system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;",
].join("\n  ");

const COMPONENT_CSS = `
.cf-embed-doc {
  margin: 0;
  padding: 8px;
  background: transparent;
}
.cf-embed-doc,
.cf-embed,
.cf-embed * {
  box-sizing: border-box;
}
.cf-embed h1,
.cf-embed h2,
.cf-embed p,
.cf-embed dl,
.cf-embed dd,
.cf-embed figure,
.cf-embed ul {
  margin: 0;
}
.cf-embed {
  font-family: var(--font-ui-embed);
  font-size: 16px;
  line-height: 1.45;
  color: var(--foreground);
  background: var(--background);
  border: 1px solid var(--border-subtle);
  border-radius: 16px; /* the 2xl card radius at 360px */
  padding: 24px;
  max-width: 100%;
  overflow-wrap: anywhere;
}
.cf-embed__sentence {
  font-family: var(--font-display-embed);
  font-size: 1.375rem;
  line-height: 1.35;
  font-weight: 600;
  color: var(--foreground-emphasis);
}
.cf-embed__headline {
  margin: 0 0 4px;
  font-family: var(--font-display-embed);
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--foreground-emphasis);
}
.cf-embed__status {
  margin: 0;
  font-size: 0.8125rem;
  color: var(--foreground-subtle);
}
.cf-embed__tech-link {
  margin: 12px 0 0;
  font-size: 0.8125rem;
  color: var(--foreground-muted);
}
.cf-embed__tech-link a {
  color: var(--primary);
  text-decoration: underline;
}
.cf-embed__tech-link a:focus {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}
.cf-embed__banner {
  margin: 12px 0 0;
  padding: 8px 12px;
  border: 1px solid var(--border-default);
  border-left: 3px solid var(--warning-emphasis);
  border-radius: 4px;
  background: var(--warning-subtle);
  color: var(--warning-emphasis);
  font-size: 0.8125rem;
}
.cf-embed__stats {
  margin: 24px 0 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
@media (min-width: 480px) {
  .cf-embed__stats {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
.cf-embed__label {
  font-size: 0.6875rem;
  color: var(--foreground-muted);
}
.cf-embed__value {
  margin: 2px 0 0;
  min-width: 0;
  font-size: 1.0625rem;
  font-variant-numeric: tabular-nums;
  color: var(--foreground-emphasis);
}
.cf-embed__figure {
  margin: 16px 0 0;
}
.cf-embed__chart {
  display: block;
  width: 100%;
  height: auto;
}
.cf-embed__chart-line {
  fill: none;
  stroke: var(--chart-1);
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.cf-embed__chart-baseline {
  stroke: var(--border-emphasis);
  stroke-width: 1;
  stroke-dasharray: 3 3;
}
.cf-embed__caption {
  margin: 6px 0 0;
  font-size: 0.75rem;
  color: var(--foreground-muted);
}
.cf-embed__context {
  margin: 16px 0 0;
  padding: 16px 0 0;
  border-top: 1px solid var(--border-subtle);
  display: grid;
  grid-template-columns: repeat(1, minmax(0, 1fr));
  gap: 12px;
}
@media (min-width: 480px) {
  .cf-embed__context {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
.cf-embed__verification,
.cf-embed__counter {
  margin: 16px 0 0;
  padding: 16px 0 0;
  border-top: 1px solid var(--border-subtle);
}
.cf-embed__cell {
  min-width: 0;
}
.cf-embed__context-value {
  margin: 2px 0 0;
  font-size: 0.875rem;
  font-variant-numeric: tabular-nums;
  color: var(--foreground);
}
.cf-embed__verify-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
@media (min-width: 480px) {
  .cf-embed__verify-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
.cf-embed__grade {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 500;
  background: var(--info-subtle);
  color: var(--info-emphasis);
}
.cf-embed__pill {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 500;
  background: var(--success-subtle);
  color: var(--success-emphasis);
}
.cf-embed__pill--warn {
  background: var(--warning-subtle);
  color: var(--warning-emphasis);
}
.cf-embed__heading {
  font-family: var(--font-display-embed);
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--foreground-emphasis);
}
.cf-embed__list {
  margin: 8px 0 0;
  padding-left: 20px;
  font-size: 0.875rem;
  color: var(--foreground-subtle);
}
.cf-embed__muted {
  margin: 8px 0 0;
  font-size: 0.875rem;
  color: var(--foreground-subtle);
}
.cf-embed__code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.75rem;
}
.cf-embed__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  margin: 24px 0 0;
  padding: 16px 0 0;
  border-top: 1px solid var(--border-subtle);
}
.cf-embed__evidence-link {
  display: inline-block;
  padding: 6px 12px;
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  font-size: 0.875rem;
  color: var(--foreground);
  text-decoration: none;
}
.cf-embed__evidence-link:hover {
  border-color: var(--border-emphasis);
  background: var(--muted);
}
.cf-embed__attribution {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.75rem;
  color: var(--foreground-subtle);
  text-decoration: none;
}
.cf-embed__attribution:hover {
  color: var(--foreground);
}
.cf-embed__brand {
  width: 16px;
  height: 16px;
}
.cf-embed__watermark {
  flex-basis: 100%;
  margin: 8px 0 0;
  padding: 8px 12px;
  border: 1px dashed var(--warning-emphasis);
  border-radius: 4px;
  font-size: 0.75rem;
  color: var(--warning-emphasis);
}
.cf-embed a:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}
.cf-embed img {
  max-width: 100%;
}
`;

/** Body of a top-level `selector { ... }` block (tokens.css nests nothing). */
function declarationBlock(src: string, selector: string): string {
  const match = new RegExp(`(?:^|[\\n;])\\s*${selector}\\s*\\{([^}]*)\\}`).exec(src);
  if (match === null) throw new Error(`no ${selector} block found in tokens.css`);
  return match[1] ?? "";
}

/** Custom-property declarations only: the `@theme inline` mapping and
 * comments are Tailwind-side and stay out of the embed. */
function customProperties(block: string): string {
  return block
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("--"))
    .join("\n  ");
}

/**
 * Build the embed stylesheet from the app's token source: the `:root` and
 * `.dark` declarations re-scoped under `.cf-embed` / `.dark .cf-embed`, the
 * embed font stacks, and the component styles for the embed card markup.
 */
export function buildEmbedTokensCss(appTokensCss: string): string {
  const light = customProperties(declarationBlock(appTokensCss, ":root"));
  const dark = customProperties(declarationBlock(appTokensCss, "\\.dark"));
  return (
    "/* public/embed/tokens.css — GENERATED by scripts/build-embed-assets.ts\n" +
    " * from styles/tokens.css; do not edit. The embed document links this\n" +
    " * file and /embed/t/{claimId} only: every value arrives as same-origin\n" +
    " * external CSS under the §11.1 embed CSP (style-src 'self'). No font\n" +
    " * faces ship — the display face is the system serif stack. */\n" +
    `.cf-embed {\n  color-scheme: light;\n  ${FONT_VARS}\n  ${light}\n}\n` +
    `.dark .cf-embed {\n  color-scheme: dark;\n  ${dark}\n}\n` +
    COMPONENT_CSS
  );
}

const invokedDirectly =
  process.argv[1] !== undefined &&
  pathToFileURL(process.argv[1]).href === import.meta.url;

if (invokedDirectly) {
  mkdirSync(dirname(OUT_PATH), { recursive: true });
  writeFileSync(OUT_PATH, buildEmbedTokensCss(readFileSync(SOURCE_PATH, "utf8")));
  process.stdout.write(`wrote ${OUT_PATH}\n`);
}
