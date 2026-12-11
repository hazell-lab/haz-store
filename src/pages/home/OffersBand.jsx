import { Link } from "react-router-dom";
import { ProductImage } from "../../components/ProductImage.jsx";
import { useCart } from "../../hooks/useCart.js";
import { formatPrice } from "../../utils/format.js";
import { getSalePrice, getSavings } from "../../utils/pricing.js";
import { SectionHeader } from "./SectionHeader.jsx";
import { departmentSlug } from "../../config.js";

// offers are set apart from the editorial picks: a dark band and a price list, not another grid of plates.
// the saving is the headline of each line, because that is what an offer is about
export function OffersBand({ products }) {
  const { add } = useCart();
  if (products.length === 0) {
    return null;
  }

  return (
    <section className="section offers" id="deals" aria-labelledby="dealsTitle">
      <div className="container">
        <SectionHeader
          title="Current offers"
          id="dealsTitle"
          subtitle="The biggest discounts right now. The price on the list is the price you pay."
        />
        <ul className="offer-list">
          {products.map((product) => {
            const soldOut = product.stock === 0;
            return (
              <li key={product.id} className="offer">
                <span className="offer-plate" data-dept={departmentSlug(product.category)} aria-hidden="true">
                  <ProductImage src={product.image} alt="" />
                </span>
                <div className="offer-text">
                  <p className="offer-saving">
                    <span className="badge badge-inline">Save {formatPrice(getSavings(product))}</span>
                  </p>
                  <h3 className="offer-name">
                    <Link to={"/product/" + product.id}>{product.name}</Link>
                  </h3>
                  <p className="offer-price">
                    <span className="price">{formatPrice(getSalePrice(product))}</span>{" "}
                    <span className="old-price">
                      <span className="visually-hidden">was </span>
                      {formatPrice(product.price)}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-invert btn-small offer-add"
                  onClick={() => add(product.id, 1)}
                  disabled={soldOut}
                  aria-label={soldOut ? "Sold out: " + product.name : "Add " + product.name + " to your bag"}
                >
                  {soldOut ? "Sold out" : "Add"}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
