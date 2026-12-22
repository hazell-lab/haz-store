import { expect, test } from "@playwright/test";
import { openPage, seedStorage } from "./helpers.js";

test.beforeEach(async ({ page }) => {
  await seedStorage(page, { cart: [{ id: 1, quantity: 1 }] });
});

test("the checkout fits a small phone with a large order", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openPage(page, "/checkout");
  // replaces the small bag saved before each test
  await page.evaluate(() => {
    const cart = [
      { id: 10, quantity: 4 },
      { id: 8, quantity: 6 },
    ];
    window.localStorage.setItem("HazStore3Cart", JSON.stringify(cart));
  });
  await page.reload();
  await expect(page.locator(".summary-toggle-total")).toHaveText(/117,790/);
  const toggle = page.locator(".summary-toggle");
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await expect(toggle).toBeVisible();
  expect(await overflow(), "summary folded").toBeLessThanOrEqual(0);
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  expect(await overflow(), "summary open").toBeLessThanOrEqual(0);
});

test("shows errors for an empty form and focuses the first one", async ({ page }) => {
  await openPage(page, "/checkout");
  await page.getByRole("button", { name: /place demo order/i }).click();
  await expect(page.getByLabel("Full name")).toBeFocused();
  await expect(page.getByLabel("Full name")).toHaveAttribute("aria-invalid", "true");
});

test("places a labelled demo order that survives a refresh", async ({ page }) => {
  await openPage(page, "/checkout");
  await page.getByLabel("Full name").fill("Test Buyer");
  await page.getByLabel("Email").fill("test@example.com");
  await page.getByLabel("Phone number").fill("012-345 6789");
  await page.getByLabel("Address").fill("1 Jalan Test");
  await page.getByLabel("City").fill("Shah Alam");
  await page.getByLabel("Postcode").fill("40000");
  await page.getByLabel("State").selectOption("Selangor");
  await page.getByRole("button", { name: /place demo order/i }).click();

  await expect(page.getByRole("button", { name: /placing demo order/i })).toBeDisabled();
  await expect(page.getByRole("heading", { name: "Thank you, Test Buyer." })).toBeVisible();
  await expect(page.getByText(/no payment was taken and nothing will be shipped/i)).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Thank you, Test Buyer." })).toBeVisible();
});

test("never asks for card details", async ({ page }) => {
  await openPage(page, "/checkout");
  await expect(page.getByLabel(/card number|cvv|expiry/i)).toHaveCount(0);
});

test("a demo order with the promo code shows up in the order history", async ({ page }) => {
  await openPage(page, "/checkout");
  // phones and tablets fold the order summary (with the promo code) away
  const summaryToggle = page.getByRole("button", { name: /items? RM/ });
  if (await summaryToggle.isVisible()) {
    await summaryToggle.click();
  }
  await page.getByLabel("Promo code").fill("HAZDEMO10");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("HAZDEMO10 applied")).toBeVisible();
  await page.getByLabel("Full name").fill("Test Buyer");
  await page.getByLabel("Email").fill("test@example.com");
  await page.getByLabel("Phone number").fill("012-345 6789");
  await page.getByLabel("Address").fill("1 Jalan Test");
  await page.getByLabel("City").fill("Shah Alam");
  await page.getByLabel("Postcode").fill("40000");
  await page.getByLabel("State").selectOption("Selangor");
  await page.getByRole("button", { name: /place demo order/i }).click();
  await page.getByRole("link", { name: "View demo orders" }).click();
  await expect(page.locator("main h1")).toHaveText("Demo orders");
  await expect(page.getByText(/Promo HAZDEMO10/)).toBeVisible();
});
