import { Link } from "react-router-dom";
import type { Product } from "../types.ts";
import { CatalogGate } from "../components/CatalogGate.tsx";
import { Icon } from "../components/Icon.tsx";
import { ProductImage } from "../components/ProductImage.tsx";
import { getSharedSpecRows } from "../components/ProductComparison.tsx";
import { EmptyState } from "../components/States.tsx";
import { COMPARE_LIMIT } from "../config.ts";
import { useCart } from "../hooks/useCart.ts";
import { useCompare } from "../hooks/useCompare.ts";
import { usePageTitle } from "../hooks/usePageMeta.ts";
import { roomStyle } from "../utils/rooms.ts";
import { ROUTE_META } from "../utils/routeMeta.ts";
import { fullName } from "../utils/catalog.ts";
import { formatPrice } from "../utils/format.ts";
import { getSalePrice, getStockInfo, hasPriceRange } from "../utils/pricing.ts";

// the first rows of the comparison; the specifications the products share follow them
const ROWS: { label: string; value: (product: Product) => string }[] = [
  { label: "Price", value: (product) => (hasPriceRange(product) ? "From " : "") + formatPrice(getSalePrice(product)) },
  { label: "Brand", value: (product) => product.brand },
  { label: "Category", value: (product) => product.category },
  { label: "Colours", value: (product) => product.colours.map((colour) => colour.name).join(", ") || "One finish" },
  { label: "Stock", value: (product) => getStockInfo(product).text },
];

function CompareContent() {
  const { items, remove, clear } = useCompare();
  const { add, getQuantity } = useCart();
  const specRows = getSharedSpecRows(items);

  if (items.length === 0) {
    return (
      <EmptyState
        icon="eye"
        headingLevel={2}
        title="Nothing to compare yet."
        action={
          <Link to="/shop" className="btn btn-primary">
            Browse products
          </Link>
        }
      >
        Use &ldquo;Compare&rdquo; on a product page to add up to {COMPARE_LIMIT} products here.
      </EmptyState>
    );
  }

  return (
    <>
      <div className="compare-scroll" tabIndex={0} role="region" aria-label="Product comparison, scroll sideways for more">
        <table className="compare-table">
          <caption className="visually-hidden">Comparison of {items.length} products</caption>
          <thead>
            <tr>
              <td />
              {items.map((product) => (
                <th scope="col" key={product.id}>
                  <div className="compare-product">
                    <div
                      className={"compare-thumb" + (product.imageFit === "cover" ? " is-cover" : "")}
                      style={roomStyle(product.colours[0])}
                    >
                      <ProductImage src={product.image} alt="" />
                    </div>
                    <Link to={"/product/" + product.id}>{fullName(product)}</Link>
                    <button type="button" className="btn-link btn-link-muted" onClick={() => remove(product.id)}>
                      Remove <span className="visually-hidden">{product.name}</span>
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                {items.map((product) => (
                  <td key={product.id}>{row.value(product)}</td>
                ))}
              </tr>
            ))}
            {specRows.map((key) => (
              <tr key={key}>
                <th scope="row">{key}</th>
                {items.map((product) => (
                  <td key={product.id}>{product.specs[key] ?? <span className="compare-none">Not listed</span>}</td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row">
                <span className="visually-hidden">Add to bag</span>
              </th>
              {items.map((product) => {
                const full = product.stock === 0 || getQuantity(product.id) >= product.stock;
                return (
                  <td key={product.id}>
                    <button type="button" className="btn btn-primary btn-small" onClick={() => add(product.id)} disabled={full}>
                      <Icon name="bag" /> {product.stock === 0 ? "Out of stock" : "Add to bag"}
                      <span className="visually-hidden">: {product.name}</span>
                    </button>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
      <button type="button" className="btn-link btn-link-muted order-clear" onClick={clear}>
        Clear comparison
      </button>
    </>
  );
}

export default function ComparePage() {
  usePageTitle(ROUTE_META.compare.title, ROUTE_META.compare.description);

  return (
    <section className="section page-section" aria-labelledby="compareTitle">
      <div className="container">
        <header className="section-header section-header-split">
          <div>
            <h1 className="section-title" id="compareTitle">
              Compare products
            </h1>
          </div>
          <p className="section-subtitle">
            Up to {COMPARE_LIMIT} products side by side. Specifications appear where at least two of them list the same thing.
          </p>
        </header>
        <CatalogGate skeletons={3}>
          <CompareContent />
        </CatalogGate>
      </div>
    </section>
  );
}
