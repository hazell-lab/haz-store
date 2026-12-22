import { memo, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { Choice, Product } from "../types.ts";
import { Icon } from "./Icon.tsx";
import { PriceDisplay } from "./PriceDisplay.tsx";
import { ProductImage } from "./ProductImage.tsx";
import { roomStyle } from "../utils/rooms.ts";
import { StockText } from "./StockText.tsx";

// returns true when the product was added
export type AddHandler = (id: number, quantity?: number, choice?: Partial<Choice>) => boolean;

interface ProductCardProps {
  product: Product;
  inWishlist: boolean;
  onAdd: AddHandler;
  onToggleWishlist: (id: number) => void;
  index?: number;
  animate?: boolean;
  eager?: boolean;
  sizes?: string;
}

// one product tile: the photo on its field, brand and name, price and an always visible add button.
// colour dots under the photo swap it, and "add" takes the colour you are looking at
// (the first configuration is used; the product page offers the others)
function ProductCardBase({
  product,
  inWishlist,
  onAdd,
  onToggleWishlist,
  index = 0,
  animate = false,
  eager = false,
  sizes = "(max-width: 768px) 46vw, 350px",
}: ProductCardProps) {
  const outOfStock = product.stock === 0;
  const [colourIndex, setColourIndex] = useState(0);
  const [added, setAdded] = useState(false);
  const [popped, setPopped] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const colour = product.colours[colourIndex];
  const url = "/product/" + product.id + (colourIndex > 0 ? "?colour=" + encodeURIComponent(colour.name) : "");

  useEffect(() => () => clearTimeout(timer.current), []);

  function handleAdd() {
    if (onAdd(product.id, 1, { colour: colour?.name })) {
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
    <article className={classes.join(" ")} style={{ "--i": index, ...roomStyle(colour) }}>
      <div className={"product-media" + (product.imageFit === "cover" ? " is-cover" : "")}>
        <Link className="product-image-button" to={url} tabIndex={-1} aria-hidden="true">
          <ProductImage key={colour?.image ?? product.image} src={colour?.image ?? product.image} alt="" sizes={sizes} eager={eager} />
        </Link>
        {outOfStock && <span className="badge badge-sold">Sold out</span>}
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

      {/* one colour still gets its dot, so names line up across a row */}
      {product.colours.length === 1 && (
        <div className="card-swatches" aria-hidden="true">
          <span className="card-swatch">
            <span className="swatch" style={{ "--swatch": product.colours[0].swatch }} />
          </span>
        </div>
      )}
      {product.colours.length > 1 && (
        <div className="card-swatches" role="group" aria-label={product.name + " colours"}>
          {product.colours.map((item, itemIndex) => (
            <button
              key={item.name}
              type="button"
              className="card-swatch"
              aria-pressed={itemIndex === colourIndex}
              aria-label={item.name}
              title={item.name}
              onClick={() => setColourIndex(itemIndex)}
            >
              <span className="swatch" style={{ "--swatch": item.swatch }} />
            </button>
          ))}
        </div>
      )}

      <div className="product-info">
        <p className="product-brand">{product.brand}</p>
        <h3 className="product-name">
          <Link to={url}>{product.name}</Link>
        </h3>
        <p className="product-variant">
          {colour ? colour.name : product.category}
          {/* shown on phones, where the row of dots can run past the card */}
          {product.colours.length > 3 && (
            <span className="colour-count">
              , {colourIndex + 1} of {product.colours.length}
            </span>
          )}
        </p>
        <div className="product-foot">
          <PriceDisplay product={product} />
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
