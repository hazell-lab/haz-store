// writes the product drawings to public/assets/products:
// product-N.svg (studio view), product-N-detail.svg (close-up of the same drawing),
// product-N-angle.svg (a second angle, for the products in angles.mjs)
// and share/product-N.png (1200 x 630 link preview, since previews do not support svg)
// run with: node scripts/draw-products.mjs (add --no-share to skip the png renders,
// --frames to print each studio view's frame, needed when callouts are moved)
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { svg } from "./illustrations/kit.mjs";
import { DRAWINGS } from "./illustrations/products.mjs";
import { ANGLES } from "./illustrations/angles.mjs";

const out = new URL("../public/assets/products/", import.meta.url);
const shareOut = new URL("share/", out);
await mkdir(shareOut, { recursive: true });

// playwright is already a dev dependency (used by the e2e tests). the browser measures each drawing,
// so every product fills the same share of its plate whatever its shape
const { chromium } = await import("@playwright/test");
const browser = await chromium.launch({ channel: process.env.CI ? undefined : "chrome" });
const page = await browser.newPage({ viewport: { width: 1200, height: 1200 } });

// the object's box, without its shadows, then a square frame around it:
// wide things fill 80% of the width, tall things 72% of the height, sitting just above the middle
async function frameFor(markup) {
  await page.setContent(`<body style="margin:0">${markup}</body>`);
  const [x, y, w, h] = await page.evaluate(() => {
    let box = null;
    for (const el of document.querySelectorAll("svg path, svg rect, svg circle, svg ellipse, svg text")) {
      // clip shapes and what they clip are inside the object anyway, and report their unclipped size
      if (el.closest("defs, clipPath, [clip-path], [data-shadow]")) continue;
      const r = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      const pad = style.stroke && style.stroke !== "none" ? parseFloat(style.strokeWidth) / 2 : 0;
      const next = [r.left - pad, r.top - pad, r.right + pad, r.bottom + pad];
      box = box ? [Math.min(box[0], next[0]), Math.min(box[1], next[1]), Math.max(box[2], next[2]), Math.max(box[3], next[3])] : next;
    }
    return [box[0], box[1], box[2] - box[0], box[3] - box[1]];
  });
  const side = Math.max(w / 0.8, h / 0.72);
  const round = (n) => Math.round(n * 10) / 10;
  return [round(x + w / 2 - side / 2), round(y + h / 2 - side * 0.47), round(side), round(side)];
}

const studio = {};
const frames = {};
for (const [id, draw] of Object.entries(DRAWINGS)) {
  const { defs, body, detail } = draw();
  frames[id] = await frameFor(svg({ defs, body }));
  studio[id] = svg({ defs, body, viewBox: frames[id].join(" ") });
  await writeFile(new URL(`product-${id}.svg`, out), studio[id]);
  const [, , w, h] = detail.split(" ").map(Number);
  // the close-up keeps the crop's own shape, scaled to 1200 wide
  await writeFile(new URL(`product-${id}-detail.svg`, out), svg({ defs, body, viewBox: detail, size: [1200, Math.round((1200 * h) / w)] }));
}
for (const [id, draw] of Object.entries(ANGLES)) {
  const { defs, body } = draw();
  const frame = await frameFor(svg({ defs, body }));
  await writeFile(new URL(`product-${id}-angle.svg`, out), svg({ defs, body, viewBox: frame.join(" ") }));
}
console.log(`drew ${Object.keys(DRAWINGS).length} products and ${Object.keys(ANGLES).length} second angles`);
if (process.argv.includes("--frames")) console.log(JSON.stringify(frames));

if (!process.argv.includes("--no-share")) {
  await page.setViewportSize({ width: 1200, height: 630 });
  for (const [id, markup] of Object.entries(studio)) {
    const sized = markup.replace('width="1200" height="1200"', 'width="630" height="630"');
    await page.setContent(`<body style="margin:0;background:#E2E5E3;display:grid;place-items:center;height:630px">${sized}</body>`);
    await page.screenshot({ path: fileURLToPath(new URL(`product-${id}.png`, shareOut)), type: "png" });
  }
  console.log("rendered share images");
}
await browser.close();
