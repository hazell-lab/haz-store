import { Link } from "react-router-dom";
import { ProductImage } from "../../components/ProductImage.jsx";
import { DEPARTMENTS, departmentUrl } from "../../config.js";

// the same four departments as the header, each with the drawing of one of its products
export function Departments({ products }) {
  return (
    <ul className="department-grid">
      {DEPARTMENTS.map((department) => {
        const items = products.filter((product) => department.categories.includes(product.category));
        const cover = items.find((product) => product.featured) || items[0];
        return (
          <li key={department.name}>
            <Link className="department-card" to={departmentUrl(department)}>
              <span className="department-plate" data-dept={department.slug} aria-hidden="true">
                {cover && <ProductImage src={cover.image} alt="" />}
              </span>
              <span className="department-name">{department.name}</span>
              <span className="department-meta">
                <span className="department-kinds">{department.categories.join(", ")}, </span>
                {items.length} {items.length === 1 ? "product" : "products"}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
