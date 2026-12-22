import { expect, type Page, test } from "@playwright/test";
import { boxOf, canTap, isMobile, openPage } from "./helpers.ts";

const heading = (page: Page, name: string) => page.locator(".stage").getByRole("heading", { level: 2, name });

test("dragging the rail brings the next product to the front without opening it", async ({ page }) => {
  await openPage(page, "/");
  await expect(heading(page, "AirPods Max 2")).toBeVisible();
  const box = await boxOf(page.locator(".stage-item.is-front"));
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 140, y, { steps: 6 });
  await page.mouse.up();
  await expect(heading(page, "WH-1000XM6")).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/");
});

test("pressing a product beside the front one brings it forward, pressing the front one opens it", async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), "on phones the neighbours stand mostly outside the screen");
  await openPage(page, "/");
  const box = await boxOf(page.locator(".stage-item").nth(1));
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(heading(page, "WH-1000XM6")).toBeVisible();
  await page.waitForTimeout(900);
  const front = await boxOf(page.locator(".stage-item.is-front"));
  await page.mouse.click(front.x + front.width / 2, front.y + front.height / 2);
  await expect(page.locator("main h1")).toHaveText("WH-1000XM6");
});

test("every name fits the wall and every control can be pressed", async ({ page }) => {
  for (const width of [null, 320, 768, 1024]) {
    if (width) await page.setViewportSize({ width, height: 720 });
    await openPage(page, "/");
    const names = page.locator(".stage-index button");
    await expect(names).toHaveCount(6);
    for (const name of await names.all()) {
      await name.click();
      const {
        left,
        right,
        page: pageWidth,
      } = await page.locator(".stage-name a").evaluate((node) => {
        const box = node.getBoundingClientRect();
        return { left: box.left, right: box.right, page: document.documentElement.clientWidth };
      });
      const label = width + " " + (await name.innerText());
      expect.soft(left, label).toBeGreaterThanOrEqual(0);
      expect.soft(right, label).toBeLessThanOrEqual(pageWidth);
    }
    for (const control of await page.locator(".stage-foot :is(a, button)").all()) {
      expect.soft(await canTap(control), width + " " + (await control.innerText())).toBe(true);
    }
  }
});

test("department names are never cut off, also while another wall is open", async ({ page }) => {
  await openPage(page, "/");
  await page.locator(".wall").first().hover();
  await page.waitForTimeout(700);
  for (const name of await page.locator(".wall-name").all()) {
    expect.soft(await name.evaluate((node) => node.scrollWidth - node.clientWidth), await name.innerText()).toBeLessThanOrEqual(0);
  }
});

test("the close-up photo stays inside its section to the end", async ({ page }) => {
  await openPage(page, "/");
  await page.locator(".collections").evaluate((node) => node.scrollIntoView({ behavior: "instant" }));
  await expect(page.locator(".closeup-photo img.is-loaded")).toBeAttached();
  const past = await page.evaluate(() => {
    const bottom = (selector: string) => document.querySelector(selector)!.getBoundingClientRect().bottom;
    return bottom(".closeup-photo img") - bottom(".closeup");
  });
  expect(past).toBeLessThanOrEqual(0);
});
