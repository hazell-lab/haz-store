import { Link } from "react-router-dom";
import type { Product } from "../../types.ts";
import { ProductImage } from "../../components/ProductImage.tsx";
import { DEPARTMENTS, departmentUrl } from "../../config.ts";
import { getProductsByIds } from "../../utils/catalog.ts";

// the four departments as four walls of the shop. the one you walk up to opens wider and shows more of what is on it
export function DepartmentIndex({ products }: { products: Product[] }) {
  return (
    <ul className="walls">
      {DEPARTMENTS.map((department) => {
        const count = products.filter((product) => department.categories.includes(product.category)).length;
        return (
          <li key={department.name} className="wall" style={{ "--room": department.room }}>
            <Link to={departmentUrl(department)}>
              <span className="wall-name">{department.name}</span>{" "}
              <span className="wall-kinds">
                {department.categories.join(", ")}{" "}
                <span className="wall-count">
                  {count} {count === 1 ? "product" : "products"}
                </span>
              </span>
              <span className="wall-shelf" aria-hidden="true">
                {getProductsByIds(products, department.display).map((product) => (
                  <span className="wall-item" key={product.id}>
                    <ProductImage src={product.image} alt="" sizes="(max-width: 768px) 40vw, 320px" />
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
