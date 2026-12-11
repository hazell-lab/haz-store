import { expect, test } from "@playwright/test";
import { isMobile, openPage } from "./helpers.js";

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
