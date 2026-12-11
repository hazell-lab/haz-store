import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CatalogGate } from "../components/CatalogGate.jsx";
import { Icon } from "../components/Icon.jsx";
import { PriceDisplay } from "../components/PriceDisplay.jsx";
import { ProductGallery } from "../components/ProductGallery.jsx";
import { ProductComparison } from "../components/ProductComparison.jsx";
import { ProductGrid } from "../components/ProductGrid.jsx";
import { QuantitySelector } from "../components/QuantitySelector.jsx";
import { RatingNote } from "../components/Rating.jsx";
import { EmptyState } from "../components/States.jsx";
import { StockText } from "../components/StockText.jsx";
import { DEPARTMENTS, FREE_SHIPPING_LIMIT, RELATED_LIMIT, SHIPPING_FEE, departmentUrl, departmentSlug } from "../config.js";
import { useCatalog } from "../context/CatalogContext.jsx";
import { useCart } from "../hooks/useCart.js";
import { usePageTitle, useProductSeo } from "../hooks/usePageMeta.js";
import { useRecentlyViewed } from "../hooks/useRecentlyViewed.js";
import { useCompare } from "../hooks/useCompare.js";
import { useWishlist } from "../hooks/useWishlist.js";
import { getProductById, getRelated } from "../utils/catalog.js";
import { formatPrice } from "../utils/format.js";
import { getSalePrice, getSavings } from "../utils/pricing.js";

// the sticky buy bar on phones only appears once the main add to bag button has scrolled away
function useScrolledPast(ref) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => setPast(!entry.isIntersecting && entry.boundingClientRect.top < 0));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return past;
}

