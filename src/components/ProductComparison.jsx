import { Link } from "react-router-dom";
import { getProductsInCategory } from "../utils/catalog.js";
import { formatPrice } from "../utils/format.js";
import { getSalePrice } from "../utils/pricing.js";
import { ProductImage } from "./ProductImage.jsx";

// the specification rows that at least two of the products share, in the order the current product lists them,
// so every row compares something rather than showing a column of dashes
export function getSharedSpecRows(products) {
  const order = [];
  for (const product of products) {
    for (const key of Object.keys(product.specs ?? {})) {
      if (!order.includes(key)) order.push(key);
    }
  }
  return order.filter((key) => products.filter((product) => product.specs?.[key]).length >= 2);
}

// the product next to the others in its category, as a real table (apple style comparison, our own layout)
export function ProductComparison({ product, products, limit = 3 }) {
  const others = getProductsInCategory(products, product.category).filter((item) => item.id !== product.id);
  const columns = [product, ...others].slice(0, limit);
  if (columns.length < 2) {
    return null;
  }
  const rows = getSharedSpecRows(columns);

  return (
    <section className="container pdp-compare" aria-labelledby="compareTitle">
      <div className="pdp-compare-head">
        <h2 className="section-title section-title-small" id="compareTitle">
          How it compares
        </h2>
        <p className="source-note">
          The other {product.category.toLowerCase()} in the store, side by side. Sample specifications, not measured results.
        </p>
      </div>
      <div className="compare-scroll" tabIndex={0} role="region" aria-label="Comparison table, scrolls sideways on small screens">
        <table className="compare-table">
          <thead>
            <tr>
              <td />
              {columns.map((item) => (
                <th key={item.id} scope="col" className={item.id === product.id ? "is-current" : undefined}>
                  <span className="compare-plate" aria-hidden="true">
                    <ProductImage src={item.image} alt="" />
                  </span>
                  {item.id === product.id ? (
                    <span className="compare-name">
                      {item.name}
                      <span className="compare-current">This product</span>
                    </span>
                  ) : (
                    <Link className="compare-name" to={"/product/" + item.id}>
                      {item.name}
                    </Link>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Price</th>
              {columns.map((item) => (
                <td key={item.id} className="compare-price">
                  {formatPrice(getSalePrice(item))}
                </td>
              ))}
            </tr>
            {rows.map((key) => (
              <tr key={key}>
                <th scope="row">{key}</th>
                {columns.map((item) => (
                  <td key={item.id}>{item.specs?.[key] ?? <span className="compare-none">Not listed</span>}</td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row">Verdict</th>
              {columns.map((item) => (
                <td key={item.id} className="compare-verdict">
                  {item.verdict}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
