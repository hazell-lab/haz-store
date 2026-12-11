import { Link } from "react-router-dom";
import { describeChoice } from "../utils/cart.js";
import { formatPrice } from "../utils/format.js";
import { ProductImage } from "./ProductImage.jsx";
import { QuantitySelector } from "./QuantitySelector.jsx";

// one line in the bag (drawer and bag page): a product in one colour and configuration
export function CartItem({ line, onQuantity, onRemove, onNavigate }) {
  const { product, quantity, unitPrice, lineTotal, key, image } = line;
  const choice = describeChoice(line);
  const spokenName = product.name + (choice ? ", " + choice : "");

  return (
    <li className="cart-item">
      <div className={"cart-thumb" + (product.imageFit === "cover" ? " is-cover" : "")}>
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
