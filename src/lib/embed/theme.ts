// Per-edition brand theming for the embed (SPEC-FE §1.5, plan Task 32):
// the DB carries one hex per theme (issuers.brandColor / darkBrandColor);
// the server validates/normalizes it, derives a small deterministic ramp,
// and serves the result as CSS custom properties on the embed scope via
// `/embed/t/{claimId}` (per-edition external stylesheet — `style=`
// attributes are unwhitelistable under the embed CSP). A paste of any
// brand color can never break contrast: `--primary-text` is auto-picked
// black/white by WCAG luminance contrast, always the higher-contrast side,
// which reaches at least ~4.6:1 for every possible luminance.

export type BrandRamp = {
  /** The validated, normalized brand color (the mid ramp value). */
  primary: string;
  /** Deterministic darker variant. */
  primaryEmphasis: string;
  /** Deterministic light wash variant. */
  primarySubtle: string;
  /** Black or white, whichever contrasts ≥ 4.5:1 with `primary`. */
  primaryText: string;
};

const HEX = /^#([0-9a-f]{6}|[0-9a-f]{3})$/i;
const BLACK = "#000000";
const WHITE = "#ffffff";

/** WCAG AA large-text floor for the auto-picked text color. */
const MIN_TEXT_CONTRAST = 4.5;

/**
 * Validate and normalize a stored brand color: optional `#`, 3 or 6 hex
 * digits, expanded and lower-cased. Anything else is a RangeError — the
 * caller falls back to the token `--primary` rather than serving a broken
 * ramp.
 */
export function normalizeHex(input: string): string {
  const match = HEX.exec(input.trim());
  if (match === null) {
    throw new RangeError(`invalid brand color: ${JSON.stringify(input)}`);
  }
  const body = match[1];
  const expanded =
    body.length === 3 ? body.replace(/./g, (c) => c + c) : body;
  return `#${expanded.toLowerCase()}`;
}

function channels(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

function toHex(rgb: [number, number, number]): string {
  return `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
}

/** Channel-wise linear mix; `t = 0` yields `a`, `t = 1` yields `b`. */
function mix(a: string, b: string, t: number): string {
  const ca = channels(a);
  const cb = channels(b);
  return toHex([
    ca[0] + (cb[0] - ca[0]) * t,
    ca[1] + (cb[1] - ca[1]) * t,
    ca[2] + (cb[2] - ca[2]) * t,
  ]);
}

function srgbToLinear(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance over the sRGB channels. */
function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map(srgbToLinear);
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

/** WCAG contrast ratio between two colors, ≥ 1. */
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * The deterministic brand ramp for one stored hex: the color itself (mid),
 * a darker emphasis, a light subtle wash, and a black/white text picked by
 * contrast. Pure — the same hex always yields the same quad.
 */
export function brandRamp(input: string): BrandRamp {
  const primary = normalizeHex(input);
  const black = contrastRatio(primary, BLACK);
  const white = contrastRatio(primary, WHITE);
  const primaryText = black >= white ? BLACK : WHITE;
  // The higher-contrast side of black/white never drops below ~4.6:1 for
  // any luminance; assert the floor holds rather than nudging the color.
  if (contrastRatio(primaryText, primary) < MIN_TEXT_CONTRAST) {
    throw new RangeError(`brand color ${primary} cannot reach 4.5:1 text contrast`);
  }
  return {
    primary,
    primaryEmphasis: mix(primary, BLACK, 0.25),
    primarySubtle: mix(primary, WHITE, 0.88),
    primaryText,
  };
}

function scopeBlock(selector: string, ramp: BrandRamp): string {
  return (
    `${selector} { --primary: ${ramp.primary}; --primary-emphasis: ${ramp.primaryEmphasis}; ` +
    `--primary-subtle: ${ramp.primarySubtle}; --primary-text: ${ramp.primaryText}; }\n`
  );
}

/**
 * The per-edition stylesheet served by `/embed/t/{claimId}`: brand overrides
 * on the embed scope, light from `brandColor`, dark from `darkBrandColor`.
 * A theme without a stored color emits nothing — the generated token file's
 * `--primary` applies by absence (the fallback is data, not a literal).
 */
export function buildBrandCss(
  light: BrandRamp | null,
  dark: BrandRamp | null,
): string {
  let css =
    "/* per-edition brand vars on the .cf-embed scope for one published claim;\n" +
    " * a theme without a stored brand color falls back to the token --primary\n" +
    " * by absence. */\n";
  if (light !== null) css += scopeBlock(":root .cf-embed", light);
  if (dark !== null) css += scopeBlock(".dark .cf-embed", dark);
  return css;
}
