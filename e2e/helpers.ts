import { expect, type Locator, type Page, type TestInfo } from "@playwright/test";

// open a page and wait for its main heading (pages load lazily)
export async function openPage(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator("main h1")).toBeVisible();
}

// collect console errors, page errors and failed requests
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("requestfailed", (request) => errors.push("request failed: " + request.url()));
  return errors;
}

interface SavedData {
  cart?: unknown[];
  wishlist?: number[];
  recent?: number[];
  compare?: number[];
  theme?: "light" | "dark";
}

// put saved data in local storage before the app starts
export async function seedStorage(page: Page, { cart, wishlist, recent, compare, theme }: SavedData = {}) {
  await page.addInitScript(
    (data) => {
      // only seed once per tab, so reloads keep what the test changed
      if (window.sessionStorage.getItem("e2e-seeded")) {
        return;
      }
      window.sessionStorage.setItem("e2e-seeded", "1");
      if (data.cart) window.localStorage.setItem("HazStore3Cart", JSON.stringify(data.cart));
      if (data.wishlist) window.localStorage.setItem("HazStore3Wishlist", JSON.stringify(data.wishlist));
      if (data.recent) window.localStorage.setItem("HazStore3Recent", JSON.stringify(data.recent));
      if (data.compare) window.localStorage.setItem("HazStore3Compare", JSON.stringify(data.compare));
      if (data.theme) window.localStorage.setItem("HazStoreTheme", data.theme);
    },
    { cart, wishlist, recent, compare, theme },
  );
}

export async function fillCheckout(page: Page) {
  await page.getByLabel("Full name").fill("Test Buyer");
  await page.getByLabel("Email").fill("test@example.com");
  await page.getByLabel("Phone number").fill("012-345 6789");
  await page.getByLabel("Address").fill("1 Jalan Test");
  await page.getByLabel("City").fill("Shah Alam");
  await page.getByLabel("Postcode").fill("40000");
  await page.getByLabel("State").selectOption("Selangor");
}

export function isMobile(testInfo: TestInfo) {
  return testInfo.project.name === "mobile";
}

// where an element is on the page, failing clearly when it is not shown
export async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not visible: " + locator);
  return box;
}

// scroll to a control the way a person would, then check a tap in its middle reaches it
export async function canTap(locator: Locator) {
  return locator.evaluate((node) => {
    node.scrollIntoView({ block: "center", behavior: "instant" });
    const box = node.getBoundingClientRect();
    return node.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
  });
}
