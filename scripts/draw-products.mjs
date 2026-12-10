// writes the product drawings to public/assets/products:
// product-N.svg (studio view), product-N-detail.svg (close-up of the same drawing)
// and share/product-N.png (1200 x 630 link preview, since previews do not support svg)
// run with: node scripts/draw-products.mjs (add --no-share to skip the png renders)
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { svg } from "./illustrations/kit.mjs";
import { DRAWINGS } from "./illustrations/products.mjs";

const out = new URL("../public/assets/products/", import.meta.url);
const shareOut = new URL("share/", out);
await mkdir(shareOut, { recursive: true });

const studio = {};
for (const [id, draw] of Object.entries(DRAWINGS)) {
  const { defs, body, detail } = draw();
  studio[id] = svg({ defs, body });
  await writeFile(new URL(`product-${id}.svg`, out), studio[id]);
  const [, , w, h] = detail.split(" ").map(Number);
  // the close-up keeps the crop's own shape, scaled to 1200 wide
  await writeFile(new URL(`product-${id}-detail.svg`, out), svg({ defs, body, viewBox: detail, size: [1200, Math.round((1200 * h) / w)] }));
}
console.log("drew " + Object.keys(DRAWINGS).length + " products");

if (!process.argv.includes("--no-share")) {
  // playwright is already a dev dependency (used by the e2e tests)
  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch({ channel: process.env.CI ? undefined : "chrome" });
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [id, markup] of Object.entries(studio)) {
    const sized = markup.replace('width="1200" height="1200"', 'width="630" height="630"');
    await page.setContent(`<body style="margin:0;background:#E2E5E3;display:grid;place-items:center;height:630px">${sized}</body>`);
    await page.screenshot({ path: fileURLToPath(new URL(`product-${id}.png`, shareOut)), type: "png" });
  }
  await browser.close();
  console.log("rendered share images");
}
