import { Link } from "react-router-dom";
import type { Product } from "../types.ts";
import { roomStyle } from "../utils/rooms.ts";
import { PriceDisplay } from "./PriceDisplay.tsx";
import { ProductImage } from "./ProductImage.tsx";
import { StockText } from "./StockText.tsx";

// one saved product on the wishlist page
interface WishlistItemProps {
  product: Product;
  inCart: boolean;
  onAdd: (id: number, quantity: number) => void;
  onRemove: (id: number) => void;
}

export function WishlistItem({ product, inCart, onAdd, onRemove }: WishlistItemProps) {
  const outOfStock = product.stock === 0;

  return (
    <li className="cart-item">
      <div className={"cart-thumb" + (product.imageFit === "cover" ? " is-cover" : "")} style={roomStyle(product.colours[0])}>
        <ProductImage src={product.image} alt="" />
      </div>
      <div className="cart-item-info">
        <p className="cart-item-brand">{product.brand}</p>
        <h3 className="cart-item-name">
          <Link to={"/product/" + product.id}>{product.name}</Link>
        </h3>
        <PriceDisplay product={product} />
        {product.colours.length > 1 && <p className="cart-item-choice">{product.colours.length} colours</p>}
        <StockText product={product} onlyWhenLow />
        <button type="button" className="btn btn-outline btn-small" onClick={() => onAdd(product.id, 1)} disabled={outOfStock}>
          {outOfStock
            ? "Out of stock"
            : inCart
              ? "Add another"
              : product.colours.length > 1
                ? "Add in " + product.colours[0].name
                : "Add to bag"}
        </button>
      </div>
      <div className="cart-item-right">
        <span />
        <button
          type="button"
          className="remove-btn"
          onClick={() => onRemove(product.id)}
          aria-label={"Remove " + product.name + " from wishlist"}
        >
          Remove
        </button>
      </div>
    </li>
  );
}
