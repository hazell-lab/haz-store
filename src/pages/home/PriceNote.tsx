import { useMemo } from "react";
import type { Product } from "../../types.ts";

// where every price comes from, grouped by store, so a visitor can check any of them
export function PriceNote({ products }: { products: Product[] }) {
  const sources = useMemo(() => {
    const groups = new Map<string, { store: string; demo: boolean; names: string[] }>();
    products.forEach((product) => {
      const key = product.source.store + (product.source.demo ? " demo" : "");
      const group = groups.get(key) ?? { store: product.source.store, demo: product.source.demo, names: [] };
      group.names.push(product.name);
      groups.set(key, group);
    });
    return [...groups.values()].sort((a, b) => Number(a.demo) - Number(b.demo) || b.names.length - a.names.length);
  }, [products]);

  return (
    <section className="section section-alt price-note" id="prices" aria-labelledby="pricesTitle">
      <div className="container price-note-grid">
        <div className="price-note-copy">
          <h2 className="section-title" id="pricesTitle">
            Prices you can check
          </h2>
          <p className="prose">
            Every product here is real and every photograph comes from its maker. Prices are the list prices on each brand&rsquo;s own
            Malaysian store, checked in December 2026 and linked from every product page, so you can see the same figure there.
          </p>
          <p className="prose">
            Where a brand shows no Malaysian price, we say so and the figure is a demo price. Stock levels are made up, and checkout is a
            demo: nothing is charged or shipped.
          </p>
        </div>
        <table className="price-table">
          <caption className="visually-hidden">Where each price comes from</caption>
          <thead>
            <tr>
              <th scope="col">Store checked</th>
              <th scope="col">Price</th>
              <th scope="col">Products</th>
            </tr>
          </thead>
          <tbody>
            {sources.map((source) => (
              <tr key={source.store + source.demo}>
                <th scope="row">{source.store}</th>
                <td className={source.demo ? "is-demo" : undefined}>{source.demo ? "Demo price" : "List price"}</td>
                <td>{source.names.join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
