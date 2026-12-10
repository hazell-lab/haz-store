import { memo, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getDealLabel } from "../utils/pricing.js";
import { Icon } from "./Icon.jsx";
import { PriceDisplay } from "./PriceDisplay.jsx";
import { ProductImage } from "./ProductImage.jsx";
import { RatingBadge } from "./Rating.jsx";
import { StockText } from "./StockText.jsx";

// one product tile: the drawing on its plate, the verdict, price and an always visible add button
// (nothing is hidden behind hover, so touch screens get the same controls)
function ProductCardBase({ product, inWishlist, onAdd, onToggleWishlist, index = 0, animate = false, eager = false }) {
  const outOfStock = product.stock === 0;
  const [added, setAdded] = useState(false);
  const [popped, setPopped] = useState(false);
  const timer = useRef(null);
  const url = "/product/" + product.id;

  useEffect(() => () => clearTimeout(timer.current), []);

  function handleAdd() {
    if (onAdd(product.id, 1)) {
      // short "added" confirmation on the button
      setAdded(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setAdded(false), 1400);
    }
  }

  const classes = ["product-card"];
  if (outOfStock) classes.push("is-soldout");
  if (animate) classes.push("is-new");

  return (
    <article className={classes.join(" ")} style={{ "--i": index }}>
      <div className="product-media">
        <Link className="product-image-button" to={url} tabIndex={-1} aria-hidden="true">
          <ProductImage src={product.image} alt="" eager={eager} />
        </Link>
        {outOfStock && <span className="badge badge-sold">Sold out</span>}
        {!outOfStock && product.discount > 0 && <span className="badge badge-sale">{getDealLabel(product)}</span>}
        <button
          type="button"
          className={"wishlist-btn" + (inWishlist ? " active" : "") + (inWishlist && popped ? " pop" : "")}
          onClick={() => {
            // small pop only when the heart is pressed, not on every render
            setPopped(!inWishlist);
            onToggleWishlist(product.id);
          }}
          aria-label={(inWishlist ? "Remove " : "Add ") + product.name + (inWishlist ? " from wishlist" : " to wishlist")}
          aria-pressed={inWishlist}
        >
          <Icon name="heart" />
        </button>
      </div>
      <div className="product-info">
        <p className="product-category">{product.category}</p>
        <h3 className="product-name">
          <Link to={url}>{product.name}</Link>
        </h3>
        {product.verdict && <p className="product-verdict">{product.verdict}</p>}
        <div className="product-foot">
          <div className="product-foot-text">
            <PriceDisplay product={product} />
            <RatingBadge rating={product.rating} />
          </div>
          <button
            type="button"
            className={"quick-add" + (added ? " added" : "")}
            onClick={handleAdd}
            disabled={outOfStock}
            // the spoken name starts with the visible word, so voice control users can say what they see
            aria-label={outOfStock ? "Sold out: " + product.name : (added ? "Added " : "Add ") + product.name + " to your bag"}
          >
            <Icon name={outOfStock ? "close" : added ? "check" : "plus"} />
            <span className="quick-add-label">{outOfStock ? "Sold out" : added ? "Added" : "Add"}</span>
          </button>
        </div>
        <StockText product={product} onlyWhenLow />
      </div>
    </article>
  );
}

// memo: a cart change does not re-render every card on the page
export const ProductCard = memo(ProductCardBase);
