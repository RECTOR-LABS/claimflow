/**
 * Favicon raster set from the approved brand mark (plan Task 41, SPEC-UIUX
 * §12): deterministic SVG → PNG at the exact deliverable sizes.
 *
 * Sources: `src/app/icon.svg` (tile favicon, ink-on-paper light-default) and
 * `public/brand/monogram.svg`. Outputs are committed; rerun with
 * `pnpm tsx scripts/build-favicons.ts` to regenerate.
 *
 * Token colors are the pinned oklch values from `styles/tokens.css`
 * converted to hex once (rasterization has no CSS-var context):
 *   paper  oklch(0.977 0.005 85) → #F9F7F4
 *   ink    oklch(0.24 0.007 85)  → #211F1C
 */
import { mkdirSync } from "node:fs";
import { copyFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import type { Sharp } from "sharp";
import sharpIco from "sharp-ico";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const brand = path.join(root, "public", "brand");
const docs = path.join(root, "docs", "design", "brand");

const iconSvg = path.join(root, "src", "app", "icon.svg");

/** Maskable safe zone: the glyph lives in the central 80% of the canvas. */
async function renderMaskable(size: number): Promise<Sharp> {
  const glyph = await sharp(iconSvg)
    .resize(Math.round(size * 0.8), Math.round(size * 0.8))
    .png()
    .toBuffer();
  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      // Paper token oklch(0.977 0.005 85) — the glyph tile carries the
      // rounded shape; the maskable canvas stays flat paper.
      background: { r: 249, g: 247, b: 244, alpha: 1 },
    },
  }).composite([{ input: glyph, gravity: "centre" }]);
}

async function main() {
  mkdirSync(brand, { recursive: true });

  // apple-touch-icon 180×180 (opaque paper background, no rounded corners —
  // iOS masks it). The copy under src/app is the Next apple-icon file
  // convention, so the framework emits the apple-touch-icon link.
  const applePng = await sharp(iconSvg)
    .resize(180, 180, { fit: "cover" })
    .flatten({ background: { r: 249, g: 247, b: 244 } })
    .png()
    .toBuffer();
  await sharp(applePng).toFile(path.join(brand, "apple-touch-icon.png"));
  await sharp(applePng).toFile(path.join(root, "src", "app", "apple-icon.png"));

  // Maskable PWA icons.
  await (await renderMaskable(192)).png().toFile(path.join(brand, "icon-192-maskable.png"));
  await (await renderMaskable(512)).png().toFile(path.join(brand, "icon-512-maskable.png"));

  // favicon.ico: 16px + 32px frames.
  const frames = await Promise.all(
    [16, 32].map((s) =>
      sharp(iconSvg)
        .resize(s, s)
        .png()
        .toBuffer(),
    ),
  );
  const icoPath = path.join(brand, "favicon.ico");
  await sharpIco.sharpsToIco(
    frames.map((b) => sharp(b)),
    icoPath,
  );
  // The copy under src/app is the Next favicon file convention: it serves
  // /favicon.ico (Safari's default tab fetch — SVG favicons are ignored
  // there) and emits the sizes=16x16 icon link.
  await copyFile(icoPath, path.join(root, "src", "app", "favicon.ico"));

  // 16px legibility evidence: the exact 16px frame, plus a 4× view of the
  // same frame so the committed check shows pixel-level letterforms.
  await sharp(frames[0]).toFile(path.join(docs, "favicon-16px.png"));
  await sharp(frames[0])
    .resize(64, 64, { kernel: "nearest" })
    .toFile(path.join(docs, "favicon-16px-4x.png"));

  const meta = await sharp(path.join(brand, "icon-512-maskable.png")).metadata();
  console.log(
    `favicon set written: ico(16+32), apple-touch 180, maskable ${meta.width}×${meta.height}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
