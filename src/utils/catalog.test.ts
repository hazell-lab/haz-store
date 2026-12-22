import { describe, expect, it } from "vitest";
import { DEPARTMENTS } from "../config.ts";
import type { Product } from "../types.ts";
import { getRelated } from "./catalog.ts";

// only the fields getRelated reads
const make = (id: number, category: string, featured = false) => ({ id, category, featured }) as Product;
const products = [
  make(1, "Headphones"),
  make(2, "Headphones"),
  make(3, "Keyboards"),
  make(4, "Mice"),
  make(5, "Mice"),
  make(6, "Mice"),
  make(7, "Laptops", true),
];

describe("related products", () => {
  it("names the category when the row comes from it alone", () => {
    const related = getRelated(products, products[3], 2, DEPARTMENTS);
    expect(related).toEqual({ title: "More in Mice", items: [products[4], products[5]] });
  });

  it("widens to the department, then to featured products, and says so", () => {
    expect(getRelated(products, products[3], 3, DEPARTMENTS).title).toBe("More in Desk");
    const audio = getRelated(products, products[0], 3, DEPARTMENTS);
    expect(audio.items.map((item) => item.id)).toEqual([2, 7, 3]);
    expect(audio.title).toBe("You might also like");
  });
});
