import { formatPrice } from "../utils/format.js";
import { getUnitPrice, hasPriceRange } from "../utils/pricing.js";

// the price, with "from" when the configurations cost different amounts
// option: the chosen configuration's label, for the exact price on a product page
export function PriceDisplay({ product, option = null, className = "" }) {
  const exact = option !== null || !hasPriceRange(product);
  return (
    <p className={("price-row " + className).trim()}>
      {!exact && <span className="price-from">From </span>}
      <span className="price">{formatPrice(getUnitPrice(product, option))}</span>
    </p>
  );
}
