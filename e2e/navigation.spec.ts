import { expect, type Locator, test } from "@playwright/test";
import { boxOf, isMobile, openPage, seedStorage, watchErrors } from "./helpers.ts";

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

// chrome reports these, but the dom types do not have them yet
interface LayoutShift extends PerformanceEntry {
  value: number;
  hadRecentInput: boolean;
  sources: { node: Element | null }[];
}

declare global {
  interface Window {
    shifts: { value: number; moved: string[] }[];
  }
}

test("pages do not jump when the products arrive late", async ({ page }) => {
  await page.addInitScript(() => {
    window.shifts = [];
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as LayoutShift[]) {
        if (!entry.hadRecentInput) {
          window.shifts.push({ value: entry.value, moved: entry.sources.map((source) => source.node?.id || source.node?.className || "") });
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

test("compare, wishlist and the missing page fit a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedStorage(page, { wishlist: [2, 5, 1], compare: [7, 8, 10] });

  await openPage(page, "/compare");
  await expect(page.locator(".compare-table thead img")).toHaveCount(3);
  const sizes = await page.evaluate(() => {
    const table = document.querySelector(".compare-scroll")!;
    const root = document.documentElement;
    return { page: root.scrollWidth - root.clientWidth, table: table.scrollWidth - table.clientWidth };
  });
  expect.soft(sizes.page, "only the table scrolls").toBeLessThanOrEqual(0);
  expect.soft(sizes.table, "the third product is still reachable").toBeGreaterThan(0);

  await openPage(page, "/wishlist");
  const items = page.locator(".wishlist-list > li");
  await expect(items).toHaveCount(3);
  for (const item of await items.all()) {
    await expectGap(item.getByRole("button").first(), item.getByRole("button").last());
  }

  await openPage(page, "/not-a-page");
  const main = page.locator("main");
  await expectGap(main.getByRole("link", { name: "Shop all products" }), main.getByRole("link", { name: "Back to home" }));
});

// two controls side by side or stacked, with room between them
async function expectGap(first: Locator, second: Locator) {
  const a = await boxOf(first);
  const b = await boxOf(second);
  const gap = Math.max(b.x - (a.x + a.width), b.y - (a.y + a.height));
  expect.soft(gap, (await first.innerText()) + " / " + (await second.innerText())).toBeGreaterThanOrEqual(8);
}

test("links to the price section land on it, from outside and from the page itself", async ({ page }) => {
  // the heading ends up on screen and stays there, although the sections above it are built and sized late
  const title = page.getByRole("heading", { name: "Prices you can check" });
  await page.goto("/#prices");
  await expect(title).toBeInViewport();
  await page.waitForTimeout(800);
  await expect(title).toBeInViewport();

  await openPage(page, "/shop");
  await page.getByRole("link", { name: "About prices" }).click();
  await expect(title).toBeInViewport();
  await page.waitForTimeout(800);
  await expect(title).toBeInViewport();
});

test("the catalog is asked for early and only once", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => request.url().endsWith("/data/products.json") && requests.push(request.url()));
  await openPage(page, "/");
  await expect(page.locator(".stage-item")).toHaveCount(6);
  await expect(page.locator('link[rel="preload"][as="fetch"]')).toHaveCount(1);
  expect(requests).toHaveLength(1);
});

test("the orders are one step away in the header or the menu", async ({ page }, testInfo) => {
  await openPage(page, "/shop");
  if (isMobile(testInfo)) {
    await page.getByRole("button", { name: "Toggle menu" }).click();
  }
  await page.getByRole("banner").getByRole("link", { name: "Demo orders" }).click();
  await expect(page.locator("main h1")).toHaveText("Demo orders");
});
