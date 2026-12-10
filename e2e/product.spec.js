import { expect, test } from "@playwright/test";
import { isMobile, openPage } from "./helpers.js";

test("the gallery shows a second angle of the product", async ({ page }) => {
  await openPage(page, "/product/4");
  const closed = page.getByRole("button", { name: /^Closed:/ });
  await closed.click();
  await expect(closed).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".pdp-plate img")).toHaveAttribute("src", /product-4-angle\.svg$/);
});

test("the comparison moves one product at a time on a phone", async ({ page }, testInfo) => {
  test.skip(!isMobile(testInfo), "mobile only");
  await openPage(page, "/product/4");
  const status = page.locator(".compare-status");
  const next = page.getByRole("button", { name: "Next product" });
  await expect(status).toHaveText("Showing Aero Slim Laptop 14, 1 of 3");
  await expect(page.getByRole("button", { name: "Previous product" })).toBeDisabled();
  await next.click();
  await expect(status).toHaveText("Showing Aero Book 15 Creator, 2 of 3");
  await next.click();
  await expect(status).toHaveText("Showing Nova Go Laptop 13, 3 of 3");
  await expect(next).toBeDisabled();
  // the row names stay in view while the products move under them
  const label = page.locator(".pdp-compare tbody th").first();
  await expect(label).toBeInViewport();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("the comparison needs no scrolling help on a wide screen", async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), "desktop only");
  await openPage(page, "/product/4");
  await expect(page.locator(".pdp-compare table")).toBeVisible();
  await expect(page.locator(".compare-status")).toHaveCount(0);
});
