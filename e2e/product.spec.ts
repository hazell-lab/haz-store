import { expect, test } from "@playwright/test";
import { boxOf, isMobile, openPage } from "./helpers.ts";

test("the gallery shows another view of the product", async ({ page }) => {
  await openPage(page, "/product/6");
  const side = page.getByRole("button", { name: /^Side:/ });
  await side.click();
  await expect(side).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".pdp-plate img")).toHaveAttribute("src", /jbl-charge-6-black-side\.webp$/);
});

test("choosing a colour shows that colour's photo and keeps it in the link", async ({ page }) => {
  await openPage(page, "/product/11");
  await page.getByRole("radio", { name: "Burgundy" }).check();
  await expect(page).toHaveURL(/colour=Burgundy/);
  await expect(page.locator(".pdp-plate img")).toHaveAttribute("src", /iphone-18-pro-burgundy\.webp$/);
  await page.reload();
  await expect(page.getByRole("radio", { name: "Burgundy" })).toBeChecked();
});

test("the comparison moves one product at a time on a phone", async ({ page }, testInfo) => {
  test.skip(!isMobile(testInfo), "mobile only");
  await openPage(page, "/product/7");
  const status = page.locator(".compare-status");
  const next = page.getByRole("button", { name: "Next product" });
  await expect(status).toHaveText("Showing MacBook Air 13-inch (M5), 1 of 3");
  await expect(page.getByRole("button", { name: "Previous product" })).toBeDisabled();
  await next.click();
  await expect(status).toHaveText("Showing MacBook Pro 14-inch (M6), 2 of 3");
  await next.click();
  await expect(status).toHaveText("Showing ROG Zephyrus G16 (2026), 3 of 3");
  await expect(next).toBeDisabled();
  // the row names stay in view while the products move under them
  const label = page.locator(".pdp-compare tbody th").first();
  await expect(label).toBeInViewport();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("the comparison needs no scrolling help on a wide screen", async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), "desktop only");
  await openPage(page, "/product/7");
  await expect(page.locator(".pdp-compare table")).toBeVisible();
  await expect(page.locator(".compare-status")).toHaveCount(0);
});

test("the zoomed photo follows the pointer", async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), "needs a mouse");
  await openPage(page, "/product/11");
  const frame = page.locator(".zoom-frame");
  const box = await boxOf(frame);
  const zoomX = () => frame.evaluate((node) => Math.round(parseFloat(node.style.getPropertyValue("--zx"))));
  await page.mouse.click(box.x + box.width * 0.25, box.y + box.height / 2);
  expect(await zoomX()).toBe(25);
  await page.mouse.move(box.x + box.width * 0.75, box.y + box.height / 2);
  await expect.poll(zoomX).toBe(75);
});
