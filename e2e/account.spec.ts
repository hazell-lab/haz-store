import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { fillCheckout, openPage, seedStorage } from "./helpers.ts";

// real passkeys in a real browser, with chrome's built-in pretend fingerprint reader
const API = "http://localhost:8788";

async function addFingerprintReader(page: Page) {
  const devtools = await page.context().newCDPSession(page);
  await devtools.send("WebAuthn.enable");
  const { authenticatorId } = await devtools.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
  return { refuse: () => devtools.send("WebAuthn.setUserVerified", { authenticatorId, isUserVerified: false }) };
}

const title = (page: Page, name: string) => page.getByRole("heading", { name, level: 2 });
const button = (page: Page, name: string) => page.getByRole("main").getByRole("button", { name, exact: true });

test("an account keeps an order after signing out and in again, and can be deleted", async ({ page }) => {
  await addFingerprintReader(page);
  await seedStorage(page, { cart: [{ id: 1, quantity: 1 }] });
  await openPage(page, "/orders");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await button(page, "Create account").click();
  await expect(title(page, "You are signed in")).toBeFocused();

  await openPage(page, "/checkout");
  await expect(page.getByText("This order will be kept in your account")).toBeVisible();
  await fillCheckout(page);
  await page.getByRole("button", { name: /place demo order/i }).click();
  await expect(page.getByRole("heading", { name: "Thank you, Test Buyer." })).toBeVisible();
  await page.getByRole("link", { name: "View demo orders" }).click();
  const order = page.getByRole("heading", { name: /^HAZ-/ });
  await expect(order).toBeVisible();
  const number = await order.innerText();

  await button(page, "Sign out").click();
  await expect(title(page, "Keep your orders")).toBeFocused();
  await expect(order).toHaveCount(0);

  await button(page, "Sign in").click();
  await expect(order).toHaveText(number);
  await page.reload();
  await expect(order).toHaveText(number);

  await button(page, "Delete account").click();
  await expect(page.getByText(/this cannot be undone/i)).toBeFocused();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await button(page, "Keep account").click();
  await expect(button(page, "Delete account")).toBeFocused();
  await button(page, "Delete account").click();
  await button(page, "Delete account").click();
  await expect(title(page, "Keep your orders")).toBeVisible();
  await expect(order).toHaveCount(0);

  await button(page, "Sign in").click();
  await expect(page.getByRole("alert").getByText(/may have been deleted/)).toBeVisible();
});

test("signing in at checkout keeps the filled in form", async ({ page }) => {
  await addFingerprintReader(page);
  await seedStorage(page, { cart: [{ id: 1, quantity: 1 }] });
  await openPage(page, "/orders");
  await button(page, "Create account").click();
  await button(page, "Sign out").click();
  await openPage(page, "/checkout");
  await fillCheckout(page);
  await button(page, "Sign in with your passkey").click();
  await expect(page.getByText("This order will be kept in your account")).toBeVisible();
  await expect(page.getByLabel("Full name")).toHaveValue("Test Buyer");
});

test("a refused fingerprint and a server that is away are explained", async ({ page }) => {
  const reader = await addFingerprintReader(page);
  await openPage(page, "/orders");
  await reader.refuse();
  await button(page, "Create account").click();
  await expect(page.getByRole("alert").getByText(/no passkey was used/i)).toBeVisible();
  await page.route(API + "/**", (route) => route.abort());
  await button(page, "Create account").click();
  await expect(page.getByRole("alert").getByText(/could not be reached/i)).toBeVisible();
});

test("someone signed out elsewhere is told, and no order is placed", async ({ page }) => {
  await page.addInitScript((token) => {
    if (!window.localStorage.getItem("HazStore3Session")) window.localStorage.setItem("HazStore3Session", JSON.stringify(token));
  }, "x".repeat(43));
  // the first look at the orders would already notice
  await page.route(API + "/orders", (route) => (route.request().method() === "GET" ? route.abort() : route.continue()));
  await seedStorage(page, { cart: [{ id: 1, quantity: 1 }] });
  await openPage(page, "/checkout");
  await fillCheckout(page);
  await page.getByRole("button", { name: /place demo order/i }).click();
  await expect(page.getByRole("alert").getByText(/you were signed out/i)).toBeVisible();
  await expect(page.getByText("Have an account?")).toBeVisible();
});
