import { describe, expect, it } from "vitest";
import { catalog } from "../test/renderApp.tsx";
import type { Filters } from "../types.ts";
import {
  DEFAULT_FILTERS,
  filtersToParams,
  getActiveFilterChips,
  getBrands,
  getPriceBounds,
  getSearchSuggestions,
  getShopResults,
  parseFilters,
  removeChipFilter,
  searchProducts,
  sortProducts,
} from "./filters.ts";
import { getSalePrice } from "./pricing.ts";

const { products, categories } = catalog;
const names = categories.map((category) => category.name);
const brands = getBrands(products);
const filters = (overrides: Partial<Filters>) => ({ ...DEFAULT_FILTERS, ...overrides });

describe("search", () => {
  it("matches brand, name or category, ignoring case and spaces", () => {
    expect(searchProducts(products, "  WH-1000XM6 ").map((p) => p.name)).toEqual(["WH-1000XM6"]);
    expect(searchProducts(products, "sony").map((p) => p.name)).toEqual(["WH-1000XM6"]);
    expect(searchProducts(products, "mice")).toHaveLength(2);
    expect(searchProducts(products, "zzz")).toHaveLength(0);
    expect(searchProducts(products, "")).toHaveLength(products.length);
  });

  it("needs every word to match, in any field", () => {
    expect(searchProducts(products, "apple laptops").map((p) => p.id)).toEqual([7, 8]);
    expect(searchProducts(products, "samsung earbuds").map((p) => p.name)).toEqual(["Galaxy Buds4 Pro"]);
  });
});

describe("filters", () => {
  it("filters by category", () => {
    const result = getShopResults(products, filters({ category: ["Laptops"] }));
    expect(result).toHaveLength(3);
    expect(result.every((p) => p.category === "Laptops")).toBe(true);
  });

  it("shows several categories at once", () => {
    const result = getShopResults(products, filters({ category: ["Laptops", "Mice"] }));
    expect(result).toHaveLength(5);
    expect(new Set(result.map((p) => p.category))).toEqual(new Set(["Laptops", "Mice"]));
  });

  it("filters by one or more brands", () => {
    expect(getShopResults(products, filters({ brand: ["Logitech"] }))).toHaveLength(3);
    const two = getShopResults(products, filters({ brand: ["Sony", "Razer"] }));
    expect(two.map((p) => p.brand).sort()).toEqual(["Razer", "Sony"]);
  });

  it("lists the brands a to z", () => {
    expect(brands).toEqual(["Apple", "ASUS", "JBL", "Logitech", "Nothing", "Razer", "Samsung", "Sony", "Xiaomi"]);
  });

  it("uses the lowest price for the price range, limits included", () => {
    const cheap = getShopResults(products, filters({ max: 999 }));
    expect(cheap.length).toBeGreaterThan(0);
    expect(cheap.every((p) => getSalePrice(p) <= 999)).toBe(true);
    const dear = getShopResults(products, filters({ min: 5499 }));
    expect(dear.map((p) => p.id)).toEqual(expect.arrayContaining([7, 8, 10, 11, 12, 13]));
    expect(dear.every((p) => getSalePrice(p) >= 5499)).toBe(true);
  });

  it("rounds the slider bounds out to the step", () => {
    const bounds = getPriceBounds(products);
    expect(bounds).toEqual({ min: 450, max: 17000 });
    expect(getPriceBounds([])).toEqual({ min: 0, max: 0 });
  });

  it("filters by availability", () => {
    const soldOut = getShopResults(products, filters({ availability: "out-of-stock" }));
    expect(soldOut.map((p) => p.name)).toEqual(["Galaxy Buds4 Pro"]);
    expect(getShopResults(products, filters({ availability: "in-stock" }))).toHaveLength(products.length - 1);
  });

  it("combines search, category, brand, price and availability", () => {
    const result = getShopResults(products, filters({ q: "pro", brand: ["Apple"], category: ["Smartphones", "Earbuds"], max: 6000 }));
    expect(result.map((p) => p.name).sort()).toEqual(["AirPods Pro 3", "iPhone 18 Pro"]);
    const none = getShopResults(products, filters({ brand: ["Samsung"], category: ["Earbuds"], availability: "in-stock" }));
    expect(none).toEqual([]);
  });
});

