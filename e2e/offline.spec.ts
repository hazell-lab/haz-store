import { expect, type Page, test } from "@playwright/test";
import { openPage } from "./helpers.ts";

test.use({ serviceWorkers: "allow" });

// one visit with a connection, until the shop has been saved, then cut it
async function visitThenDisconnect(page: Page) {
  await openPage(page, "/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await page.context().setOffline(true);
  // prove the connection is really gone: this file is never saved
  expect(await page.evaluate(() => fetch("/sitemap.xml").catch(() => "no connection"))).toBe("no connection");
}

test("after one visit every page opens without a connection", async ({ page }) => {
  await visitThenDisconnect(page);
  const pages = [
    ["/", /./],
    ["/shop", "The shop"],
    ["/shop?category=Keyboards,Mice", "Desk"],
    ["/product/11", "iPhone 18 Pro"],
    ["/cart", /bag/i],
    ["/wishlist", /wishlist/i],
    ["/compare", /compare/i],
    ["/orders", /orders/i],
    ["/checkout", /./],
  ] as const;
  for (const [path, heading] of pages) {
    await openPage(page, path);
    await expect(page.locator("main h1")).toHaveText(heading);
  }
  await expect(page.getByRole("region", { name: "Store announcements" })).toContainText("You are offline");
});

test("offline you still see photos you never opened, and can fill the bag", async ({ page }) => {
  await visitThenDisconnect(page);
  await openPage(page, "/product/20?colour=White");
  const photo = page.locator(".pdp-plate img");
  await expect(photo).toHaveClass(/is-loaded/);
  await expect(photo).toHaveAttribute("src", /\.webp$/);

  await page
    .getByRole("button", { name: /^add to bag/i })
    .first()
    .click();
  await openPage(page, "/cart");
  await expect(page.locator(".cart-page-list .cart-item")).toHaveCount(1);
});

test("the shop can be installed", async ({ page, request }) => {
  await openPage(page, "/");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifest = await (await request.get(href!)).json();
  expect(manifest).toMatchObject({ name: "Haz Store", start_url: "/", scope: "/", display: "standalone" });
  for (const icon of manifest.icons) {
    const response = await request.get(icon.src);
    expect(response.headers()["content-type"], icon.src).toBe("image/png");
  }
  // what chrome itself still misses before it offers to install
  const devtools = await page.context().newCDPSession(page);
  const { installabilityErrors } = await devtools.send("Page.getInstallabilityErrors");
  expect(installabilityErrors.filter((error) => error.errorId !== "in-incognito")).toEqual([]);
});
