import { FREE_SHIPPING_LIMIT } from "../../config.js";
import { getStoreStats } from "../../utils/catalog.js";

// brand story: one serif statement, the numbers behind it, and an honest note
// every number comes from the product data or the store rules, nothing is made up
export function Story({ products, categories, ready }) {
  const stats = ready ? getStoreStats(products, categories) : null;
  const items = stats
    ? [
        { value: String(stats.productCount), label: "Products in the range, each one chosen on purpose" },
        { value: String(stats.categoryCount), label: "Departments, from laptops to cables" },
        { value: stats.averageRating.toFixed(1), label: "Average product rating across the store" },
        { value: "RM" + FREE_SHIPPING_LIMIT, label: "Spend for free delivery anywhere in Malaysia" },
      ]
    : [];

  return (
    <section className="section story" id="story" aria-labelledby="storyTitle">
      <div className="container story-inner">
        <p className="kicker reveal">Our story</p>
        <h2 className="story-statement reveal" id="storyTitle">
          We stock fewer things, explain them plainly and price them fairly, <em>so choosing technology feels less like homework.</em>
        </h2>
        {items.length > 0 && (
          <dl className="story-stats">
            {items.map((item) => (
              <div className="story-stat reveal" key={item.label}>
                <dt>{item.label}</dt>
                <dd>{item.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <p className="story-note reveal">
          Haz Store is a fictional shop made for a front-end portfolio project. Products, prices and stock are sample data, and no real
          orders, payments or deliveries take place.
        </p>
      </div>
    </section>
  );
}
