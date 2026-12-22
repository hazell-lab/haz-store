import { expect, type Page, test } from "@playwright/test";
import { boxOf, canTap, isMobile, openPage } from "./helpers.ts";

const cards = (page: Page) => page.locator("main .product-grid .product-card");

test("category pills filter the products and update the link", async ({ page }) => {
  await openPage(page, "/shop");
  await expect(page.getByText("All 20 products")).toBeVisible();
  await page
    .getByRole("group", { name: "Filter by category" })
    .getByRole("button", { name: /headphones/i })
    .click();
  await expect(page).toHaveURL(/category=Headphones/);
  await expect(page.getByText(/products? match/)).toBeVisible();

  // the back button restores the previous results
  await page.goBack();
  await expect(page.getByText("All 20 products")).toBeVisible();
});

test("a shared link restores the filters and chips can be removed", async ({ page }) => {
  await openPage(page, "/shop?category=Headphones&sort=price-low");
  await expect(page.getByRole("button", { name: /remove filter/i })).toHaveCount(1);
  await expect(page.locator("#sortSelect")).toHaveValue("price-low");

  await page.getByRole("button", { name: /remove filter/i }).click();
  await expect(page.getByText("All 20 products")).toBeVisible();
  // clearing filters keeps the sort
  await expect(page).toHaveURL(/sort=price-low/);
});

test("search with no results shows an empty state that can be cleared", async ({ page }) => {
  await openPage(page, "/shop");
  await page.getByPlaceholder(/search by brand/i).fill("zzzz");
  await expect(page.getByText(/nothing matches that search/i)).toBeVisible();
  await page.getByRole("button", { name: "Clear all filters" }).click();
  await expect(page.getByText("All 20 products")).toBeVisible();
});

test("show more loads the next page of products", async ({ page }) => {
  await openPage(page, "/shop");
  const before = await cards(page).count();
  expect(before).toBeLessThan(20);
  await page.getByRole("button", { name: /show more products/i }).click();
  await expect.poll(() => cards(page).count()).toBeGreaterThan(before);
});

test("header search suggests products and opens one", async ({ page }) => {
  await openPage(page, "/");
  await page.getByRole("button", { name: "Search products" }).click();
  await page.keyboard.type("galaxy");
  await expect(page.getByRole("option").first()).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/product\/\d+/);
});

test("the mobile filter sheet opens and closes with escape", async ({ page }, testInfo) => {
  test.skip(!isMobile(testInfo), "mobile only");
  await openPage(page, "/shop");
  const toggle = page.locator("main").getByRole("button", { name: /^filters/i });
  await toggle.click();
  await expect(page.locator(".filter-panel.open")).toBeVisible();
  // several brands and a price slider (moved with the keyboard)
  await page.getByRole("checkbox", { name: /Logitech/ }).check();
  await page.getByRole("checkbox", { name: /Razer/ }).check();
  await expect(page).toHaveURL(/brand=Logitech%2CRazer/);
  await page.locator("#priceMax").focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page).toHaveURL(/max=\d+/);
  await page.keyboard.press("Escape");
  await expect(page.locator(".filter-panel.open")).toHaveCount(0);
  await expect(toggle).toBeFocused();
});

test("card controls have 44px touch targets and every colour can be reached", async ({ page }, testInfo) => {
  test.skip(!isMobile(testInfo), "mobile only");
  await openPage(page, "/shop");
  const card = cards(page)
    .filter({ has: page.locator("button.card-swatch:nth-child(5)") })
    .first();
  const swatch = card.locator("button.card-swatch");
  const add = card.locator(".quick-add");
  await add.scrollIntoViewIfNeeded();
  // measured by what a finger hits 21px from the middle, because the add button's target is larger than its outline
  for (const control of [swatch.first(), add]) {
    const reached = await control.evaluate((node) => {
      const box = node.getBoundingClientRect();
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      return [
        [x, y - 21],
        [x, y + 21],
        [x - 21, y],
        [x + 21, y],
      ].map(([left, top]) => node.contains(document.elementFromPoint(left, top)));
    });
    expect(reached).toEqual([true, true, true, true]);
  }
  // the last colour starts outside the row and is swiped to
  await swatch.last().click();
  await expect(swatch.last()).toHaveAttribute("aria-pressed", "true");
});

test("the sort menu shows its whole choice on a phone", async ({ page }) => {
  await openPage(page, "/shop?sort=price-low");
  const sort = page.locator(".sort-box select");
  for (const width of [320, 360, 390, 600]) {
    await page.setViewportSize({ width, height: 800 });
    const spare = await sort.evaluate((select: HTMLSelectElement) => {
      const style = getComputedStyle(select);
      const text = document.createElement("canvas").getContext("2d")!;
      text.font = style.font;
      const widest = Math.max(...[...select.options].map((option) => text.measureText(option.text).width));
      return select.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - widest;
    });
    expect.soft(spare, "room left at " + width).toBeGreaterThanOrEqual(0);
  }
});

test("clear filters stays in view on a short desktop window", async ({ page }) => {
  for (const height of [600, 700, 800]) {
    await page.setViewportSize({ width: 1280, height });
    await openPage(page, "/shop?brand=Apple&brand=Samsung");
    await expect(page.locator(".product-card").first()).toBeVisible();
    await page.evaluate(() => window.scrollTo({ top: 700, behavior: "instant" }));
    const panel = page.locator(".filter-panel");
    await expect.soft(panel.getByRole("button", { name: /clear/i }), "clear at " + height).toBeInViewport({ ratio: 1 });
    expect.soft(await canTap(panel.locator("select").last()), "last filter at " + height).toBe(true);
  }
});

test("the wall repaints for the chosen department and the filters stay where they are", async ({ page }) => {
  await openPage(page, "/shop");
  const wall = page.locator(".shop-wall");
  const pills = page.locator(".category-pills");
  await expect(wall.locator("h1")).toHaveText("The shop");
  const before = await boxOf(pills);
  const colour = await wall.evaluate((el) => getComputedStyle(el).backgroundColor);

  await openPage(page, "/shop?category=Smartphones,Smartwatches");
  await expect(wall.locator("h1")).toHaveText("Phones & watches");
  expect(await wall.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(colour);
  expect((await boxOf(pills)).y).toBe(before.y);

  // the name and the text never run into the products
  const copy = await wall.locator(".shop-wall-copy > *").evaluateAll((parts) =>
    parts.map((part) => {
      const range = document.createRange();
      range.selectNodeContents(part);
      const { right, bottom } = range.getBoundingClientRect();
      return { right, bottom };
    }),
  );
  const shelf = await boxOf(wall.locator(".shop-wall-shelf"));
  for (const part of copy) {
    expect(part.right <= shelf.x || part.bottom <= shelf.y).toBe(true);
  }
});
