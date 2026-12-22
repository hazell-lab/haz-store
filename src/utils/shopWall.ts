import { DEPARTMENTS } from "../config.ts";
import type { Product } from "../types.ts";
import { getProductsByIds, getProductsInCategory } from "./catalog.ts";
import { DEFAULT_ROOM } from "./rooms.ts";

const SHELF_LIMIT = 3;
const list = new Intl.ListFormat("en-GB", { type: "conjunction" });

// the wall at the top of the shop: its name, its colour and the products standing against it.
// categories from one department show that department's wall, anything else shows the whole shop.
// the name and colour do not need the catalog, so they are right from the first paint
export function getShopWall(selected: string[], products: Product[]) {
  const department = DEPARTMENTS.find((item) => selected.length > 0 && selected.every((name) => item.categories.includes(name)));
  if (!department) {
    return {
      title: "The shop",
      text: "Twenty products from nine brands. Malaysian list prices, checked December 2026.",
      room: DEFAULT_ROOM,
      // one product from each department
      shelf: getProductsByIds(
        products,
        DEPARTMENTS.map((item) => item.display[0]),
      ),
    };
  }

  const single = selected.length === 1;
  const inside = products.filter((product) => (single ? selected : department.categories).includes(product.category));
  const brands = [...new Set(inside.map((product) => product.brand))];
  // photos on a solid backdrop cannot stand against a wall
  const standing = getProductsInCategory(inside, selected[0]).filter((product) => product.imageFit !== "cover");
  return {
    title: single ? selected[0] : department.name,
    text: inside.length > 0 ? inside.length + (inside.length === 1 ? " product from " : " products from ") + list.format(brands) + "." : "",
    room: department.room,
    shelf: single ? standing.slice(0, SHELF_LIMIT) : getProductsByIds(products, department.display),
  };
}