describe("sort", () => {
  it("sorts by price both ways", () => {
    const low = sortProducts(products, "price-low").map(getSalePrice);
    expect(low).toEqual([...low].sort((a, b) => a - b));
    const high = sortProducts(products, "price-high").map(getSalePrice);
    expect(high).toEqual([...high].sort((a, b) => b - a));
    expect(sortProducts(products, "price-low")[0].name).toBe("MX Keys S");
  });

  it("sorts by date added and by name", () => {
    const dates = sortProducts(products, "newest").map((p) => Date.parse(p.added));
    expect(dates).toEqual([...dates].sort((a, b) => b - a));
    expect(sortProducts(products, "newest")[0].name).toBe("iPhone 18 Pro");
    const sortedNames = sortProducts(products, "name").map((p) => p.name);
    expect(sortedNames).toEqual([...sortedNames].sort((a, b) => a.localeCompare(b)));
  });

  it("puts featured products first, then by id", () => {
    const result = sortProducts(products, "featured");
    const firstNormal = result.findIndex((p) => !p.featured);
    expect(result.slice(firstNormal).every((p) => !p.featured)).toBe(true);
    const featuredIds = result.slice(0, firstNormal).map((p) => p.id);
    expect(featuredIds).toEqual([...featuredIds].sort((a, b) => a - b));
  });

  it("does not change the original list", () => {
    const before = products.map((p) => p.id);
    sortProducts(products, "name");
    expect(products.map((p) => p.id)).toEqual(before);
  });
});

describe("url params", () => {
  it("reads valid values and ignores unknown ones", () => {
    const parsed = parseFilters(
      new URLSearchParams("category=Mice,Toasters,Mice&brand=Sony,Acme&min=50&max=x&rating=4&sort=bogus&q=sony"),
      names,
      brands,
    );
    expect(parsed).toEqual({ ...DEFAULT_FILTERS, category: ["Mice"], brand: ["Sony"], min: 50, q: "sony" });
    expect(parseFilters(new URLSearchParams("category=Toasters"), names, brands).category).toEqual([]);
    expect(parseFilters(new URLSearchParams("min=-5"), names, brands).min).toBeNull();
  });

  it("swaps a reversed price range", () => {
    const parsed = parseFilters(new URLSearchParams("min=500&max=100"), names, brands);
    expect([parsed.min, parsed.max]).toEqual([100, 500]);
  });

  it("still opens old links with fixed price ranges", () => {
    expect(parseFilters(new URLSearchParams("price=under100"), names)).toMatchObject({ min: null, max: 100 });
    expect(parseFilters(new URLSearchParams("price=above1000"), names)).toMatchObject({ min: 1000, max: null });
    expect(parseFilters(new URLSearchParams("price=banana"), names)).toMatchObject({ min: null, max: null });
  });

  it("writes only non default values", () => {
    expect(filtersToParams(filters({ category: ["Mice", "Laptops"], sort: "featured" })).toString()).toBe("category=Mice%2CLaptops");
    expect(filtersToParams(filters({ brand: ["Sony", "Apple"], sort: "newest" })).toString()).toBe("brand=Sony%2CApple&sort=newest");
    expect(filtersToParams(filters({ min: 100, max: 300 })).toString()).toBe("min=100&max=300");
    expect(filtersToParams(DEFAULT_FILTERS).toString()).toBe("");
  });

  it("makes one chip per category and brand, and one for the price", () => {
    const chips = getActiveFilterChips(
      filters({ q: "pro", category: ["Mice", "Laptops"], brand: ["Apple"], min: 100, max: 300, availability: "in-stock" }),
    );
    expect(chips.map((chip) => chip.key)).toEqual(["q", "category:Mice", "category:Laptops", "price", "brand:Apple", "availability"]);
    expect(chips[3].label).toBe("RM100 - RM300");
    expect(getActiveFilterChips(filters({ min: 100 }))[0].label).toBe("From RM100");
    expect(getActiveFilterChips(filters({ max: 300 }))[0].label).toBe("Up to RM300");
  });

  it("removes the filter behind a chip", () => {
    const start = filters({ category: ["Mice", "Laptops"], brand: ["Sony", "Apple"], min: 100, max: 300, availability: "in-stock" });
    expect(removeChipFilter(start, "category:Mice").category).toEqual(["Laptops"]);
    expect(removeChipFilter(start, "brand:Sony").brand).toEqual(["Apple"]);
    expect(removeChipFilter(start, "price")).toMatchObject({ min: null, max: null });
    expect(removeChipFilter(start, "availability").availability).toBe("all");
  });
});

describe("search suggestions", () => {
  it("lists names or brands that start with the term first, up to the limit", () => {
    const result = getSearchSuggestions(products, "galaxy", 2);
    expect(result).toHaveLength(2);
    expect(result.every((p) => p.name.startsWith("Galaxy"))).toBe(true);
    expect(getSearchSuggestions(products, "mx").map((p) => p.name)).toEqual(["MX Master 4", "MX Keys S", "MX Mechanical Mini"]);
    expect(getSearchSuggestions(products, " ")).toEqual([]);
  });
});
