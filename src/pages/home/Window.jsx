import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { PriceDisplay } from "../../components/PriceDisplay.jsx";
import { ProductImage } from "../../components/ProductImage.jsx";
import { useCart } from "../../hooks/useCart.js";
import { getFeatured } from "../../utils/catalog.js";

// the first sentence of a description, for the window's one line
function firstSentence(text) {
  const end = text.indexOf(". ");
  return end === -1 ? text : text.slice(0, end + 1);
}

// the shop window: one product at a time, set large, with the others named underneath.
// choosing a name changes what stands in the window; nothing moves unless you ask it to
export function Window({ products, loading }) {
  const featured = useMemo(() => getFeatured(products, 6), [products]);
  const [index, setIndex] = useState(0);
  const { add } = useCart();
  const product = featured[Math.min(index, featured.length - 1)];

  if (!product) {
    return (
      <section className="window" aria-labelledby="windowTitle" aria-busy={loading}>
        <h1 className="visually-hidden" id="windowTitle">
          Haz Store, a demo electronics store
        </h1>
        {loading && (
          <div className="container window-grid" role="status">
            <span className="visually-hidden">Loading products</span>
            <div className="window-field" />
          </div>
        )}
      </section>
    );
  }

  const colour = product.colours[0];
  const url = "/product/" + product.id;
  const long = product.name.length > 13;

  return (
    <section className="window" aria-labelledby="windowTitle">
      <h1 className="visually-hidden" id="windowTitle">
        Haz Store, a demo electronics store
      </h1>
      <div className="container window-grid">
        {/* key: the field and the words change together, and play their short swap */}
        <div className={"window-field" + (product.imageFit === "cover" ? " is-cover" : "")} key={"field" + product.id}>
          <Link to={url} tabIndex={-1} aria-hidden="true" className="window-image">
            <ProductImage src={colour?.image ?? product.image} alt="" sizes="(max-width: 768px) 79vw, 42vw" eager />
          </Link>
          <p className="window-caption">
            {product.colours.length > 1 ? "Shown in " + colour.name + ", one of " + product.colours.length + " colours" : colour?.name}
          </p>
        </div>

        <div className="window-copy" key={"copy" + product.id} aria-live="polite">
          <p className="window-brand">{product.brand}</p>
          <h2 className={"window-name" + (long ? " is-long" : "")}>
            <Link to={url}>{product.name}</Link>
          </h2>
          <p className="window-line">{firstSentence(product.description)}</p>
          <PriceDisplay product={product} className="window-price" />
          <div className="window-actions">
            <Link to={url} className="btn btn-primary">
              View product
            </Link>
            <button type="button" className="btn btn-outline" onClick={() => add(product.id, 1)} disabled={product.stock === 0}>
              {product.stock === 0 ? "Sold out" : "Add to bag"}
              <span className="visually-hidden">: {product.name}</span>
            </button>
          </div>
        </div>

        <nav className="window-index" aria-label="In the window">
          <p className="window-index-title" id="windowIndexTitle">
            In the window
          </p>
          <ul aria-labelledby="windowIndexTitle">
            {featured.map((item, itemIndex) => (
              <li key={item.id}>
                <button type="button" aria-pressed={item.id === product.id} onClick={() => setIndex(itemIndex)}>
                  <span className="window-index-brand">{item.brand}</span>
                  <span className="window-index-name">{item.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}
