import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";

const ROOT = new URL(".", import.meta.url).pathname;
const BASE = "http://localhost:3000";
const VIEW = { width: 1280, height: 800 };

// Dev env for the editor login (values never printed).
for (const line of readFileSync(`${ROOT}dev.env`, "utf8").split("\n")) {
  const m = /^([A-Z_]+)=(.*)$/.exec(line);
  if (m) process.env[m[1]] ??= m[2];
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Recording contexts get the editor session cookie pre-installed (login happens
 * in a throwaway context — nothing is typed on camera). */
async function editorCookie() {
  const b = await chromium.launch();
  const ctx = await b.newContext({ baseURL: BASE });
  const page = await ctx.newPage();
  const res = await page.request.post(`${BASE}/api/editor/login`, {
    data: { password: process.env.EDITOR_PASSWORD },
  });
  if (!res.ok()) throw new Error(`editor login failed: ${res.status()}`);
  const cookies = await ctx.cookies(BASE);
  await b.close();
  return cookies;
}

async function recordBeat(browser, name, cookies, run) {
  const ctx = await browser.newContext({
    viewport: VIEW,
    recordVideo: { dir: `${ROOT}capture`, size: VIEW },
    ...(cookies ? { storageState: { cookies } } : {}),
  });
  const page = await ctx.newPage();
  await run(page);
  await ctx.close(); // flush video
  console.log(`beat ${name} recorded`);
}

// Slow, deliberate cursor drift toward an element (one anchor per beat).
async function driftTo(page, selector, steps = 8) {
  const el = typeof selector === "string" ? page.locator(selector).first() : selector;
  await el.scrollIntoViewIfNeeded();
  const box = await el.boundingBox();
  if (!box) return;
  const tx = box.x + box.width / 2;
  const ty = box.y + Math.min(box.height / 2, 40);
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(tx * (i / steps) + 640 * (1 - i / steps), ty * (i / steps) + 300 * (1 - i / steps));
    await sleep(180);
  }
  await page.mouse.move(tx, ty);
}

const only = process.argv[2] ?? "all";
const browser = await chromium.launch();
const cookies = await editorCookie();

const beats = {
  "1": { secs: 20, run: async (page) => {
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await driftTo(page, "main p, main h1");
    await sleep(15000);
  }},
  "2": { secs: 25, run: async (page) => {
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await driftTo(page, 'a[href*="/rwa/"]');
    await sleep(4000);
    await page.locator('a[href*="/rwa/synthetic-gold"]').first().click();
    await page.waitForURL("**/rwa/synthetic-gold");
    await page.waitForLoadState("networkidle");
    await driftTo(page, 'a[href*="/rwa/"]');
    await sleep(16000);
  }},
  "3": { secs: 25, run: async (page) => {
    await page.goto(`${BASE}/rwa/synthetic-gold`, { waitUntil: "networkidle" });
    await driftTo(page, "section table, section h2");
    await sleep(23000);
  }},
  "4": { secs: 25, run: async (page) => {
    await page.goto(`${BASE}/rwa/synthetic-gold`, { waitUntil: "networkidle" });
    await page.getByRole("heading", { name: "Evaluation status" }).scrollIntoViewIfNeeded();
    await driftTo(page, "text=Evaluation status");
    await sleep(12000);
    await page.goto(`${BASE}/evidence/seed-demo-001`, { waitUntil: "networkidle" });
    await sleep(9000);
  }},
  "5": { secs: 25, run: async (page) => {
    await page.goto(`${BASE}/evidence/seed-demo-001`, { waitUntil: "networkidle" });
    await sleep(3000);
    for (const label of ["Quote check", "Mint check"]) {
      const btn = page.getByText(label, { exact: false }).first();
      await btn.scrollIntoViewIfNeeded();
      await driftTo(page, `text=${label}`);
      await btn.click();
      await sleep(2000);
    }
    await sleep(12000);
  }},
  "6": { secs: 20, run: async (page) => {
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await driftTo(page, "main section article, main section li, main section > div");
    // Shot list beat 6: open the blocked members' Technical detail
    // disclosures on camera — the enum code + exact datum, one click each.
    const detail = page.getByText("Technical detail");
    const staleRow = detail.nth(1);
    await staleRow.scrollIntoViewIfNeeded();
    await driftTo(page, staleRow);
    await staleRow.click();
    await sleep(2500);
    const noRouteRow = detail.nth(2);
    await noRouteRow.scrollIntoViewIfNeeded();
    await driftTo(page, noRouteRow);
    await noRouteRow.click();
    await sleep(2500);
    await page.goto(`${BASE}/editor/editions/2026-12-07`, { waitUntil: "networkidle" });
    await driftTo(page, "main h1");
    await sleep(10000);
  }},
  "7": { secs: 20, run: async (page) => {
    await page.goto(`${BASE}/claims/seed-demo-001`, { waitUntil: "networkidle" });
    await driftTo(page, "main h1, main p");
    await sleep(9000);
    await page.goto(`${BASE}/editions/2026-12-07`, { waitUntil: "networkidle" });
    await driftTo(page, "main h1");
    await sleep(8000);
  }},
  "8": { secs: 15, run: async (page) => {
    await page.goto(`${BASE}/evidence/seed-demo-001.json`, { waitUntil: "networkidle" });
    await sleep(5000);
    await page.goto(`${BASE}/embed/seed-demo-001`, { waitUntil: "networkidle" });
    await sleep(4000);
    await page.reload({ waitUntil: "networkidle" });
    await sleep(5000);
  }},
  "9": { secs: 5, run: async (page) => {
    // Shot list beat 9: the repository's README as the forge renders it —
    // the rendered README preview on the public repo page, not raw markdown.
    await page.goto("https://github.com/RECTOR-LABS/claimflow", { waitUntil: "load" });
    await page.waitForLoadState("networkidle");
    await driftTo(page, "article h1");
    await sleep(6000);
    await page.getByText("conservative full evaluation uses at most 25 external calls").first().scrollIntoViewIfNeeded();
    await sleep(4500);
  }},
};

writeFileSync(`${ROOT}editor-cookie.json`, JSON.stringify(cookies));
for (const [name, beat] of Object.entries(beats)) {
  if (only !== "all" && only !== name) continue;
  await recordBeat(browser, name, name === "6" ? cookies : null, beat.run);
}
await browser.close();
console.log("done");
