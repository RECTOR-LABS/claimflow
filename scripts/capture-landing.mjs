#!/usr/bin/env node
// Landing capture (plan Task 22/25a, dark-default register per design.md):
// screenshots the public front door at 1280x800 in the locked dark register
// (default) and the derived light counterpart (removing `.dark`) so the
// batch-boundary design reviews and submission shots come from one
// known-good command. Local tooling only — points at a locally running build.
//
// Usage: node scripts/capture-landing.mjs [--url http://localhost:3000] [--out docs/design/shots]

import { mkdirSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const base = arg("url", "http://localhost:3000").replace(/\/$/, "");
const out = resolve(arg("out", "docs/design/shots"));
const width = Number(arg("width", "1280"));
const height = Number(arg("height", "800"));

mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(`${base}/`, { waitUntil: "networkidle" });

  const dark = resolve(out, `landing-${width}x${height}-dark.png`);
  await page.screenshot({ path: dark });
  console.log(`captured ${dark}`);

  // Light counterpart: the shared token file keys the counterpart theme off
  // the absence of `.dark` on <html>.
  await page.evaluate(() => document.documentElement.classList.remove("dark"));
  await page.waitForTimeout(100);
  const light = resolve(out, `landing-${width}x${height}-light.png`);
  await page.screenshot({ path: light });
  console.log(`captured ${light}`);

  // Cheap size guard so a runaway shot never lands in the repo unnoticed.
  for (const path of [dark, light]) {
    if (statSync(path).size === 0) {
      throw new Error(`capture produced an empty file: ${path}`);
    }
  }
} finally {
  await browser.close();
}
