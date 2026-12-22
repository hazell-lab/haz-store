import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { CatalogGate } from "../components/CatalogGate.tsx";
import { Icon } from "../components/Icon.tsx";
import { PriceDisplay } from "../components/PriceDisplay.tsx";
import { ProductGallery } from "../components/ProductGallery.tsx";
import { ProductComparison } from "../components/ProductComparison.tsx";
import { ProductGrid } from "../components/ProductGrid.tsx";
import { QuantitySelector } from "../components/QuantitySelector.tsx";
import { EmptyState } from "../components/States.tsx";
import { StockText } from "../components/StockText.tsx";
import { DEPARTMENTS, FREE_SHIPPING_LIMIT, RELATED_LIMIT, SHIPPING_FEE, departmentUrl } from "../config.ts";
import { useCatalog } from "../context/CatalogContext.tsx";
import { useCart } from "../hooks/useCart.ts";
import { usePageTitle, useProductSeo } from "../hooks/usePageMeta.ts";
import { useRecentlyViewed } from "../hooks/useRecentlyViewed.ts";
import { useCompare } from "../hooks/useCompare.ts";
import { useWishlist } from "../hooks/useWishlist.ts";
import type { Product } from "../types.ts";
import { cleanChoice } from "../utils/cart.ts";
import { fullName, getProductById, getRelated } from "../utils/catalog.ts";
import { formatPrice } from "../utils/format.ts";
import { getUnitPrice } from "../utils/pricing.ts";
import { roomStyle } from "../utils/rooms.ts";

