import type { Product } from "../types.ts";
import { getStockInfo } from "../utils/pricing.ts";

// stock message (on cards it only shows when stock is low or sold out)
export function StockText({ product, onlyWhenLow = false }: { product: Pick<Product, "stock">; onlyWhenLow?: boolean }) {
  if (onlyWhenLow && product.stock > 5) {
    return null;
  }
  const { text, tone } = getStockInfo(product);
  return <p className={"stock-text stock-" + tone}>{text}</p>;
}
