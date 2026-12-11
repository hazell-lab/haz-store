import { Link } from "react-router-dom";
import { ProductImage } from "../../components/ProductImage.jsx";
import { DEPARTMENTS, departmentUrl } from "../../config.js";

// the four departments as an index: the name large, what is in it, and three of its products
export function DepartmentIndex({ products }) {
  return (
    <ul className="dept-index">
      {DEPARTMENTS.map((department) => {
        const items = products.filter((product) => department.categories.includes(product.category));
        return (
          <li key={department.name}>
            <Link className="dept-row" to={departmentUrl(department)}>
              <span className="dept-name">{department.name}</span>
              <span className="dept-kinds">{department.categories.join(", ")}</span>
              <span className="dept-count">
                {items.length} {items.length === 1 ? "product" : "products"}
              </span>
              <span className="dept-thumbs" aria-hidden="true">
                {items.slice(0, 3).map((product) => (
                  <span className={"dept-thumb field" + (product.imageFit === "cover" ? " is-cover" : "")} key={product.id}>
                    <ProductImage src={product.image} alt="" />
                  </span>
                ))}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
