import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Resolve repo paths from this file's location. The jsdom environment's URL
// constructor resolves against the document URL, not file:, so join() from
// fileURLToPath(import.meta.url) is the usable base here.
const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

const tokensPath = join(repoRoot, "styles/tokens.css");
const globalsPath = join(repoRoot, "src/app/globals.css");

const tokensCss = readFileSync(tokensPath, "utf8");
const globalsCss = readFileSync(globalsPath, "utf8");

// SPEC-FE §11.1 vocabulary: backgrounds, content, borders, brand quad,
// status pairs, series — declared in :root and .dark, exposed via @theme inline.
const VOCABULARY = [
  "--background",
  "--muted",
  "--subtle",
  "--emphasis",
  "--inverted",
  "--foreground",
  "--foreground-subtle",
  "--foreground-muted",
  "--foreground-emphasis",
  "--border-subtle",
  "--border-default",
  "--border-emphasis",
  "--primary",
  "--primary-emphasis",
  "--primary-subtle",
  "--primary-text",
  "--info-subtle",
  "--info-emphasis",
  "--success-subtle",
  "--success-emphasis",
  "--warning-subtle",
  "--warning-emphasis",
  "--destructive-subtle",
  "--destructive-emphasis",
  "--chart-1",
  "--chart-2",
  "--chart-3",
  "--chart-4",
  "--chart-5",
  "--chart-6",
  "--chart-7",
] as const;

// Named motion vocabulary (globals.css); the embed ships none of these.
const NAMED_ANIMATIONS = [
  "fade-in-up",
  "fade-in-blur",
  "scale-in",
  "slide-in-fade",
  "slide-out-fade",
  "accordion-settle-down",
  "accordion-settle-up",
] as const;

/** Body of a top-level `selector { ... }` block containing no nested braces. */
function declarationBlock(src: string, selector: string): string {
  const match = new RegExp(`(?:^|[\\n;])\\s*${selector}\\s*\\{([^}]*)\\}`).exec(src);
  if (!match) throw new Error(`no ${selector} block found`);
  return match[1];
}

/** `@keyframes name { ... }` bodies, brace-matched (keyframes may nest nothing here). */
function keyframesBlocks(src: string): Map<string, string> {
  const blocks = new Map<string, string>();
  const re = /@keyframes\s+([\w-]+)\s*\{/g;
  for (const match of src.matchAll(re)) {
    const start = match.index + match[0].length;
    let depth = 1;
    let end = start;
    while (depth > 0 && end < src.length) {
      if (src[end] === "{") depth += 1;
      else if (src[end] === "}") depth -= 1;
      end += 1;
    }
    blocks.set(match[1], src.slice(start, end - 1));
  }
  return blocks;
}

describe("hallmark stamp", () => {
  it("first non-empty line of each css file is the hallmark stamp", () => {
    for (const [name, css] of [["tokens.css", tokensCss], ["globals.css", globalsCss]] as const) {
      const first = css.split("\n").map((line) => line.trim()).find((line) => line.length > 0) ?? "";
      expect(first, `${name} line 1 is not the stamp`).toMatch(/^\/\*\s*Hallmark\b/);
      expect(first, `${name} stamp names the editorial genre`).toMatch(/genre:\s*editorial/);
    }
  });
});

describe("tokens.css", () => {
  it("both themes define the full vocabulary", () => {
    const rootBlock = declarationBlock(tokensCss, ":root");
    const darkBlock = declarationBlock(tokensCss, "\\.dark");
    for (const token of VOCABULARY) {
      expect(rootBlock, `:root misses ${token}`).toMatch(new RegExp(`^\\s*${token}:`, "m"));
      expect(darkBlock, `.dark misses ${token}`).toMatch(new RegExp(`^\\s*${token}:`, "m"));
    }
  });

  it("exposes the vocabulary via @theme inline, one mapping per token", () => {
    const themeBlock = declarationBlock(tokensCss, "@theme inline");
    for (const token of VOCABULARY) {
      expect(themeBlock, `@theme inline misses --color-${token.slice(2)}`).toMatch(
        new RegExp(`^\\s*--color-${token.slice(2)}:\\s*var\\(${token}\\)`, "m"),
      );
    }
  });

  it("no raw hex anywhere", () => {
    for (const [name, css] of [["tokens.css", tokensCss], ["globals.css", globalsCss]] as const) {
      expect(css, `${name} contains a raw hex literal`).not.toMatch(/#[0-9a-fA-F]{3,}/);
    }
  });
});

describe("named animations", () => {
  it("defines every named animation with the shared easing in its keyframes", () => {
    const blocks = keyframesBlocks(globalsCss);
    for (const name of NAMED_ANIMATIONS) {
      const body = blocks.get(name);
      expect(body, `globals.css defines no @keyframes ${name}`).toBeTruthy();
      expect(body, `@keyframes ${name} carries no cubic-bezier easing`).toMatch(/cubic-bezier/);
    }
  });

  it("retunes stock utility easings to the register family", () => {
    const themeBlock = declarationBlock(tokensCss, "@theme inline");
    const keys = [
      "--ease-in",
      "--ease-out",
      "--ease-in-out",
      "--default-transition-timing-function",
      "--animate-pulse",
    ];
    for (const key of keys) {
      expect(themeBlock, `${key} is not pinned to cubic-bezier(0.16, 1, 0.3, 1)`).toMatch(
        new RegExp(`^\\s*${key}:[^;]*cubic-bezier\\(0\\.16, 1, 0\\.3, 1\\)`, "m"),
      );
    }
    expect(themeBlock, "no stock Tailwind easing curve survives").not.toMatch(
      /cubic-bezier\(\s*0?\.4,\s*0,\s*0?\.2,\s*1\)|cubic-bezier\(\s*0?\.4,\s*0,\s*0?\.6,\s*1\)|cubic-bezier\(\s*0?\.4,\s*0,\s*1,\s*1\)|cubic-bezier\(\s*0,\s*0,\s*0?\.2,\s*1\)/,
    );
    expect(globalsCss, "the --tw-ease fallback keyword is not pinned to the family").toMatch(
      /--tw-ease:\s*cubic-bezier\(0\.16, 1, 0\.3, 1\)/,
    );
  });

  it("reduced motion fallback exists for each animation", () => {
    const keyframeCount = keyframesBlocks(globalsCss).size;
    expect(keyframeCount).toBe(NAMED_ANIMATIONS.length);
    const fallbackCount = [...`${tokensCss}\n${globalsCss}`.matchAll(/prefers-reduced-motion/g)].length;
    expect(fallbackCount).toBeGreaterThanOrEqual(keyframeCount);
  });
});

