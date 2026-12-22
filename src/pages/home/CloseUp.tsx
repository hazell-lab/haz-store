import { Link } from "react-router-dom";
import type { Product } from "../../types.ts";
import { ProductImage } from "../../components/ProductImage.tsx";
import { CLOSE_UP } from "../../config.ts";
import { getProductById } from "../../utils/catalog.ts";
import { roomStyle } from "../../utils/rooms.ts";

// one product up close: it stays in view and turns a little while three of its published figures scroll past
export function CloseUp({ products }: { products: Product[] }) {
  const product = getProductById(products, CLOSE_UP.id);
  if (!product) return null;
  const figures = CLOSE_UP.figures.filter(({ spec, figure }) => product.specs[spec]?.includes(figure));
  if (figures.length === 0) return null;

  return (
    <section className="closeup" aria-labelledby="closeUpTitle" style={roomStyle(product.colours[0])}>
      <div className="container closeup-grid">
        <div className="closeup-photo" aria-hidden="true">
          <ProductImage src={product.image} alt="" sizes="(max-width: 768px) 60vw, 50vw" />
        </div>
        <div className="closeup-copy">
          <h2 className="section-title" id="closeUpTitle">
            A closer look at {product.brand}&rsquo;s {product.name}
          </h2>
          <dl>
            {figures.map(({ spec, figure }) => (
              <div className="closeup-figure" key={spec}>
                <dt>{spec}</dt>
                <dd>
                  <span className="closeup-number" aria-hidden="true">
                    {figure}
                  </span>
                  <span className="closeup-text">{product.specs[spec]}</span>
                </dd>
              </div>
            ))}
          </dl>
          <Link to={"/product/" + product.id} className="btn btn-primary">
            View {product.name}
          </Link>
        </div>
      </div>
    </section>
  );
}
