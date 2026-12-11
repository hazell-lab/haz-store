import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../../components/Icon.jsx";
import { PriceDisplay } from "../../components/PriceDisplay.jsx";
import { ProductImage } from "../../components/ProductImage.jsx";
import { useCart } from "../../hooks/useCart.js";
import { SectionHeader } from "./SectionHeader.jsx";
import { departmentSlug } from "../../config.js";

// one pick told at length (drawing, verdict and what its first week is about), then three told briefly
export function EditorsPicks({ products }) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const [lead, ...others] = products;
  if (!lead) {
    return null;
  }
  const firstNote = lead.notes?.[0];
  const leadUrl = "/product/" + lead.id;
  const soldOut = lead.stock === 0;

  function handleAdd() {
    if (add(lead.id, 1)) {
      // the button says what happened for a moment, the toast says where it went
      setAdded(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setAdded(false), 1400);
    }
  }

  return (
    <section className="section picks" id="featured" aria-labelledby="featuredTitle">
      <div className="container">
        <SectionHeader
          title="Editor's picks"
          id="featuredTitle"
          subtitle="The products with the clearest verdicts. One told in full, three more worth reading."
          action={
            <Link to="/shop" className="btn-link">
              Shop all products
            </Link>
          }
        />
        <div className="picks-layout">
          <article className="pick-lead">
            <Link className="pick-lead-plate" data-dept={departmentSlug(lead.category)} to={leadUrl} tabIndex={-1} aria-hidden="true">
              <ProductImage src={lead.image} alt="" />
            </Link>
            <div className="pick-lead-text">
              <p className="pick-category">{lead.category}</p>
              <h3 className="pick-lead-name">
                <Link to={leadUrl}>{lead.name}</Link>
              </h3>
              {lead.verdict && <p className="pick-lead-verdict">{lead.verdict}</p>}
              {firstNote && (
                <div className="pick-note">
                  <p className="pick-note-when">{firstNote.when}</p>
                  <p className="pick-note-text">{firstNote.text}</p>
                </div>
              )}
              <div className="pick-lead-buy">
                <PriceDisplay product={lead} />
                <button
                  type="button"
                  className={"btn btn-primary" + (added ? " is-added" : "")}
                  onClick={handleAdd}
                  disabled={soldOut}
                  aria-label={(soldOut ? "Sold out: " : added ? "Added to bag: " : "Add to bag: ") + lead.name}
                >
                  {added && <Icon name="check" />}
                  {soldOut ? "Sold out" : added ? "Added" : "Add to bag"}
                </button>
                <Link className="btn-link" to={leadUrl}>
                  Read the long test
                </Link>
              </div>
            </div>
          </article>

          <ul className="pick-list">
            {others.map((product) => (
              <li key={product.id}>
                <Link className="pick-row" to={"/product/" + product.id}>
                  <span className="pick-row-plate" data-dept={departmentSlug(product.category)} aria-hidden="true">
                    <ProductImage src={product.image} alt="" />
                  </span>
                  <span className="pick-row-text">
                    <span className="pick-row-name">{product.name}</span>
                    {product.verdict && <span className="pick-row-verdict">{product.verdict}</span>}
                    <PriceDisplay product={product} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