// the long test as an editorial spread: the verdict as a pull quote and the close-up drawing on one side,
// the journal on the other (a real sequence: first week, first month, long term, so an ordered list), and the
// features the drawing points at, as things to check. all of it is written for the demo and says so
function LongTest({ product }) {
  if (product.notes.length === 0) {
    return null;
  }
  const closeUp = product.gallery.find((item) => item.label === "Close-up") ?? product.gallery[0];
  return (
    <section className="pdp-test" aria-labelledby="testTitle">
      <div className="container pdp-test-inner">
        <header className="pdp-test-head">
          <h2 className="section-title" id="testTitle">
            The long test
          </h2>
          <p className="source-note">
            <Icon name="eye" />
            <span>
              Illustrative review written for this demo store. The product is fictional, so nobody has used it: these notes describe what a
              long test would look at.
            </span>
          </p>
        </header>

        <div className="test-spread">
          <div className="test-side">
            {product.verdict && (
              <figure className="test-verdict">
                <blockquote>
                  <p>{product.verdict}</p>
                </blockquote>
                <figcaption>The verdict, in one line</figcaption>
              </figure>
            )}

            {closeUp && (
              <figure className="test-figure">
                <div className="test-plate" data-dept={departmentSlug(product.category)}>
                  {/* the caption below describes the drawing, so the image is not read twice */}
                  <img src={closeUp.src} alt="" loading="lazy" decoding="async" />
                </div>
                <figcaption>{closeUp.alt}</figcaption>
                {product.callouts.length > 0 && (
                  <div className="test-checks">
                    <h3 className="test-checks-title">Worth checking</h3>
                    <ul>
                      {product.callouts.map((callout) => (
                        <li key={callout.label}>{callout.label}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </figure>
            )}
          </div>
          <ol className="test-log">
            {product.notes.map((note) => (
              <li key={note.when}>
                <h3 className="test-when">{note.when}</h3>
                <p className="prose">{note.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function ProductDetail({ product }) {
  const { products } = useCatalog();
  const { add, getQuantity } = useCart();
  const { has, toggle } = useWishlist();
  const { has: isCompared, toggle: toggleCompare } = useCompare();
  const { items: recent, addViewed } = useRecentlyViewed();
  const [chosen, setQuantity] = useState(1);
  const actionsRef = useRef(null);
  const showBuyBar = useScrolledPast(actionsRef);

  const salePrice = getSalePrice(product);
  const outOfStock = product.stock === 0;
  const inBag = getQuantity(product.id);
  // you can only add what is left after the bag
  const maxAddable = Math.max(product.stock - inBag, 0);
  // the stepper never goes above what can still be added
  const quantity = Math.min(chosen, Math.max(maxAddable, 1));
  const inWishlist = has(product.id);
  const inCompare = isCompared(product.id);
  const department = DEPARTMENTS.find((item) => item.categories.includes(product.category));
  const related = useMemo(() => getRelated(products, product, RELATED_LIMIT, DEPARTMENTS), [products, product]);
  const recentOthers = recent.filter((item) => item.id !== product.id).slice(0, 4);
  const specs = product.specs ? Object.entries(product.specs) : [];
  const canAdd = !outOfStock && maxAddable > 0;

  usePageTitle(product.name, product.description);
  useProductSeo(product);

  // save the product as recently viewed
  // (the page is keyed by product id, so the quantity starts at 1 for each product)
  useEffect(() => {
    addViewed(product.id);
  }, [product.id, addViewed]);

  function handleAdd() {
    if (add(product.id, quantity)) {
      setQuantity(1);
    }
  }

  const shippingText =
    salePrice >= FREE_SHIPPING_LIMIT
      ? "Free delivery anywhere in Malaysia."
      : "Free delivery from " + formatPrice(FREE_SHIPPING_LIMIT) + ", otherwise a flat " + formatPrice(SHIPPING_FEE) + ".";

  return (
    <>
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <ol>
            <li className="breadcrumb-far">
              <Link to="/shop">Shop</Link>
            </li>
            {department && (
              <li className="breadcrumb-parent">
                <Link to={departmentUrl(department)}>
                  <Icon name="arrow" className="breadcrumb-back" />
                  {department.name}
                </Link>
              </li>
            )}
            <li className="breadcrumb-far" aria-current="page">
              {product.name}
            </li>
          </ol>
        </nav>
      </div>

      <div className="container pdp-layout">
        <ProductGallery product={product} />

        <div className="pdp-buy">
          <h1 className="pdp-title" id="productTitle">
            {product.name}
          </h1>
          <div className="pdp-price">
            <PriceDisplay product={product} showBadge />
            {product.discount > 0 && <p className="save-text">You save {formatPrice(getSavings(product))}</p>}
          </div>
          {product.verdict && (
            <p className="pdp-verdict">
              <span className="marker">{product.verdict}</span>
            </p>
          )}
          <p className="pdp-description">{product.description}</p>

          <div className="pdp-status">
            <StockText product={product} />
            {inBag > 0 && (
              <p className="in-bag-note">
                <Icon name="check" /> {inBag} already in your bag
              </p>
            )}
          </div>

          <div className="pdp-actions" ref={actionsRef}>
            {canAdd && <QuantitySelector value={quantity} max={maxAddable} onChange={setQuantity} large />}
            <button type="button" className="btn btn-primary btn-large pdp-add" onClick={handleAdd} disabled={!canAdd}>
              {outOfStock ? (
                "Out of stock"
              ) : maxAddable === 0 ? (
                "All stock is in your bag"
              ) : (
                <>
                  Add to bag <span className="pdp-add-total">{formatPrice(salePrice * quantity)}</span>
                </>
              )}
            </button>
            <button
              type="button"
              className={"btn btn-outline btn-large pdp-wishlist" + (inWishlist ? " active" : "")}
              aria-pressed={inWishlist}
              onClick={() => toggle(product.id)}
            >
              <Icon name="heart" />
              <span className="visually-hidden">{inWishlist ? "Remove from wishlist" : "Add to wishlist"}</span>
            </button>
          </div>

          <button
            type="button"
            className={"btn-link btn-link-muted compare-toggle" + (inCompare ? " active" : "")}
            aria-pressed={inCompare}
            onClick={() => toggleCompare(product.id)}
          >
            <Icon name={inCompare ? "check" : "compare"} /> {inCompare ? "In your comparison" : "Add to comparison"}
          </button>

          <ul className="pdp-facts" aria-label="Delivery and returns">
            <li>
              <Icon name="truck" />
              {shippingText}
            </li>
            <li>
              <Icon name="return" />
              14-day returns and a 1-year warranty.
            </li>
          </ul>

          <RatingNote rating={product.rating} />
        </div>
      </div>

      <LongTest product={product} />

      {specs.length > 0 && (
        <section className="container pdp-specs" aria-labelledby="specsTitle">
          <div className="pdp-specs-head">
            <h2 className="section-title section-title-small" id="specsTitle">
              Specifications
            </h2>
            <p className="pdp-specs-lead">The numbers behind the notes.</p>
            <p className="source-note">Sample specifications for a fictional product, not measured results.</p>
          </div>
          <dl className="spec-table">
            {specs.map(([term, detail]) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{detail}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <ProductComparison product={product} products={products} />

      {related.items.length > 0 && (
        <section className="section section-tight pdp-more" aria-labelledby="relatedTitle">
          <div className="container">
            <h2 className="section-title section-title-small pdp-more-title" id="relatedTitle">
              {related.title}
            </h2>
            <ProductGrid products={related.items} className="related-grid" />
          </div>
        </section>
      )}

      {recentOthers.length > 0 && (
        <section className="section section-tight pdp-more" aria-labelledby="pdpRecentTitle">
          <div className="container">
            <h2 className="section-title section-title-small pdp-more-title" id="pdpRecentTitle">
              Recently viewed
            </h2>
            <ProductGrid products={recentOthers} className="related-grid" />
          </div>
        </section>
      )}

      <div className={"mobile-buy-bar" + (showBuyBar ? " is-shown" : "")} aria-hidden={!showBuyBar} inert={!showBuyBar}>
        <span className="mobile-buy-name">
          {product.name}
          <span className="price">{formatPrice(salePrice)}</span>
        </span>
        <button type="button" className="btn btn-primary" onClick={handleAdd} disabled={!canAdd}>
          {outOfStock ? "Out of stock" : maxAddable === 0 ? "All in your bag" : "Add to bag"}
        </button>
      </div>
    </>
  );
}

function ProductRoute() {
  const { id } = useParams();
  const { products } = useCatalog();
  const product = /^\d+$/.test(id) ? getProductById(products, Number(id)) : undefined;

  if (!product) {
    return <ProductMissing />;
  }
  // key resets local state (quantity, zoom, view) when moving to another product
  return <ProductDetail key={product.id} product={product} />;
}

function ProductMissing() {
  usePageTitle("Product not found");
  return (
    <div className="container page-pad">
      <h1 className="page-title">Product not found.</h1>
      <EmptyState
        icon="search"
        headingLevel={2}
        action={
          <Link to="/shop" className="btn btn-primary">
            Browse all products
          </Link>
        }
      >
        This product does not exist or is no longer in the catalog.
      </EmptyState>
    </div>
  );
}

export default function ProductPage() {
  return (
    <div className="pdp">
      <CatalogGate skeletons={4} wrapClass="container page-pad">
        <ProductRoute />
      </CatalogGate>
    </div>
  );
}
