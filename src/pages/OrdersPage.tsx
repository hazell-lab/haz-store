import { Link } from "react-router-dom";
import type { Order } from "../types.ts";
import { CatalogGate } from "../components/CatalogGate.tsx";
import { EmptyState } from "../components/States.tsx";
import { useCart } from "../hooks/useCart.ts";
import { useOrders } from "../hooks/useOrders.ts";
import { usePageTitle } from "../hooks/usePageMeta.ts";
import { ROUTE_META } from "../utils/routeMeta.ts";
import { describeChoice } from "../utils/cart.ts";
import { formatPrice } from "../utils/format.ts";

const dateFormat = new Intl.DateTimeFormat("en-MY", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function OrderCard({ order, onBuyAgain }: { order: Order; onBuyAgain: (order: Order) => void }) {
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const titleId = "order-" + order.number;
  return (
    <li>
      <article className="order-card" aria-labelledby={titleId}>
        <header className="order-card-header">
          <div>
            <h2 id={titleId} className="order-card-title">
              {order.number}
            </h2>
            <p className="order-card-date">
              <time dateTime={order.date}>{dateFormat.format(new Date(order.date))}</time>, {itemCount} {itemCount === 1 ? "item" : "items"}
              , {order.payment} (demo)
            </p>
          </div>
          <p className="order-card-total">{formatPrice(order.total)}</p>
        </header>
        <ul className="order-card-items">
          {order.items.map((item, index) => (
            <li key={item.id + "-" + index}>
              <Link to={"/product/" + item.id}>
                {item.name}
                {describeChoice(item) && <span className="order-card-choice"> ({describeChoice(item)})</span>}
              </Link>
              <span>
                {item.quantity} × {formatPrice(item.unitPrice)}
              </span>
            </li>
          ))}
        </ul>
        {order.discount > 0 && (
          <p className="order-card-note">
            Promo {order.promoCode}: −{formatPrice(order.discount)}
          </p>
        )}
        <button type="button" className="btn btn-outline btn-small" onClick={() => onBuyAgain(order)}>
          Buy again
        </button>
      </article>
    </li>
  );
}

function OrdersContent() {
  const { orders, clear } = useOrders();
  const { addMany } = useCart();

  if (orders.length === 0) {
    return (
      <EmptyState
        icon="bag"
        headingLevel={2}
        title="No demo orders yet."
        action={
          <Link to="/shop" className="btn btn-primary">
            Browse products
          </Link>
        }
      >
        Orders you place in the demo checkout are listed here, in this browser only.
      </EmptyState>
    );
  }

  return (
    <>
      <ul className="order-list" aria-label="Demo orders">
        {orders.map((order) => (
          <OrderCard key={order.number + order.date} order={order} onBuyAgain={(item) => addMany(item.items)} />
        ))}
      </ul>
      <button type="button" className="btn-link btn-link-muted order-clear" onClick={clear}>
        Clear order history
      </button>
    </>
  );
}

export default function OrdersPage() {
  usePageTitle(ROUTE_META.orders.title, ROUTE_META.orders.description);

  return (
    <section className="section page-section" aria-labelledby="ordersTitle">
      <div className="container">
        <header className="section-header section-header-split">
          <div>
            <h1 className="section-title" id="ordersTitle">
              Demo orders
            </h1>
          </div>
          <p className="section-subtitle">Orders placed from this browser. Nothing was charged or shipped.</p>
        </header>
        <CatalogGate skeletons={2}>
          <OrdersContent />
        </CatalogGate>
      </div>
    </section>
  );
}
