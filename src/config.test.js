import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEPARTMENTS, departmentSlug, departmentUrl } from "./config.js";

const catalog = JSON.parse(readFileSync("public/data/products.json", "utf8"));

describe("departments", () => {
  it("cover every category exactly once, matching the catalog", () => {
    const fromConfig = DEPARTMENTS.flatMap((department) => department.categories.map((name) => [name, department.name]));
    const fromData = catalog.categories.map((category) => [category.name, category.department]);
    expect(fromConfig).toEqual(fromData);
  });

  it("link to the shop with their categories", () => {
    expect(departmentUrl(DEPARTMENTS[3])).toBe("/shop?category=Keyboards,Mice,Accessories");
    expect(departmentUrl(DEPARTMENTS[2])).toBe("/shop?category=Smartphones,Smartwatches");
  });

  it("name the department of a category, for the plate tint", () => {
    expect(departmentSlug("Headphones")).toBe("audio");
    expect(departmentSlug("Smartwatches")).toBe("phones");
    expect(departmentSlug("Mice")).toBe("desk");
    expect(departmentSlug("Toasters")).toBeUndefined();
  });
});

describe("catalog content", () => {
  it("gives every product a drawing, a close-up, a share image and labelled notes", () => {
    for (const product of catalog.products) {
      expect(product.image).toMatch(/^\/assets\/products\/product-\d+\.svg$/);
      expect(product.gallery[0].src).toMatch(/-detail\.svg$/);
      expect(product.shareImage).toMatch(/\.png$/);
      expect(product.verdict.length).toBeGreaterThan(10);
      expect(product.notes).toHaveLength(3);
    }
  });
});
