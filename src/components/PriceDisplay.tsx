import type { PricedProduct } from "../types.ts";
import { formatPrice } from "../utils/format.ts";
import { getUnitPrice, hasPriceRange } from "../utils/pricing.ts";

interface PriceDisplayProps {
  product: PricedProduct;
  option?: string | null;
  className?: string;
}

// the price, with "from" when the configurations cost different amounts
// option: the chosen configuration's label, for the exact price on a product page
export function PriceDisplay({ product, option = null, className = "" }: PriceDisplayProps) {
  const exact = option !== null || !hasPriceRange(product);
  return (
    <p className={("price-row " + className).trim()}>
      {!exact && <span className="price-from">From </span>}
      <span className="price">{formatPrice(getUnitPrice(product, option))}</span>
    </p>
  );
}
