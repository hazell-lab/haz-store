import { expect, it } from "vitest";
import { catalog } from "../test/renderApp.tsx";
import { withLiveStock } from "./catalog.ts";

it("puts the live stock on the products, and keeps the same list when nothing changed", () => {
  const { products } = catalog;
  const same = Object.fromEntries(products.map((product) => [product.id, product.stock]));
  expect(withLiveStock(products, null)).toBe(products);
  expect(withLiveStock(products, same)).toBe(products);
  const changed = withLiveStock(products, { [products[0].id]: 1 });
  expect(changed[0].stock).toBe(1);
  expect(changed[1].stock).toBe(products[1].stock);
});
