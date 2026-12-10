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
    expect(result.categories).toEqual([{ name: "Mice" }]);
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

  it("rejects data with the wrong shape", () => {
    expect(() => normalizeCatalog({ items: [] })).toThrow(/unexpected format/);
  });

  it("throws a readable error when the request fails", async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: false, status: 500 });
    await expect(fetchCatalog({ fetcher })).rejects.toThrow("status 500");
  });

  it("adds the base path to root image paths", () => {
    expect(withBase("/assets/images/a.webp", "/haz-store/")).toBe("/haz-store/assets/images/a.webp");
    expect(withBase("/assets/images/a.webp", "/")).toBe("/assets/images/a.webp");
    expect(withBase("https://cdn.example.com/a.webp", "/haz-store/")).toBe("https://cdn.example.com/a.webp");
    expect(withBase("//cdn.example.com/a.webp", "/haz-store/")).toBe("//cdn.example.com/a.webp");
  });
});
