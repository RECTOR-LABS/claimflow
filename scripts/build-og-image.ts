/**
 * og-image generator (plan Task 42, SPEC-UIUX §12.4): renders the static
 * token-only HTML composition at 1200×630 with the Task 22 Playwright
 * chromium install and commits the PNG. Token-only HTML (pinned hex from
 * `styles/tokens.css` — rasterization has no CSS-var context) avoids the
 * inline-style problem a satori/SVG route would add.
 *
 * The headline is the seed edition's claim sentence, rendered from the
 * committed synthetic fixture — never hand-typed, so a fixture change
 * regenerates the image on the next run.
 *
 * Run: `pnpm tsx scripts/build-og-image.ts`
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { buildSyntheticSeed } from "../tests/helpers/synthetic-fixtures";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "public", "brand", "og-image.png");

/* Pinned token values (light-default) — see styles/tokens.css. */
const T = {
  paper: "#F9F7F4", // oklch(0.977 0.005 85)
  ink: "#211F1C", // oklch(0.24 0.007 85)
  subtle: "#575550", // oklch(0.45 0.008 85)
  muted: "#7C7A75", // oklch(0.58 0.008 85)
  border: "#D9D7D3",
  successEmphasis: "#426449", // oklch(0.47 0.06 150)
  successSubtle: "#E1F5E4", // oklch(0.95 0.03 150)
} as const;

const PROD_URL = "https://claimflow.rectorspace.com";
const SYNTHETIC_LABEL =
  "synthetic demonstration data — never observed market data";

/** Latin-subset woff2 file the last `pnpm build` emitted for a family. */
function builtFont(family: string): string | null {
  const chunks = path.join(root, ".next", "static", "chunks");
  let names: string[];
  try {
    names = readdirSync(chunks);
  } catch {
    return null;
  }
  for (const name of names) {
    if (!name.endsWith(".css")) continue;
    const cssText = readFileSync(path.join(chunks, name), "utf8");
    const faces = cssText.split("@font-face").slice(1);
    for (const face of faces) {
      if (!face.includes(`"${family}"`)) continue;
      // Latin subset carries U+0-FF.
      if (!/unicode-range:U\+0-FF/.test(face)) continue;
      const m = face.match(/url\(\.\.\/media\/([^)]+\.woff2)\)/);
      if (m) return path.join(root, ".next", "static", "media", m[1]);
    }
  }
  return null;
}

async function main() {
  const seed = buildSyntheticSeed() as unknown as {
    claim: { claimSentence: string };
  };
  const sentence = seed.claim.claimSentence;

  const serif = builtFont("Source Serif 4");
  const sans = builtFont("Inter");
  const serifFace = serif
    ? `@font-face{font-family:"CF Serif";src:url("file://${serif}") format("woff2");font-weight:200 900}`
    : "";
  const sansFace = sans
    ? `@font-face{font-family:"CF Sans";src:url("file://${sans}") format("woff2");font-weight:100 900}`
    : "";
  const serifStack = `"CF Serif", Georgia, "Times New Roman", serif`;
  const sansStack = `"CF Sans", system-ui, sans-serif`;

  const lockupSvg = readFileSync(
    path.join(root, "public", "brand", "lockup-horizontal.svg"),
    "utf8",
  )
    .replace(/width="[^"]*"/, "")
    .replace(/height="[^"]*"/, "");

  const html = `<!doctype html>
<html><head><meta charset="utf-8"><style>
${serifFace}
${sansFace}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1200px;height:630px;background:${T.paper};color:${T.ink};
  font-family:${sansStack};display:flex;flex-direction:column;
  justify-content:space-between;padding:48px 56px;overflow:hidden}
.top{display:flex;justify-content:space-between;align-items:center}
.lockup svg{height:30px;width:auto;display:block}
.url{font-size:15px;color:${T.muted};letter-spacing:0.01em}
.card{border:1px solid ${T.border};border-radius:16px;padding:44px 48px;
  background:${T.paper}}
.row{display:flex;gap:12px;align-items:center;margin-bottom:26px}
.badge{background:${T.successSubtle};color:${T.successEmphasis};
  font-size:13px;font-weight:600;letter-spacing:0.06em;padding:5px 12px;
  border-radius:6px}
.grade{font-size:13px;color:${T.subtle};letter-spacing:0.04em}
.headline{font-family:${serifStack};font-size:27px;line-height:1.45;
  font-weight:400;max-width:1000px}
.footer{display:flex;justify-content:space-between;align-items:center}
.synthetic{font-size:12.5px;color:${T.muted};font-style:italic}
.domain{font-family:${serifStack};font-size:17px;color:${T.ink}}
</style></head>
<body>
  <div class="top">
    <div class="lockup">${lockupSvg.replace(/currentColor/g, T.ink)}</div>
    <div class="url">Weekly divergence research for real-world-asset corridors</div>
  </div>
  <div class="card">
    <div class="row">
      <span class="badge">VERIFIED</span>
      <span class="grade">Evidence grade A</span>
    </div>
    <p class="headline">${sentence}</p>
  </div>
  <div class="footer">
    <div class="synthetic">${SYNTHETIC_LABEL}</div>
    <div class="domain">${PROD_URL.replace("https://", "")}</div>
  </div>
</body></html>`;

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 630 },
      deviceScaleFactor: 1,
    });
    await page.setContent(html, { waitUntil: "load" });
    await page.waitForTimeout(300); // font settle
    await page.screenshot({ path: out });
    console.log(`og-image written: ${out}`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
