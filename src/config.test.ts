import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CLOSE_UP, COLLECTIONS, DEPARTMENTS, departmentUrl } from "./config.ts";
import type { Category, Product } from "./types.ts";

// the file as it is written, where options can be left out
type SavedProduct = Omit<Product, "options"> & Partial<Pick<Product, "options">>;
const catalog: { products: SavedProduct[]; categories: Category[] } = JSON.parse(readFileSync("public/data/products.json", "utf8"));

describe("departments", () => {
  it("cover every category exactly once, matching the catalog", () => {
    const fromConfig = DEPARTMENTS.flatMap((department) => department.categories.map((name) => [name, department.name]));
    const fromData = catalog.categories.map((category) => [category.name, category.department]);
    expect(fromConfig).toEqual(fromData);
  });

  it("link to the shop with their categories", () => {
    expect(departmentUrl(DEPARTMENTS[3])).toBe("/shop?category=Keyboards,Mice");
    expect(departmentUrl(DEPARTMENTS[2])).toBe("/shop?category=Smartphones,Smartwatches");
  });
});

describe("catalog content", () => {
  it("gives every product a brand, a photo that exists, specifications and a price source", () => {
    for (const product of catalog.products) {
      expect(product.brand.length).toBeGreaterThan(1);
      expect(product.image).toMatch(/^\/assets\/products\/[a-z0-9-]+\.webp$/);
      expect(existsSync("public" + product.image)).toBe(true);
      for (const colour of product.colours) {
        expect(existsSync("public" + colour.image)).toBe(true);
        expect(colour.imageAlt.length).toBeGreaterThan(10);
      }
      for (const view of product.gallery) {
        expect(existsSync("public" + view.src)).toBe(true);
      }
      expect(Object.keys(product.specs).length).toBeGreaterThanOrEqual(5);
      expect(product.source.store.length).toBeGreaterThan(2);
      expect(product.source.url).toMatch(/^https:\/\//);
    }
  });

  it("invents no discounts or ratings", () => {
    for (const product of catalog.products) {
      expect(product.discount).toBe(0);
      expect(product).not.toHaveProperty("rating");
    }
  });

  it("starts each product at its lowest configuration", () => {
    for (const product of catalog.products.filter((item) => item.options)) {
      expect(product.price).toBe(Math.min(...(product.options ?? []).map((option) => option.price)));
    }
  });

  it("builds the home page collections from products that exist", () => {
    const ids = catalog.products.map((product) => product.id);
    for (const collection of COLLECTIONS) {
      expect(collection.ids.every((id) => ids.includes(id))).toBe(true);
    }
  });
});

describe("close-up", () => {
  it("only shows figures that are in the product's published specifications", () => {
    const product = catalog.products.find((item) => item.id === CLOSE_UP.id)!;
    for (const { spec, figure } of CLOSE_UP.figures) {
      expect(product.specs[spec]).toContain(figure);
    }
  });
});
