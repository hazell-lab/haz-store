import { Link } from "react-router-dom";
import { ProductImage } from "../../components/ProductImage.jsx";
import { DEPARTMENTS, DESK_EDIT_IDS, departmentUrl } from "../../config.js";
import { getProductsByIds } from "../../utils/catalog.js";
import { formatPrice } from "../../utils/format.js";
import { getSalePrice } from "../../utils/pricing.js";

// editorial spread: three drawings on one plate, a short piece of writing and the products it mentions.
// the plate repeats the list links, so it skips the tab order
export function DeskEditorial({ products }) {
  const picks = getProductsByIds(products, DESK_EDIT_IDS);
  if (picks.length < 2) {
    return null;
  }
  const desk = DEPARTMENTS.find((department) => department.name === "Desk");

  return (
    <section className="section editorial" id="desk" aria-labelledby="deskTitle">
      <div className="container editorial-inner">
        <div className="editorial-plate" data-dept="desk" aria-hidden="true">
          {picks.map((product) => (
            <ProductImage key={product.id} src={product.image} alt="" className="editorial-piece" />
          ))}
        </div>

        <div className="editorial-text">
          <h2 className="section-title editorial-title" id="deskTitle">
            A desk that gets out of the way.
          </h2>
          <p className="prose editorial-body">
            A 1.3 kg laptop, a full-size keyboard with tactile switches and a quiet mouse that runs on one battery for months. Three things
            that make a desk feel calmer, and nothing that needs a manual.
          </p>
          <ul className="editorial-list">
            {picks.map((product) => (
              <li key={product.id}>
                <Link to={"/product/" + product.id}>
                  <span className="editorial-list-name">{product.name}</span>
                  <span className="editorial-list-price">{formatPrice(getSalePrice(product))}</span>
                </Link>
              </li>
            ))}
          </ul>
          {desk && (
            <Link to={departmentUrl(desk)} className="btn-link">
              Shop the desk department
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
