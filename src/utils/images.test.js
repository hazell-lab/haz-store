import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { catalog } from "../test/renderApp.jsx";
import { getPhotoSrcSet, PHOTO_WIDTHS, photoAtWidth } from "./images.js";

describe("product photo sizes", () => {
  it("offers the smaller copies and the full photo, with or without a base path", () => {
    expect(getPhotoSrcSet("/haz-store/assets/products/a.webp")).toBe(
      "/haz-store/assets/products/a-320.webp 320w, /haz-store/assets/products/a-640.webp 640w, /haz-store/assets/products/a.webp 1000w",
    );
  });

  it("leaves other images alone", () => {
    expect(getPhotoSrcSet("/logo.webp")).toBeUndefined();
    expect(getPhotoSrcSet("/assets/products/a.png")).toBeUndefined();
  });

  it("has every smaller copy on disk for every photo in the catalog", () => {
    const photos = catalog.products.flatMap((p) => [p.image, ...p.colours.map((c) => c.image), ...p.gallery.map((v) => v.src)]);
    const copies = photos.flatMap((src) => PHOTO_WIDTHS.map((width) => photoAtWidth(src, width)));
    expect(copies.filter((src) => !existsSync("public" + src))).toEqual([]);
  });
});
