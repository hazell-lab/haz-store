import AxeBuilder from "@axe-core/playwright";
import { type APIRequestContext, expect, type Page, test } from "@playwright/test";
import type { Order, Product } from "../src/types.ts";
import { fillCheckout, openPage, seedStorage } from "./helpers.ts";

// the shop together with its real server and database, both running on this computer.
// every test uses its own product, so none of them sees what another one bought
const API = "http://localhost:8788";

const stockOf = async (request: APIRequestContext, id: number) => ((await (await request.get(API + "/stock")).json()) as number[])[id];
const placeOrder = (page: Page) => page.getByRole("button", { name: /place demo order/i }).click();

// another customer buys this many of a product
async function someoneElseBuys(request: APIRequestContext, id: number, quantity: number) {
  const { products } = (await (await request.get("/data/products.json")).json()) as { products: Product[] };
  const product = products.find((item) => item.id === id)!;
  const option = product.options?.[0] ?? null;
  const response = await request.post(API + "/orders", {
    data: {
      requestId: crypto.randomUUID(),
      payment: "Online banking",
      promoCode: null,
      total: (option?.price ?? product.price) * quantity,
      items: [{ id, colour: product.colours?.[0]?.name ?? null, option: option?.label ?? null, quantity }],
    },
  });
  expect(response.status()).toBe(201);
}

// one after the other, because filling the shelves would undo what a test next to it bought
test.describe.configure({ mode: "serial" });

// the nightly job fills the shelves, so a second run starts like the first
test.beforeAll(async ({ request }) => {
  expect((await request.get(API + "/__scheduled?cron=0+19+*+*+*")).ok()).toBe(true);
});

test("an order is placed on the server without anything personal", async ({ page, request }) => {
  const before = await stockOf(request, 11);
  await seedStorage(page, { cart: [{ id: 11, quantity: 2 }] });
  let questions = 0;
  page.on("request", (item) => (questions += item.url() === API + "/stock" ? 1 : 0));
  await openPage(page, "/checkout");
  await expect(page.getByText("Orders without an account are deleted after 30 days.")).toBeVisible();
  await fillCheckout(page);
  expect(questions).toBe(1);
  const sent = page.waitForRequest((item) => item.url() === API + "/orders" && item.method() === "POST");
  await placeOrder(page);

  await expect(page.getByRole("heading", { name: "Thank you, Test Buyer." })).toBeVisible();
  const body = (await sent).postData() ?? "";
  expect(Object.keys(JSON.parse(body)).sort()).toEqual(["items", "payment", "promoCode", "requestId", "total"]);
  expect(body).not.toMatch(/Test Buyer|example\.com|Jalan|40000/);
  expect(await stockOf(request, 11)).toBe(before - 2);

  await page.getByRole("link", { name: "View demo orders" }).click();
  await expect(page.getByRole("heading", { name: /^HAZ-/ })).toBeVisible();
});

test("someone else buying first is explained, and the bag holds what is left", async ({ page, request }) => {
  const left = await stockOf(request, 13);
  await seedStorage(page, { cart: [{ id: 13, quantity: 2 }] });
  await openPage(page, "/checkout");
  await fillCheckout(page);
  await someoneElseBuys(request, 13, left - 1);
  await placeOrder(page);

  await expect(page.getByRole("alert").getByText(/not enough left/i)).toBeVisible();
  await expect(page.locator(".summary-item")).toContainText("quantity 1");
  await expect(page.getByLabel("Full name")).toHaveValue("Test Buyer");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await placeOrder(page);
  await expect(page.getByRole("heading", { name: "Thank you, Test Buyer." })).toBeVisible();
  expect(await stockOf(request, 13)).toBe(0);
});

test("a lost answer never becomes a second order", async ({ page, request }) => {
  const before = await stockOf(request, 9);
  let first: Order | undefined;
  await page.route(API + "/orders", async (route) => {
    if (first || route.request().method() !== "POST") {
      await route.continue();
      return;
    }
    // the server takes the order, but its answer never arrives
    first = (await (await route.fetch()).json()) as Order;
    await route.abort();
  });
  await seedStorage(page, { cart: [{ id: 9, quantity: 1 }] });
  await openPage(page, "/checkout");
  await fillCheckout(page);
  await placeOrder(page);
  await expect(page.getByRole("alert").getByText(/could not be reached/i)).toBeVisible();

  await placeOrder(page);
  await expect(page.getByRole("heading", { name: "Thank you, Test Buyer." })).toBeVisible();
  await expect(page.locator(".order-meta")).toContainText(first!.number);
  expect(await stockOf(request, 9)).toBe(before - 1);
});

test("the shop stays open when the server is away, but no order is pretended", async ({ page }) => {
  await page.route(API + "/**", (route) => route.abort());
  await seedStorage(page, { cart: [{ id: 1, quantity: 1 }] });
  await openPage(page, "/checkout");
  await fillCheckout(page);
  await placeOrder(page);
  await expect(page.getByRole("alert").getByText(/could not be reached/i)).toBeVisible();
  await expect(page.locator(".summary-item")).toHaveCount(1);
  await openPage(page, "/orders");
  await expect(page.getByText("No demo orders yet.")).toBeVisible();
});

test("a bag saved earlier says so when it shrinks to the live stock", async ({ page, request }) => {
  const left = await stockOf(request, 6);
  await someoneElseBuys(request, 6, left - 1);
  await seedStorage(page, { cart: [{ id: 6, quantity: 3 }] });
  await openPage(page, "/cart");
  await expect(page.getByText("Your bag was changed to match what is in stock")).toBeVisible();
});
