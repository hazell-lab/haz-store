import { describe, expect, it, vi } from "vitest";
import { fetchCatalog, normalizeCatalog, withBase } from "./catalogService.js";

const base = { name: "A", brand: "Acme", category: "Mice", price: 10, discount: 0, stock: 1, image: "/a.webp", description: "x" };

describe("catalog service", () => {
  it("drops products with missing fields", () => {
    const result = normalizeCatalog({
      categories: [{ name: "Mice" }, { nope: true }],
      products: [
        { ...base, id: 1 },
        { id: "2", name: "B" },
        { ...base, id: 3, brand: "" },
      ],
    });
    expect(result.products.map((p) => p.id)).toEqual([1]);
    expect(result.products[0].featured).toBe(false);
    // a category without a department is its own department
    expect(result.categories).toEqual([{ name: "Mice", department: "Mice" }]);
  });

  it("keeps text specs and drops malformed ones", () => {
    const result = normalizeCatalog({
      categories: [{ name: "Mice" }],
      products: [
        { ...base, id: 1, specs: { Weight: "86 g", Buttons: 3, "": "empty label", Sensor: " " } },
        { ...base, id: 2, specs: ["not", "an", "object"] },
        { ...base, id: 3 },
      ],
    });
    expect(result.products.map((p) => p.specs)).toEqual([{ Weight: "86 g" }, {}, {}]);
  });

  it("keeps colours, configurations, views and the price source, with safe defaults", () => {
    const result = normalizeCatalog({
      categories: [{ name: "Mice", department: "Desk" }],
      products: [
        {
          ...base,
          id: 1,
          price: 999,
          imageFit: "cover",
          colours: [
            { name: "Black", swatch: "#111", room: "#a9aba6", image: "/black.webp", imageAlt: "Black mouse" },
            { name: "White" },
            { swatch: "#fff" },
          ],
          options: [
            { label: "Wired", price: 149 },
            { label: "Wireless", price: 249 },
            { label: "Broken", price: "x" },
          ],
          gallery: [{ src: "/side.webp", alt: "Side view", label: "Side" }, { src: "/no-alt.webp" }],
          highlights: ["Light", "", 4],
          added: "2026-11-02",
          source: { store: "Acme Malaysia", url: "https://acme.example/my", checked: "2026-12-11", demo: false },
        },
        { ...base, id: 2, added: "soon" },
      ],
    });
    const [full, bare] = result.products;
    expect(full.price).toBe(149);
    expect(full.options).toEqual([
      { label: "Wired", price: 149 },
      { label: "Wireless", price: 249 },
    ]);
    expect(full.colours).toEqual([
      { name: "Black", swatch: "#111", room: "#a9aba6", image: "/black.webp", imageAlt: "Black mouse" },
      { name: "White", swatch: "#8a8f8c", room: "#a9aba6", image: "/a.webp", imageAlt: "A in White" },
    ]);
    expect(full.gallery).toEqual([{ src: "/side.webp", alt: "Side view", label: "Side" }]);
    expect(full.highlights).toEqual(["Light"]);
    expect(full.imageFit).toBe("cover");
    expect(full.source).toEqual({ store: "Acme Malaysia", url: "https://acme.example/my", checked: "2026-12-11", demo: false });
    expect(bare).toMatchObject({
      colours: [],
      options: [],
      gallery: [],
      highlights: [],
      imageFit: "contain",
      imageAlt: "Acme A",
      added: "2026-01-01",
      source: { store: "", demo: true },
    });
  });

  it("rejects data with the wrong shape", () => {
    expect(() => normalizeCatalog({ items: [] })).toThrow(/unexpected format/);
  });

  it("throws a readable error when the request fails", async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: false, status: 500 });
    await expect(fetchCatalog({ fetcher })).rejects.toThrow("status 500");
  });

  it("adds the base path to root image paths", () => {
    expect(withBase("/assets/products/a.webp", "/haz-store/")).toBe("/haz-store/assets/products/a.webp");
    expect(withBase("/assets/products/a.webp", "/")).toBe("/assets/products/a.webp");
    expect(withBase("https://cdn.example.com/a.webp", "/haz-store/")).toBe("https://cdn.example.com/a.webp");
    expect(withBase("//cdn.example.com/a.webp", "/haz-store/")).toBe("//cdn.example.com/a.webp");
  });
});
