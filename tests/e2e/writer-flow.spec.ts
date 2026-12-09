import { expect, test } from "@playwright/test";

// The writer flow e2e (plan Task 37, local-only): the five-minute walk a
// reader (and the demo) takes — watchlist → workspace → evaluation → claim
// → evidence — with every screen rendering its designed state, plus the
// forced STALE_CACHE failure path, plus the embed payload checks in a real
// browser. Run manually: `pnpm build && pnpm start` with a local seeded
// Postgres (tests/e2e/seed-local.ts), then `pnpm exec playwright test`.

const GOLD = "synthetic-gold";
const SEED_CLAIM = "seed-demo-001";
const STALE_CLAIM = "claim-stale-cache-e2e";

const STALE_CACHE_COPY =
  "Only a stale cached response is available — it can be inspected but cannot create a new live claim.";

test("five minute writer flow", async ({ page }) => {
  // 1. The watchlist front door: three members, one designed state each.
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "ClaimFlow" })).toBeVisible();
  await expect(page.getByText("Claim detected")).toBeVisible();
  await expect(page.getByText(STALE_CACHE_COPY).first()).toBeVisible();
  await expect(page.getByTestId("watchlist-summary")).toContainText(
    "each for a named reason",
  );

  // 2. A row links into its workspace (SPEC-FE §3).
  await page.getByRole("link", { name: GOLD }).click();
  await expect(page).toHaveURL(new RegExp(`/rwa/${GOLD}$`));
  await expect(page.getByRole("heading", { name: "Synthetic Gold" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Cohort review" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Evaluation status" })).toBeVisible();
  await expect(page.getByText("Passed every gate").first()).toBeVisible();

  // 3. The claim card for the published seed claim.
  await page.goto(`/claims/${SEED_CLAIM}`);
  await expect(page.getByTestId("claim-card")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "cumulative path",
  );

  // 4. Evidence: the card links to the pinned bundle's inspector.
  await page.getByRole("link", { name: "Evidence bundle" }).click();
  await expect(page).toHaveURL(new RegExp(`/evidence/${SEED_CLAIM}$`));
  await expect(page.getByTestId("publication-head")).toBeVisible();

  // 5. The forced failure path: the seeded STALE_CACHE claim renders its
  //    gallery state — never a card, never a blank.
  await page.goto(`/claims/${STALE_CLAIM}`);
  await expect(page.getByText(STALE_CACHE_COPY)).toBeVisible();
  await expect(page.getByTestId("claim-card")).toHaveCount(0);
});

test("embed has zero script tags in a real browser", async ({ page }) => {
  const response = await page.goto(`/embed/${SEED_CLAIM}`);
  expect(response?.status()).toBe(200);
  const counts = await page.evaluate(() => ({
    scripts: document.querySelectorAll("script").length,
    flightData: document.querySelectorAll("[data-next-fetch], #__next_f").length,
    styleElements: document.querySelectorAll("style").length,
    styleAttributes: document.querySelectorAll("[style]").length,
  }));
  expect(counts.scripts).toBe(0);
  expect(counts.flightData).toBe(0);
  expect(counts.styleElements).toBe(0);
  expect(counts.styleAttributes).toBe(0);
});

test("embed fits 360px without horizontal scroll", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`/embed/${SEED_CLAIM}`);
  const scrollWidth = await page.evaluate(
    () => document.documentElement.scrollWidth,
  );
  expect(scrollWidth).toBeLessThanOrEqual(360);
});
