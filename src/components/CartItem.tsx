import { Link } from "react-router-dom";
import type { CartLine } from "../types.ts";
import { describeChoice } from "../utils/cart.ts";
import { formatPrice } from "../utils/format.ts";
import { ProductImage } from "./ProductImage.tsx";
import { QuantitySelector } from "./QuantitySelector.tsx";

// one line in the bag (drawer and bag page): a product in one colour and configuration
interface CartItemProps {
  line: CartLine;
  onQuantity: (key: string, quantity: number) => void;
  onRemove: (key: string) => void;
  onNavigate?: () => void;
}

export function CartItem({ line, onQuantity, onRemove, onNavigate }: CartItemProps) {
  const { product, quantity, unitPrice, lineTotal, key, image } = line;
  const choice = describeChoice(line);
  const spokenName = product.name + (choice ? ", " + choice : "");

  return (
    <li className="cart-item">
      <div className={"cart-thumb" + (product.imageFit === "cover" ? " is-cover" : "")} style={{ "--room": line.room }}>
        <ProductImage src={image} alt="" />
      </div>
      <div className="cart-item-info">
        <p className="cart-item-brand">{product.brand}</p>
        <h3 className="cart-item-name">
          <Link to={"/product/" + product.id + (line.colour ? "?colour=" + encodeURIComponent(line.colour) : "")} onClick={onNavigate}>
            {product.name}
          </Link>
        </h3>
        {choice && <p className="cart-item-choice">{choice}</p>}
        <p className="cart-item-price">{formatPrice(unitPrice)} each</p>
        <QuantitySelector
          value={quantity}
          max={line.maxQuantity}
          allowBelowMin
          itemName={spokenName}
          onChange={(next) => onQuantity(key, next)}
        />
      </div>
      <div className="cart-item-right">
        <span className="cart-item-subtotal">{formatPrice(lineTotal)}</span>
        <button type="button" className="remove-btn" onClick={() => onRemove(key)} aria-label={"Remove " + spokenName + " from your bag"}>
          Remove
        </button>
      </div>
    </li>
  );
}
