import { expect, test } from "@playwright/test";
import { openPage, watchErrors } from "./helpers.js";

const routes = [
  { path: "/", heading: "Haz Store, a demo electronics store" },
  { path: "/shop", heading: "The shop" },
  { path: "/product/1", heading: "AirPods Pro 3" },
  { path: "/cart", heading: /bag/i },
  { path: "/wishlist", heading: /wishlist|saved/i },
  { path: "/checkout", heading: "Almost yours." },
];

for (const route of routes) {
  test("loads " + route.path + " directly without errors", async ({ page }) => {
    const errors = watchErrors(page);
    await openPage(page, route.path);
    await expect(page.locator("main h1")).toHaveText(route.heading);
    expect(errors).toEqual([]);
  });
}

test("unknown links show the 404 page", async ({ page }) => {
  await openPage(page, "/does-not-exist");
  await expect(page).toHaveTitle(/page not found/i);
});

test("focus moves to the new page heading after navigation", async ({ page }) => {
  await openPage(page, "/shop");
  await page.locator("main").getByRole("link", { name: "WH-1000XM6" }).first().click();
  await expect(page.locator("main h1")).toHaveText("WH-1000XM6");
  await expect(page.locator("main h1")).toBeFocused();
  await expect(page).toHaveTitle("Sony WH-1000XM6 | Haz Store");
});

test("serves robots.txt and a sitemap with every product", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(await robots.text()).toContain("Sitemap:");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap.match(/<url>/g)).toHaveLength(22);
});

test("the page never scrolls sideways", async ({ page }) => {
  for (const path of ["/", "/shop", "/product/1", "/product/12", "/checkout"]) {
    await openPage(page, path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test("fixed app pages are served as their own file with their own title", async ({ request }) => {
  for (const [path, title] of [
    ["/shop", "Shop all products"],
    ["/cart", "Your bag"],
    ["/wishlist", "Wishlist"],
    ["/checkout", "Checkout"],
    ["/orders", "Demo orders"],
    ["/compare", "Compare products"],
  ]) {
    const response = await request.get(path);
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain("<title>" + title + " | Haz Store</title>");
  }
});

test("pages do not jump when the products arrive late", async ({ page }) => {
  await page.addInitScript(() => {
    window.shifts = [];
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) {
          window.shifts.push({ value: entry.value, moved: entry.sources.map((source) => source.node?.id || source.node?.className) });
        }
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.route("**/data/products.json", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    await route.continue();
  });
  for (const path of ["/", "/shop", "/product/11", "/compare"]) {
    await page.goto(path);
    // the loading state is on screen before the products are
    await expect(page.locator("main [role='status']").first()).toBeAttached();
    await expect(page.locator("main img, main .empty-state").first()).toBeVisible();
    await page.waitForTimeout(300);
    const shifts = await page.evaluate(() => window.shifts);
    const total = shifts.reduce((sum, shift) => sum + shift.value, 0);
    expect.soft(total, path + " " + JSON.stringify(shifts)).toBeLessThan(0.02);
  }
});
