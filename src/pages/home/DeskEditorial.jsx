import { Link } from "react-router-dom";
import { Icon } from "../../components/Icon.jsx";
import { ProductImage } from "../../components/ProductImage.jsx";
import { DESK_EDIT_IDS } from "../../config.js";
import { getProductsByIds } from "../../utils/catalog.js";
import { formatPrice, pad } from "../../utils/format.js";
import { getSalePrice } from "../../utils/pricing.js";

// editorial spread: one large plate, one small plate and a short story
// with the three products it mentions. the plates repeat the list links, so they skip the tab order
export function DeskEditorial({ products }) {
  const picks = getProductsByIds(products, DESK_EDIT_IDS);
  if (picks.length < 2) {
    return null;
  }
  const [lead, second] = picks;

  return (
    <section className="section editorial" id="desk" aria-labelledby="deskTitle">
      <div className="container editorial-inner">
        <Link to={"/product/" + lead.id} className="editorial-plate editorial-plate-large reveal" tabIndex={-1} aria-hidden="true">
          <ProductImage src={lead.image} alt="" />
          <span className="editorial-caption">
            <span>{pad(1)}</span>
            {lead.name}
          </span>
        </Link>

        <div className="editorial-side">
          <Link to={"/product/" + second.id} className="editorial-plate editorial-plate-small reveal" tabIndex={-1} aria-hidden="true">
            <ProductImage src={second.image} alt="" />
            <span className="editorial-caption">
              <span>{pad(2)}</span>
              {second.name}
            </span>
          </Link>

          <div className="editorial-text reveal">
            <p className="kicker">The desk edit</p>
            <h2 className="editorial-title" id="deskTitle">
              A desk that <em>gets out of the way.</em>
            </h2>
            <p className="editorial-body">
              A 1.3 kg laptop that lasts the working day, a full-size keyboard with tactile switches and a quiet mouse that runs for months
              on one battery. Three things that make the desk feel calmer, and nothing that needs a manual.
            </p>
            <ol className="editorial-list">
              {picks.map((product, index) => (
                <li key={product.id}>
                  <Link to={"/product/" + product.id}>
                    <span className="editorial-list-num" aria-hidden="true">
                      {pad(index + 1)}
                    </span>
                    <span className="editorial-list-name">{product.name}</span>
                    <span className="editorial-list-price">{formatPrice(getSalePrice(product))}</span>
                  </Link>
                </li>
              ))}
            </ol>
            <Link to="/shop?category=Keyboards,Mice,Accessories" className="btn-link">
              Shop the desk <Icon name="arrow" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
