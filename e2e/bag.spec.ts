import { expect, test } from "@playwright/test";
import { boxOf, canTap, openPage, seedStorage } from "./helpers.ts";

test("adding from a product page fills the bag drawer with correct totals", async ({ page }) => {
  await openPage(page, "/product/1");
  await page.locator("main").getByRole("button", { name: "Increase quantity" }).first().click();
  await page
    .locator("main")
    .getByRole("button", { name: /add to bag/i })
    .first()
    .click();
  await expect(page.getByText("2 already in your bag")).toBeVisible();

  const bagButton = page.getByRole("button", { name: "Bag, 2 items" });
  await bagButton.click();
  const drawer = page.getByRole("dialog", { name: /bag/i });
  await expect(drawer).toBeVisible();
  // 2 x RM999 = RM1,998, free shipping from RM1,000
  await expect(drawer.getByText("RM1,998.00").first()).toBeVisible();
  await expect(drawer.getByText("White", { exact: true })).toBeVisible();

  // focus is inside the drawer and escape gives it back
  await expect.poll(() => drawer.evaluate((node) => node.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(bagButton).toBeFocused();
});

test("quantity cannot go past the stock", async ({ page }) => {
  // product 1 has 18 in stock
  await seedStorage(page, { cart: [{ id: 1, quantity: 18 }] });
  await openPage(page, "/product/1");
  // desktop shows the full button, phones the sticky buy bar
  const button = page
    .locator("main")
    .getByRole("button", { name: /all (stock is )?in your bag/i })
    .filter({ visible: true })
    .first();
  await expect(button).toBeDisabled();
});

test("the bag survives a reload and the bag page updates totals", async ({ page }) => {
  await seedStorage(page, { cart: [{ id: 12, quantity: 1 }] });
  await openPage(page, "/cart");
  const main = page.locator("main");
  await main
    .getByRole("button", { name: /increase quantity/i })
    .first()
    .click();
  await expect(main.getByTestId("qty-value").first()).toHaveText("2");
  await page.reload();
  await expect(main.getByTestId("qty-value").first()).toHaveText("2");
});

test("the wishlist heart saves a product to the wishlist page", async ({ page }) => {
  await openPage(page, "/shop");
  await page.locator("main").getByRole("button", { name: "Add WH-1000XM6 to wishlist" }).click();
  await expect(page.getByRole("link", { name: /wishlist, 1 item/i })).toBeAttached();
  await openPage(page, "/wishlist");
  await expect(page.locator("main").getByText("WH-1000XM6").first()).toBeVisible();
});

test("the bag controls stay clear of each other on every phone width", async ({ page }) => {
  // two laptops make the widest total
  await seedStorage(page, {
    cart: [
      { id: 11, quantity: 1 },
      { id: 10, quantity: 2 },
    ],
  });
  for (const width of [320, 344, 360, 375, 414, 481]) {
    await page.setViewportSize({ width, height: 800 });
    for (const place of ["page", "drawer"]) {
      await openPage(page, place === "page" ? "/cart" : "/shop");
      if (place === "drawer") {
        await page.getByRole("button", { name: /^Bag, / }).click();
        // it slides in from the side, and a tap only lands once it has arrived
        await expect(page.getByRole("dialog", { name: /bag/i })).toBeInViewport({ ratio: 1 });
      }
      const lines = place === "page" ? page.locator(".cart-page-list .cart-item") : page.getByRole("dialog").locator(".cart-item");
      await expect(lines).toHaveCount(2);
      for (const line of await lines.all()) {
        await line.scrollIntoViewIfNeeded();
        // what a finger would touch in the middle of the button
        const hit = await canTap(line.getByRole("button", { name: /^increase/i }));
        const name = place + " at " + width + ": " + (await line.locator(".cart-item-name").innerText());
        expect.soft(hit, name).toBe(true);

        const row = await boxOf(line);
        const total = await boxOf(line.locator(".cart-item-subtotal"));
        const remove = await boxOf(line.getByRole("button", { name: /^remove/i }));
        // side by side with a gap, or remove on its own line below
        const beside = remove.x - (total.x + total.width) >= 8;
        const below = remove.y - (total.y + total.height) >= -1;
        expect.soft(beside || below, name + ", total and remove").toBe(true);
        expect.soft(remove.x + remove.width, name + ", remove inside the row").toBeLessThanOrEqual(row.x + row.width + 1);
      }
    }
  }
});

test("the bag drawer works on a phone held sideways", async ({ page }) => {
  await seedStorage(page, {
    cart: [
      { id: 11, quantity: 1 },
      { id: 10, quantity: 2 },
    ],
  });
  await openPage(page, "/shop");
  await page.getByRole("button", { name: /^Bag, / }).click();
  const drawer = page.getByRole("dialog", { name: /bag/i });
  await expect(drawer).toBeVisible();
  // it slides in from the side, and a tap only lands once it has arrived
  await expect(drawer).toBeInViewport({ ratio: 1 });
  for (const [width, height] of [
    [844, 390],
    [667, 375],
    [320, 480],
  ]) {
    await page.setViewportSize({ width, height });
    const size = " at " + width + "x" + height;
    for (const name of [/^increase quantity of iphone/i, /^remove rog/i, "Go to checkout", "View full bag", "Clear bag"]) {
      expect.soft(await canTap(drawer.getByRole("button", { name })), name + size).toBe(true);
      // closing never needs a scroll back up
      await expect.soft(drawer.getByRole("button", { name: "Close bag" })).toBeInViewport({ ratio: 1 });
    }
    // the products need real room, not a thin strip
    const room = await drawer.locator(".drawer-body").evaluate((list) => {
      const line = list.querySelector<HTMLElement>(".cart-item")!;
      return list.clientHeight - line.offsetHeight;
    });
    expect.soft(room, "a whole product fits" + size).toBeGreaterThanOrEqual(0);
  }
});