// the sticky buy bar on phones only appears once the main add to bag button has scrolled away
function useScrolledPast(ref: RefObject<HTMLElement | null>) {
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

// "checked 11 december 2026" from an iso date
function checkedOn(date: string) {
  const parsed = new Date(date + "T00:00:00");
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toLocaleDateString("en-MY", { day: "numeric", month: "long", year: "numeric" });
}

// where the price comes from, in one line, with the store linked
function PriceSource({ product }: { product: Product }) {
  const { store, url, checked, demo } = product.source;
  const storeLink = url ? (
    <a href={url} target="_blank" rel="noreferrer noopener">
      {store}
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  ) : (
    store
  );
  if (demo) {
    return (
      <p className="price-source is-demo">
        Demo price. {storeLink} lists no Malaysian price for this product, so this figure is for the demo only.
      </p>
    );
  }
  return (
    <p className="price-source">
      List price on {storeLink}
      {checked ? ", checked " + checkedOn(checked) : ""}.
    </p>
  );
}

interface PickerProps {
  product: Product;
  value: string | null;
  onChange: (value: string) => void;
}

// colour choice: swatches as radio buttons, the chosen colour named above them
function ColourPicker({ product, value, onChange }: PickerProps) {
  if (product.colours.length === 0) return null;
  return (
    <fieldset className="pdp-choice">
      <legend>
        Colour <span className="pdp-choice-value">{value}</span>
      </legend>
      <div className="colour-options">
        {product.colours.map((colour) => (
          <label key={colour.name} className="colour-option" title={colour.name}>
            <input type="radio" name="colour" value={colour.name} checked={colour.name === value} onChange={() => onChange(colour.name)} />
            <span className="swatch" style={{ "--swatch": colour.swatch }} />
            <span className="visually-hidden">{colour.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

// configurations with their own price, as a list of radio rows
function OptionPicker({ product, value, onChange }: PickerProps) {
  if (product.options.length === 0) return null;
  if (product.options.length === 1) {
    return (
      <p className="pdp-config">
        <span className="pdp-choice-label">Configuration</span> {product.options[0].label}
      </p>
    );
  }
  return (
    <fieldset className="pdp-choice">
      <legend>Configuration</legend>
      <div className="option-list">
        {product.options.map((option) => (
          <label key={option.label} className="option-row">
            <input
              type="radio"
              name="option"
              value={option.label}
              checked={option.label === value}
              onChange={() => onChange(option.label)}
            />
            <span className="option-label">{option.label}</span>
            <span className="option-price price">{formatPrice(option.price)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ProductDetail({ product }: { product: Product }) {
  const { products } = useCatalog();
  const [searchParams, setSearchParams] = useSearchParams();
  // the colour can come from the link (a card shows the colour you picked there)
  const [choice, setChoice] = useState(() => cleanChoice(product, { colour: searchParams.get("colour") }));
  const colour = product.colours.find((item) => item.name === choice.colour);
  const { add, getQuantity } = useCart();
  const { has, toggle } = useWishlist();
  const { has: isCompared, toggle: toggleCompare } = useCompare();
  const { items: recent, addViewed } = useRecentlyViewed();
  const [chosen, setQuantity] = useState(1);
  const actionsRef = useRef<HTMLDivElement>(null);
  const showBuyBar = useScrolledPast(actionsRef);

  const unitPrice = getUnitPrice(product, choice.option);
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
  const specs = Object.entries(product.specs);
  const canAdd = !outOfStock && maxAddable > 0;

  usePageTitle(fullName(product), product.description);
  useProductSeo(product);

  // save the product as recently viewed
  // (the page is keyed by product id, so the quantity starts at 1 for each product)
  useEffect(() => {
    addViewed(product.id);
  }, [product.id, addViewed]);

  function handleAdd() {
    if (add(product.id, quantity, choice)) {
      setQuantity(1);
    }
  }

  // keep the chosen colour in the link, so it can be shared (replacing, not adding, a history entry)
  function chooseColour(name: string) {
    setChoice((current) => ({ ...current, colour: name }));
    const next = new URLSearchParams(searchParams);
    if (name === product.colours[0]?.name) next.delete("colour");
    else next.set("colour", name);
    setSearchParams(next, { replace: true });
  }

  const choiceText = [colour && product.colours.length > 1 ? colour.name : null, product.options.length > 1 ? choice.option : null]
    .filter(Boolean)
    .join(", ");

  const shippingText =
    unitPrice >= FREE_SHIPPING_LIMIT
      ? "Free delivery anywhere in Malaysia."
      : "Free delivery from " + formatPrice(FREE_SHIPPING_LIMIT) + ", otherwise a flat " + formatPrice(SHIPPING_FEE) + ".";

  return (
    <>
      <div className="container pdp-layout">
        {/* the photo stands in a room that runs to the edge of the screen, painted for the chosen colour */}
        <div className="pdp-room" style={roomStyle(colour)}>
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
          <ProductGallery product={product} colour={colour} />
        </div>

        <div className="pdp-buy">
          <p className="pdp-brand">
            <Link to={"/shop?brand=" + encodeURIComponent(product.brand)}>{product.brand}</Link>
          </p>
          <h1 className="pdp-title" id="productTitle">
            {product.name}
          </h1>
          <div className="pdp-price">
            <PriceDisplay product={product} option={choice.option} />
            <PriceSource product={product} />
          </div>
          <p className="pdp-description">{product.description}</p>

          <div className="pdp-choices">
            <ColourPicker product={product} value={choice.colour} onChange={chooseColour} />
            <OptionPicker
              product={product}
              value={choice.option}
              onChange={(label) => setChoice((current) => ({ ...current, option: label }))}
            />
          </div>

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
                  Add to bag <span className="pdp-add-total">{formatPrice(unitPrice * quantity)}</span>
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
          {choiceText && <p className="pdp-choice-summary">Adds {choiceText}</p>}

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
              14-day returns. Warranty as offered by {product.brand} in Malaysia.
            </li>
            <li>
              <Icon name="shield" />
              Demo store: nothing is charged or shipped.
            </li>
          </ul>
        </div>
      </div>

      <section className="container pdp-details" aria-labelledby="specsTitle">
        {product.highlights.length > 0 && (
          <div className="pdp-highlights">
            <h2 className="pdp-details-title" id="highlightsTitle">
              Worth knowing
            </h2>
            <ul aria-labelledby="highlightsTitle">
              {product.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}
        {specs.length > 0 && (
          <div className="pdp-specs">
            <h2 className="pdp-details-title" id="specsTitle">
              Specifications
            </h2>
            <dl className="spec-table">
              {specs.map(([term, detail]) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>{detail}</dd>
                </div>
              ))}
            </dl>
            <p className="source-note">
              From {product.brand}&rsquo;s published specifications. The full list is on {product.source.store || product.brand}&rsquo;s own
              page.
            </p>
          </div>
        )}
      </section>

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
          <span className="price">{formatPrice(unitPrice)}</span>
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
  const product = id !== undefined && /^\d+$/.test(id) ? getProductById(products, Number(id)) : undefined;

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
