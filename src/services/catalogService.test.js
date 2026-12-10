import { describe, expect, it, vi } from "vitest";
import { fetchCatalog, normalizeCatalog, withBase } from "./catalogService.js";

describe("catalog service", () => {
  it("drops products with missing fields", () => {
    const result = normalizeCatalog({
      categories: [{ name: "Mice" }, { nope: true }],
      products: [
        { id: 1, name: "A", category: "Mice", price: 10, discount: 0, rating: 4, stock: 1, image: "/a.jpg", description: "x" },
        { id: "2", name: "B" },
      ],
    });
    expect(result.products).toHaveLength(1);
    expect(result.products[0].featured).toBe(false);
    // a category without a department is its own department
    expect(result.categories).toEqual([{ name: "Mice", department: "Mice" }]);
  });

  it("keeps text specs and drops malformed ones", () => {
    const base = { name: "A", category: "Mice", price: 10, discount: 0, rating: 4, stock: 1, image: "/a.jpg", description: "x" };
    const result = normalizeCatalog({
      categories: [{ name: "Mice" }],
      products: [
        { ...base, id: 1, specs: { Weight: "86 g", Buttons: 3, "": "empty label", Sensor: " " } },
        { ...base, id: 2, specs: ["not", "an", "object"] },
        { ...base, id: 3 },
      ],
    });
    expect(result.products[0].specs).toEqual({ Weight: "86 g" });
    expect(result.products[1].specs).toBeUndefined();
    expect(result.products[2].specs).toBeUndefined();
  });

  it("keeps the gallery, notes and verdict, and fills in safe defaults", () => {
    const base = { name: "A", category: "Mice", price: 10, discount: 0, rating: 4, stock: 1, image: "/a.svg", description: "x" };
    const result = normalizeCatalog({
      categories: [{ name: "Mice", department: "Desk" }],
      products: [
        {
          ...base,
          id: 1,
          gallery: [{ src: "/a-detail.svg", alt: "Close-up" }, { src: "/no-alt.svg" }],
          notes: [
            { when: "First week", text: "Fit" },
            { when: "", text: "x" },
          ],
          verdict: "Good",
          shareImage: "/a.png",
          callouts: [
            { x: 40, y: 60, label: "Switch" },
            { x: 140, y: 10, label: "Off the plate" },
          ],
        },
        { ...base, id: 2 },
      ],
    });
    const [full, bare] = result.products;
    expect(result.categories[0].department).toBe("Desk");
    expect(full.gallery).toEqual([{ src: "/a-detail.svg", alt: "Close-up", label: "Close-up" }]);
    expect(full.notes).toEqual([{ when: "First week", text: "Fit" }]);
    expect(full.verdict).toBe("Good");
    expect(full.shareImage).toBe("/a.png");
    expect(full.callouts).toEqual([{ x: 40, y: 60, label: "Switch" }]);
    expect(bare).toMatchObject({ gallery: [], notes: [], callouts: [], verdict: "", imageAlt: "A", shareImage: "/a.svg" });
  });

  it("rejects data with the wrong shape", () => {
    expect(() => normalizeCatalog({ items: [] })).toThrow(/unexpected format/);
  });

  it("throws a readable error when the request fails", async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: false, status: 500 });
    await expect(fetchCatalog({ fetcher })).rejects.toThrow("status 500");
  });

  it("adds the base path to root image paths", () => {
    expect(withBase("/assets/products/a.svg", "/haz-store/")).toBe("/haz-store/assets/products/a.svg");
    expect(withBase("/assets/products/a.svg", "/")).toBe("/assets/products/a.svg");
    expect(withBase("https://cdn.example.com/a.webp", "/haz-store/")).toBe("https://cdn.example.com/a.webp");
    expect(withBase("//cdn.example.com/a.webp", "/haz-store/")).toBe("//cdn.example.com/a.webp");
  });
});
