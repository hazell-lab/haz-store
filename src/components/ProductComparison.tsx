import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { Product } from "../types.ts";
import { getProductsInCategory } from "../utils/catalog.ts";
import { formatPrice } from "../utils/format.ts";
import { getSalePrice, hasPriceRange } from "../utils/pricing.ts";
import { roomStyle } from "../utils/rooms.ts";
import { Icon } from "./Icon.tsx";
import { ProductImage } from "./ProductImage.tsx";

// the specification rows that at least two of the products share, in the order the current product lists them,
// so every row compares something rather than showing a column of dashes
export function getSharedSpecRows(products: Pick<Product, "specs">[]) {
  const order: string[] = [];
  for (const product of products) {
    for (const key of Object.keys(product.specs)) {
      if (!order.includes(key)) order.push(key);
    }
  }
  return order.filter((key) => products.filter((product) => product.specs[key]).length >= 2);
}

interface ColumnView {
  first: number;
  last: number;
  atStart: boolean;
  atEnd: boolean;
}

// which product columns are in view when the table is narrower than its content (phones).
// returns nothing while the whole table fits, so the hint and buttons only appear when they help
function useScrollColumns(count: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<ColumnView | null>(null);

  const measure = useCallback(() => {
    const box = ref.current;
    if (!box) return;
    if (box.scrollWidth - box.clientWidth < 4) {
      setView(null);
      return;
    }
    const heads = [...box.querySelectorAll<HTMLElement>("thead th")];
    const label = box.querySelector<HTMLElement>("thead td")?.offsetWidth ?? 0;
    const left = box.scrollLeft + label;
    const right = box.scrollLeft + box.clientWidth;
    // a column counts as shown when most of it is visible
    const shown = heads
      .map((head, index) => ({ index, start: head.offsetLeft, end: head.offsetLeft + head.offsetWidth }))
      .filter((col) => Math.min(col.end, right) - Math.max(col.start, left) > (col.end - col.start) * 0.6)
      .map((col) => col.index);
    setView({
      first: shown.length ? shown[0] : 0,
      last: shown.length ? shown[shown.length - 1] : 0,
      atStart: box.scrollLeft < 4,
      atEnd: box.scrollLeft + box.clientWidth >= box.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    const box = ref.current;
    if (!box) return undefined;
    measure();
    box.addEventListener("scroll", measure, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(box);
    return () => {
      box.removeEventListener("scroll", measure);
      observer?.disconnect();
    };
  }, [measure, count]);

  // move by one product column, snapping takes care of the exact stop
  function step(direction: 1 | -1) {
    const box = ref.current;
    const head = box?.querySelector<HTMLElement>("thead th");
    if (!box || !head) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    box.scrollBy({ left: direction * head.offsetWidth, behavior: reduce ? "auto" : "smooth" });
  }

  return { ref, view, step };
}

// the product next to the others in its category, as a real table (apple style comparison, our own layout).
// on phones it scrolls sideways: the next product peeks in, columns snap, the row names stay put,
// and a line above says which products are in view, with buttons to move one product at a time
export function ProductComparison({ product, products, limit = 3 }: { product: Product; products: Product[]; limit?: number }) {
  const others = getProductsInCategory(products, product.category).filter((item) => item.id !== product.id);
  const columns = [product, ...others].slice(0, limit);
  const { ref, view, step } = useScrollColumns(columns.length);
  if (columns.length < 2) {
    return null;
  }
  const rows = getSharedSpecRows(columns);
  const scrollClasses = ["compare-scroll"];
  if (view && !view.atStart) scrollClasses.push("has-before");
  if (view && !view.atEnd) scrollClasses.push("has-after");

  return (
    <section className="container pdp-compare" aria-labelledby="compareTitle">
      <div className="pdp-compare-head">
        <h2 className="section-title section-title-small" id="compareTitle">
          How it compares
        </h2>
        <p className="source-note">
          The other {product.category.toLowerCase()} in the store, side by side, from each maker&rsquo;s published specifications.
        </p>
      </div>
      {view && (
        <div className="compare-bar">
          <p className="compare-status" aria-live="polite">
            {view.first === view.last
              ? `Showing ${columns[view.first].name}, ${view.first + 1} of ${columns.length}`
              : `Showing ${view.first + 1} to ${view.last + 1} of ${columns.length} products`}
          </p>
          <div className="compare-steps">
            <button
              type="button"
              className="icon-btn compare-step is-back"
              onClick={() => step(-1)}
              disabled={view.atStart}
              aria-label="Previous product"
            >
              <Icon name="chevron" />
            </button>
            <button type="button" className="icon-btn compare-step" onClick={() => step(1)} disabled={view.atEnd} aria-label="Next product">
              <Icon name="chevron" />
            </button>
          </div>
        </div>
      )}
      <div className="compare-frame">
        <div
          ref={ref}
          className={scrollClasses.join(" ")}
          tabIndex={0}
          role="region"
          aria-label="Comparison table, scrolls sideways on small screens"
          style={{ "--cols": columns.length }}
        >
          <table className="compare-table">
            <colgroup>
              <col className="compare-col-label" />
              {columns.map((item) => (
                <col key={item.id} className="compare-col" />
              ))}
            </colgroup>
            <thead>
              <tr>
                <td />
                {columns.map((item) => (
                  <th key={item.id} scope="col" className={item.id === product.id ? "is-current" : undefined}>
                    <span
                      className={"compare-plate" + (item.imageFit === "cover" ? " is-cover" : "")}
                      style={roomStyle(item.colours[0])}
                      aria-hidden="true"
                    >
                      <ProductImage src={item.image} alt="" />
                    </span>
                    {item.id === product.id ? (
                      <span className="compare-name">
                        <span className="compare-brand">{item.brand}</span>
                        {item.name}
                        <span className="compare-current">This product</span>
                      </span>
                    ) : (
                      <Link className="compare-name" to={"/product/" + item.id}>
                        <span className="compare-brand">{item.brand}</span>
                        {item.name}
                      </Link>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Price</th>
                {columns.map((item) => (
                  <td key={item.id} className="compare-price">
                    {(hasPriceRange(item) ? "From " : "") + formatPrice(getSalePrice(item))}
                  </td>
                ))}
              </tr>
              {rows.map((key) => (
                <tr key={key}>
                  <th scope="row">{key}</th>
                  {columns.map((item) => (
                    <td key={item.id}>{item.specs[key] ?? <span className="compare-none">Not listed</span>}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
