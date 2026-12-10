import { useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../../components/Icon.jsx";
import { ProductImage } from "../../components/ProductImage.jsx";
import { getCategoryCover, getProductsInCategory } from "../../utils/catalog.js";
import { pad } from "../../utils/format.js";

// text-led department index: large serif names in a numbered list,
// with a preview plate that follows hover and focus (a thumbnail rail on phones)
export function Departments({ products, categories }) {
  const [preview, setPreview] = useState(0);

  return (
    <div className="category-index">
      <ul className="category-list">
        {categories.map((category, index) => {
          const cover = getCategoryCover(products, category.name);
          const count = getProductsInCategory(products, category.name).length;
          return (
            <li key={category.name}>
              <Link
                className={"category-card" + (preview === index ? " is-preview" : "")}
                to={"/shop?category=" + encodeURIComponent(category.name)}
                onPointerEnter={() => setPreview(index)}
                onFocus={() => setPreview(index)}
              >
                <span className="category-num" aria-hidden="true">
                  {pad(index + 1)}
                </span>
                <span className="category-thumb" aria-hidden="true">
                  {cover && <ProductImage src={cover.image} alt="" />}
                </span>
                <span className="category-name">{category.name}</span>
                <span className="category-count">
                  {count} <span className="visually-hidden">products</span>
                </span>
                <Icon name="arrow" />
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="category-preview" aria-hidden="true">
        {categories.map((category, index) => {
          const cover = getCategoryCover(products, category.name);
          return cover ? (
            <img
              key={category.name}
              src={cover.image}
              alt=""
              loading="lazy"
              decoding="async"
              className={index === preview ? "is-active" : undefined}
            />
          ) : null;
        })}
        <div className="category-preview-label">
          <span>{categories[preview] ? categories[preview].name : ""}</span>
          <span>{pad(preview + 1) + " / " + pad(categories.length)}</span>
        </div>
      </div>
    </div>
  );
}
