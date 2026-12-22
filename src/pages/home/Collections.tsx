import { Link } from "react-router-dom";
import type { Product } from "../../types.ts";
import { ProductImage } from "../../components/ProductImage.tsx";
import { COLLECTIONS } from "../../config.ts";
import { useCart } from "../../hooks/useCart.ts";
import { fullName, getProductsByIds } from "../../utils/catalog.ts";
import { formatPrice } from "../../utils/format.ts";
import { getSalePrice } from "../../utils/pricing.ts";

// how wide each photo is shown, largest first
const ITEM_SIZES = ["(max-width: 768px) 62vw, 33vw", "(max-width: 768px) 34vw, 18vw", "(max-width: 768px) 24vw, 13vw"];

// two small edits of products that belong together, told the way a shop assistant would
export function Collections({ products }: { products: Product[] }) {
  const { addMany } = useCart();
  return (
    <section className="section collections" id="collections" aria-labelledby="collectionsTitle">
      <div className="container">
        <h2 className="visually-hidden" id="collectionsTitle">
          Collections
        </h2>
        {COLLECTIONS.map((collection, collectionIndex) => {
          const items = getProductsByIds(products, collection.ids);
          if (items.length === 0) return null;
          const total = items.reduce((sum, product) => sum + getSalePrice(product), 0);
          const titleId = "collection-" + collection.slug;
          return (
            <article className={"collection" + (collectionIndex % 2 ? " is-flipped" : "")} key={collection.slug} aria-labelledby={titleId}>
              <div className="collection-field" aria-hidden="true" style={{ "--room": collection.room }}>
                {items.map((product, itemIndex) => (
                  <span className={"collection-item collection-item-" + (itemIndex + 1)} key={product.id}>
                    <ProductImage src={product.image} alt="" sizes={ITEM_SIZES[itemIndex]} />
                  </span>
                ))}
              </div>
              <div className="collection-copy">
                <h3 className="collection-title" id={titleId}>
                  {collection.title}
                </h3>
                <p className="collection-text">{collection.text}</p>
                <ul className="collection-list">
                  {items.map((product) => (
                    <li key={product.id}>
                      <Link to={"/product/" + product.id}>
                        <span className="collection-list-name">{fullName(product)}</span>
                        <span className="price">{formatPrice(getSalePrice(product))}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <div className="collection-foot">
                  <p className="collection-total">
                    Together <span className="price">{formatPrice(total)}</span>
                  </p>
                  <button type="button" className="btn btn-outline" onClick={() => addMany(items.map((product) => ({ id: product.id })))}>
                    Add all {items.length} to bag
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
