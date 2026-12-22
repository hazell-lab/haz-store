import type { Department, Product } from "../types.ts";

export function getProductById(products: Product[], id: number | undefined) {
  return products.find((product) => product.id === id);
}

// products with the stock the server reported, products it does not mention keep their own
export function withLiveStock(products: Product[], stock: Record<number, number> | null) {
  const isNews = stock !== null && products.some((product) => (stock[product.id] ?? product.stock) !== product.stock);
  // the same list when nothing changed, so the page is not drawn again
  return isNews ? products.map((product) => ({ ...product, stock: stock[product.id] ?? product.stock })) : products;
}

export function getProductsInCategory(products: Product[], categoryName: string) {
  return products.filter((product) => product.category === categoryName);
}

export function getFeatured(products: Product[], limit: number) {
  return products.filter((product) => product.featured).slice(0, limit);
}

// most recently added first
export function getNewest(products: Product[], limit: number) {
  return [...products].sort((a, b) => Date.parse(b.added) - Date.parse(a.added) || a.id - b.id).slice(0, limit);
}

// the full display name, e.g. "Sony WH-1000XM6"
export function fullName(product: Pick<Product, "name" | "brand">) {
  return product.name.startsWith(product.brand) ? product.name : product.brand + " " + product.name;
}

// "more like this": same category, or featured products when there are too few
// the same category first, then the rest of its department, then featured products, so the row is always full.
// the title names the widest group the row actually comes from
export function getRelated(
  products: Product[],
  product: Product,
  limit: number,
  departments: Pick<Department, "name" | "categories">[] = [],
) {
  const department = departments.find((item) => item.categories.includes(product.category));
  const inDepartment = (item: Product) => department !== undefined && department.categories.includes(item.category);
  const others = products.filter((item) => item.id !== product.id);
  const picked: Product[] = [];
  const take = (list: Product[]) => list.forEach((item) => picked.length < limit && !picked.includes(item) && picked.push(item));
  take(others.filter((item) => item.category === product.category));
  take(others.filter(inDepartment));
  take(others.filter((item) => item.featured));
  take(others);

  let title = "You might also like";
  if (picked.every((item) => item.category === product.category)) {
    title = "More in " + product.category;
  } else if (department && picked.every(inDepartment)) {
    title = "More in " + department.name;
  }
  return { title, items: picked };
}

// products picked by id, in the given order (ids that no longer exist are skipped)
export function getProductsByIds(products: Product[], ids: number[]) {
  return ids.map((id) => getProductById(products, id)).filter((product) => product !== undefined);
}
