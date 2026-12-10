import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { formatPrice } from "../utils/format.js";
import { getSalePrice } from "../utils/pricing.js";
import { PriceDisplay } from "./PriceDisplay.jsx";
import { ProductImage } from "./ProductImage.jsx";

// hero product picker state, shared by the tabs (in the hero text) and the stage
export function useSpotlight(products) {
  const [index, setIndex] = useState(0);
  const tabRefs = useRef([]);

  function select(next, moveFocus) {
    if (next === index || !products[next]) {
      return;
    }
    setIndex(next);
    if (moveFocus) {
      tabRefs.current[next]?.focus();
    }
  }

  return { products, index, select, tabRefs, product: products[index] };
}

// arrow keys move between tabs (aria tabs pattern)
export function SpotlightTabs({ spotlight }) {
  const { products, index, select, tabRefs } = spotlight;

  function handleKeyDown(event) {
    const count = products.length;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      select((index + 1) % count, true);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      select((index - 1 + count) % count, true);
    }
  }

  return (
    <div className="spotlight-tabs" role="tablist" aria-label="Spotlight products" onKeyDown={handleKeyDown}>
      {products.map((item, itemIndex) => {
        const selected = itemIndex === index;
        return (
          <button
            key={item.id}
            ref={(node) => {
              tabRefs.current[itemIndex] = node;
            }}
            type="button"
            className="spotlight-tab"
            role="tab"
            id={"spotlightTab" + itemIndex}
            aria-controls="spotlightPanel"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => select(itemIndex, false)}
          >
            <span className="spotlight-thumb" aria-hidden="true">
              <img src={item.image} alt="" decoding="async" />
            </span>
            <span className="spotlight-name">{item.name}</span>
            <span className="spotlight-price">{formatPrice(getSalePrice(item))}</span>
          </button>
        );
      })}
    </div>
  );
}

// the selected product on its plate, with its callouts drawing in one after another
export function SpotlightStage({ spotlight }) {
  const { product, index } = spotlight;
  if (!product) {
    return null;
  }
  return (
    <div className="hero-stage" role="tabpanel" id="spotlightPanel" aria-labelledby={"spotlightTab" + index}>
      <figure className="hero-figure">
        <div className="stage-plate" key={product.id}>
          <ProductImage src={product.image} alt={product.imageAlt} eager />
          {product.callouts.length > 0 && (
            <ul className="callouts" aria-label="Labelled features">
              {product.callouts.map((callout, calloutIndex) => (
                <li
                  key={callout.label}
                  className={"callout" + (callout.x >= 55 ? " is-left" : "")}
                  style={{ "--x": callout.x + "%", "--y": callout.y + "%", "--n": calloutIndex }}
                >
                  <span className="callout-label">{callout.label}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <figcaption className="stage-caption">
          <p className="stage-name">{product.name}</p>
          {product.verdict && (
            <p className="stage-verdict">
              <span className="marker">{product.verdict}</span>
            </p>
          )}
          <div className="stage-buy">
            <PriceDisplay product={product} />
            <Link className="btn btn-outline btn-small" to={"/product/" + product.id}>
              Read the long test
            </Link>
          </div>
        </figcaption>
      </figure>
    </div>
  );
}

// empty shapes with the same size as the spotlight, shown while the catalog loads
// so the page below does not jump when the products arrive
export function SpotlightTabsPlaceholder({ count }) {
  return (
    <div className="spotlight-tabs is-placeholder" aria-hidden="true">
      {Array.from({ length: count }, (_, itemIndex) => (
        <div className="spotlight-tab" key={itemIndex}>
          <span className="spotlight-thumb" />
          <span className="spotlight-name">&nbsp;</span>
          <span className="spotlight-price">&nbsp;</span>
        </div>
      ))}
    </div>
  );
}

export function SpotlightStagePlaceholder() {
  return (
    <div className="hero-stage is-placeholder" aria-hidden="true">
      <figure className="hero-figure">
        <div className="stage-plate" />
        <figcaption className="stage-caption">
          <p className="stage-name">&nbsp;</p>
          <p className="stage-verdict">&nbsp;</p>
        </figcaption>
      </figure>
    </div>
  );
}
