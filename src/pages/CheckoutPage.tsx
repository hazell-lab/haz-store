import { type KeyboardEvent, type MouseEvent, type SubmitEvent, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CheckoutAccount } from "../components/AccountPanel.tsx";
import { CartTotals, ShipProgress } from "../components/CartSummary.tsx";
import { CatalogGate } from "../components/CatalogGate.tsx";
import { FormField } from "../components/FormField.tsx";
import { Icon } from "../components/Icon.tsx";
import { ProductImage } from "../components/ProductImage.tsx";
import { DEMO_ORDER_DELAY, DEMO_PROMO, GUEST_ORDER_DAYS, MALAYSIAN_STATES, PAYMENT_METHODS, STORAGE_KEYS } from "../config.ts";
import { useAccount } from "../context/AccountContext.tsx";
import { useCatalog } from "../context/CatalogContext.tsx";
import { useToast } from "../context/ToastContext.tsx";
import { hasServer, sendOrder } from "../services/shopServer.ts";
import type { Order } from "../types.ts";
import { useCart } from "../hooks/useCart.ts";
import { useOrders } from "../hooks/useOrders.ts";
import { usePageTitle } from "../hooks/usePageMeta.ts";
import { ROUTE_META } from "../utils/routeMeta.ts";
import { formatPrice } from "../utils/format.ts";
import { describeChoice, getCartLines, getCartTotals } from "../utils/cart.ts";
import { fullName } from "../utils/catalog.ts";
import { checkPromoCode, createOrderRecord } from "../utils/orders.ts";
import {
  CHECKOUT_FIELDS,
  type CheckoutErrors,
  type CheckoutField,
  createOrderNumber,
  validateCheckout,
  validateField,
} from "../utils/validation.ts";

type FormValues = Record<CheckoutField | "payment", string>;

// what the confirmation shows
interface PlacedOrder extends Pick<Order, "number" | "payment" | "total"> {
  name: string;
  email: string;
  items: number;
}

interface Promo {
  code: string;
  percent: number;
}

const EMPTY_FORM: FormValues = {
  fullName: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  postcode: "",
  state: "",
  payment: PAYMENT_METHODS[0].value,
};

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// the confirmation is kept in session storage so a refresh does not lose it
// it is removed when the user leaves the checkout page
function readLastOrder(): PlacedOrder | null {
  try {
    const order = JSON.parse(window.sessionStorage.getItem(STORAGE_KEYS.lastOrder) ?? "null");
    const valid =
      order &&
      typeof order.number === "string" &&
      typeof order.name === "string" &&
      typeof order.email === "string" &&
      typeof order.payment === "string" &&
      Number.isFinite(order.total);
    return valid ? order : null;
  } catch {
    return null;
  }
}

function saveLastOrder(order: PlacedOrder | null) {
  try {
    if (order) {
      window.sessionStorage.setItem(STORAGE_KEYS.lastOrder, JSON.stringify(order));
    } else {
      window.sessionStorage.removeItem(STORAGE_KEYS.lastOrder);
    }
  } catch {
    // storage is blocked, the confirmation still shows until the page is left
  }
}

// where the customer is in the flow: bag, details, confirmation
const CHECKOUT_STEPS = ["Bag", "Details", "Confirmation"];

function CheckoutSteps({ current }: { current: number }) {
  return (
    <ol className="checkout-steps" aria-label="Checkout progress">
      {CHECKOUT_STEPS.map((label, index) => {
        const state = index < current ? "done" : index === current ? "current" : "next";
        return (
          <li key={label} className={"is-" + state} aria-current={state === "current" ? "step" : undefined}>
            <span className="checkout-step-num" aria-hidden="true">
              {index < current ? <Icon name="check" /> : index + 1}
            </span>
            {index === 0 && state === "done" ? <Link to="/cart">{label}</Link> : label}
            {state === "done" && <span className="visually-hidden"> (completed)</span>}
          </li>
        );
      })}
    </ol>
  );
}

// what was bought, standing together in the room of the first product
function OrderRoom({ number }: { number: string }) {
  const { orders } = useOrders();
  const { products } = useCatalog();
  const items = orders.find((order) => order.number === number)?.items ?? [];
  // photos on a solid backdrop cannot stand against a wall
  const lines = getCartLines(items, products).filter((line) => line.product.imageFit !== "cover");
  if (lines.length === 0) return null;
  return (
    <div className="order-room" style={{ "--room": lines[0].room }} aria-hidden="true">
      {lines.slice(0, 4).map((line) => (
        <span className="order-room-item" key={line.key}>
          <ProductImage src={line.image} alt="" sizes="(max-width: 768px) 44vw, 260px" />
        </span>
      ))}
    </div>
  );
}

function OrderSuccess({ order }: { order: PlacedOrder }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  return (
    <div className="order-success" tabIndex={-1} ref={ref} role="status">
      <OrderRoom number={order.number} />
      <span className="order-success-icon" aria-hidden="true">
        <Icon name="check" />
      </span>
      <h2>Thank you, {order.name}.</h2>
      <p>
        Your demo order {order.number} ({formatPrice(order.total)}, {order.payment}) was recorded
        {hasServer() ? "" : " in this browser only"}. No payment was taken and nothing will be shipped. In a real store, a confirmation
        would be sent to {order.email}.
      </p>
      <dl className="order-meta">
        <div>
          <dt>Order</dt>
          <dd>{order.number}</dd>
        </div>
        <div>
          <dt>Total</dt>
          <dd>{formatPrice(order.total)}</dd>
        </div>
        <div>
          <dt>Payment</dt>
          <dd>{order.payment}</dd>
        </div>
      </dl>
      <div className="order-success-actions">
        <Link to="/shop" className="btn btn-primary">
          Continue shopping
        </Link>
        <Link to="/orders" className="btn btn-outline">
          View demo orders
        </Link>
      </div>
    </div>
  );
}

interface PromoCodeProps {
  promo: Promo | null;
  onApply: (promo: Promo) => void;
  onRemove: () => void;
  disabled: boolean;
}

// one openly shown demo code, so the discount maths can be tried
function PromoCode({ promo, onApply, onRemove, disabled }: PromoCodeProps) {
  const [input, setInput] = useState("");
  const [message, setMessage] = useState("");

  function apply(event: KeyboardEvent | MouseEvent) {
    event.preventDefault();
    const result = checkPromoCode(input);
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    setMessage("");
    setInput("");
    onApply(result);
  }

  if (promo) {
    return (
      <div className="promo-box promo-applied" role="status">
        <p>
          <strong>{promo.code}</strong> applied: {promo.percent}% off the subtotal.
        </p>
        <button type="button" className="btn-link btn-link-muted" onClick={onRemove} disabled={disabled}>
          Remove code
        </button>
      </div>
    );
  }

  return (
    <div className="promo-box">
      <label htmlFor="promoCode">Promo code</label>
      <div className="promo-row">
        <input
          id="promoCode"
          className={"form-control" + (message ? " input-error" : "")}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && apply(event)}
          autoComplete="off"
          aria-invalid={message ? "true" : "false"}
          aria-describedby="promoHelp"
          disabled={disabled}
        />
        <button type="button" className="btn btn-outline" onClick={apply} disabled={disabled}>
          Apply
        </button>
      </div>
      <p id="promoHelp" className={message ? "error-message" : "form-note"} aria-live="polite">
        {message || "Demo store: try " + DEMO_PROMO.code + " for " + DEMO_PROMO.percent + "% off."}
      </p>
    </div>
  );
}

// why the server did not take an order, and what to do about it
const REFUSALS = {
  stock: "There is not enough left of a product in your bag. Your bag now holds what is left: check it, then place the order again.",
  price: "A price changed while this page was open. Reload the page to see the new total, then place the order again.",
  "signed-out": "You were signed out, so the order was not placed. Sign in again, or place it without an account.",
  busy: "That was a lot of orders in one minute. Wait a moment, then place the order again.",
  unreachable: "The shop could not be reached, so your order was not confirmed. Your bag is safe: check your connection, then try again.",
};

// opening the shop on this page has only just asked for the stock
const STOCK_AGE = 5000;

function CheckoutContent() {
  const { setStock, refreshStock } = useCatalog();
  const { token, forget } = useAccount();
  const { lines, clear } = useCart();
  const { orders: savedOrders, save: saveOrder } = useOrders();
  const [promo, setPromo] = useState<Promo | null>(null);
  const totals = getCartTotals(lines, promo ? promo.percent : 0);
  const { showToast } = useToast();
  const [values, setValues] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [touched, setTouched] = useState<Partial<Record<CheckoutField, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [refusal, setRefusal] = useState("");
  // the same bag sent again keeps its id, so a lost answer never becomes a second order
  const request = useRef({ id: "", contents: "" });
  const [order, setOrder] = useState(readLastOrder);
  // on phones and tablets the summary starts folded so the form comes first
  const [summaryOpen, setSummaryOpen] = useState(false);
  const mounted = useRef(true);

  // someone else may have bought from the shelf since the page was opened
  useEffect(() => refreshStock(STOCK_AGE), [refreshStock]);

  // save the order while the page is open, forget it when the page is left
  useEffect(() => {
    if (!order) {
      return undefined;
    }
    saveLastOrder(order);
    return () => saveLastOrder(null);
  }, [order]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  function update(name: keyof FormValues, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
    // the error goes away while the user fixes the field
    if (name !== "payment" && errors[name]) {
      setErrors((current) => ({ ...current, [name]: "" }));
    }
  }

  function handleBlur(name: CheckoutField) {
    setTouched((current) => ({ ...current, [name]: true }));
    // only check fields the user has typed in, so tabbing through does not shout errors
    if (values[name] !== "" || touched[name]) {
      setErrors((current) => ({ ...current, [name]: validateField(name, values[name]) }));
    }
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (submitting) {
      return;
    }
    if (lines.length === 0) {
      showToast("Your bag is empty");
      return;
    }
    const nextErrors = validateCheckout(values);
    setErrors(nextErrors);
    const firstError = CHECKOUT_FIELDS.find((name) => nextErrors[name]);
    if (firstError) {
      // every field id matches its name
      document.getElementById(firstError)?.focus();
      const count = CHECKOUT_FIELDS.filter((name) => nextErrors[name]).length;
      showToast(count === 1 ? "One field needs a fix" : count + " fields need a fix");
      return;
    }

    setSubmitting(true);
    setRefusal("");
    let record = createOrderRecord({
      number: createOrderNumber({ existing: savedOrders.map((saved) => saved.number) }),
      date: new Date(),
      lines,
      totals,
      payment: values.payment,
      promoCode: promo ? promo.code : null,
    });
    if (hasServer()) {
      // only what is bought is sent. the name, email and address stay in this browser
      const contents = {
        payment: record.payment,
        promoCode: record.promoCode,
        total: record.total,
        items: record.items.map(({ id, colour, option, quantity }) => ({ id, colour, option, quantity })),
      };
      if (request.current.contents !== JSON.stringify(contents)) {
        request.current = { id: crypto.randomUUID(), contents: JSON.stringify(contents) };
      }
      const answer = await sendOrder({ requestId: request.current.id, ...contents }, token);
      if (!answer.ok) {
        if (answer.reason === "signed-out") {
          forget();
        }
        if (answer.reason === "stock") {
          setStock(answer.stock);
        }
        setRefusal(REFUSALS[answer.reason]);
        setSubmitting(false);
        return;
      }
      record = answer.order;
      refreshStock();
    } else {
      // no server: wait a moment to show the loading state, nothing is sent anywhere
      await wait(DEMO_ORDER_DELAY);
      if (!mounted.current) {
        return;
      }
    }
    // an order on the server is placed, also when the page was left while waiting
    saveOrder(record);
    clear({ quiet: true });
    if (!mounted.current) {
      return;
    }
    setOrder({
      number: record.number,
      name: values.fullName.trim(),
      email: values.email.trim(),
      payment: record.payment,
      total: record.total,
      items: record.items.reduce((sum, item) => sum + item.quantity, 0),
    });
    setPromo(null);
    setValues(EMPTY_FORM);
    setTouched({});
    setSubmitting(false);
    showToast("Demo order placed");
  }

  if (order) {
    return (
      <>
        <CheckoutSteps current={2} />
        <OrderSuccess order={order} />
      </>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="checkout-empty is-visible">
        <p role={refusal ? "alert" : undefined}>
          {refusal
            ? "Everything in your bag has just sold out, so your bag is empty and no order was placed."
            : "Your bag is empty. Add a product and your order summary will appear here."}
        </p>
        <Link to="/shop" className="btn btn-outline">
          Browse the collection
        </Link>
      </div>
    );
  }

  const field = (name: CheckoutField) => ({
    id: name,
    value: values[name],
    error: errors[name],
    onChange: (event: { target: { value: string } }) => update(name, event.target.value),
    onBlur: () => handleBlur(name),
    disabled: submitting,
  });

  return (
    <>
      <CheckoutSteps current={1} />
      <div className="checkout-layout">
        <form className="checkout-form" noValidate onSubmit={handleSubmit} aria-busy={submitting}>
          <CheckoutAccount />
          <fieldset className="form-step">
            <legend className="form-title">
              <span className="step-num">1</span> Customer information
            </legend>
            <div className="form-grid">
              <FormField {...field("fullName")} label="Full name" autoComplete="name" full />
              <FormField {...field("email")} label="Email" type="email" autoComplete="email" />
              <FormField {...field("phone")} label="Phone number" type="tel" autoComplete="tel" placeholder="012-345 6789" />
            </div>
          </fieldset>

          <fieldset className="form-step">
            <legend className="form-title">
              <span className="step-num">2</span> Shipping address
            </legend>
            <div className="form-grid">
              <FormField {...field("address")} label="Address" autoComplete="street-address" full />
              <FormField {...field("city")} label="City" autoComplete="address-level2" />
              <FormField {...field("postcode")} label="Postcode" inputMode="numeric" autoComplete="postal-code" maxLength={5} />
              <FormField {...field("state")} label="State" as="select" autoComplete="address-level1" full>
                <option value="">Select state</option>
                {MALAYSIAN_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </FormField>
            </div>
          </fieldset>

          <fieldset className="form-step payment-options" disabled={submitting}>
            <legend className="form-title">
              <span className="step-num">3</span> Payment method
            </legend>
            {PAYMENT_METHODS.map((method) => (
              <label className="payment-option" key={method.value}>
                <input
                  type="radio"
                  name="payment"
                  value={method.value}
                  checked={values.payment === method.value}
                  onChange={() => update("payment", method.value)}
                />
                <span className="payment-tile">
                  <Icon name={method.icon} /> {method.value}
                </span>
              </label>
            ))}
          </fieldset>

          <div>
            <div role="alert">{refusal && <p className="order-refusal">{refusal}</p>}</div>
            <button
              type="submit"
              className={"btn btn-primary btn-full btn-large place-order" + (submitting ? " is-loading" : "")}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <span className="spinner" aria-hidden="true" /> Placing demo order&hellip;
                </>
              ) : (
                <>
                  Place demo order <span className="place-order-total">{formatPrice(totals.total)}</span>
                </>
              )}
            </button>
          </div>
        </form>

        <aside className="order-summary" aria-labelledby="summaryTitle">
          <div className="summary-head">
            <h2 className="form-title" id="summaryTitle">
              Order summary
            </h2>
            <button
              type="button"
              className="summary-toggle"
              aria-expanded={summaryOpen}
              aria-controls="summaryBody"
              onClick={() => setSummaryOpen((open) => !open)}
            >
              <span>
                <span className="summary-toggle-verb">{summaryOpen ? "Hide" : "Show"} </span>
                {totals.itemCount} {totals.itemCount === 1 ? "item" : "items"}
              </span>
              <span className="summary-toggle-total">{formatPrice(totals.total)}</span>
              <Icon name="chevron" />
            </button>
          </div>
          <div className={"summary-body" + (summaryOpen ? " is-open" : "")} id="summaryBody">
            <ul className="summary-list">
              {lines.map((line) => (
                <li className="summary-item" key={line.key}>
                  <div className={"summary-thumb" + (line.product.imageFit === "cover" ? " is-cover" : "")} style={{ "--room": line.room }}>
                    <ProductImage src={line.image} alt="" />
                    <span className="summary-qty" aria-hidden="true">
                      {line.quantity}
                    </span>
                  </div>
                  <span className="summary-name">
                    {fullName(line.product)}
                    {describeChoice(line) && <span className="summary-unit">{describeChoice(line)}</span>}
                    {/* the badge on the drawing shows the quantity, so it is only spoken here */}
                    <span className="visually-hidden">, quantity {line.quantity}</span>
                    <span className="summary-unit">{formatPrice(line.unitPrice)} each</span>
                  </span>
                  <span className="price">{formatPrice(line.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <ShipProgress totals={totals} />
            <PromoCode promo={promo} onApply={setPromo} onRemove={() => setPromo(null)} disabled={submitting} />
            <CartTotals totals={totals} />
            <Link to="/cart" className="btn-link btn-link-muted summary-edit">
              Edit bag
            </Link>
            <ul className="summary-notes">
              <li>
                <Icon name="return" /> Returns within 14 days
              </li>
              <li>
                <Icon name="shield" /> Warranty as offered by each brand
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}

export default function CheckoutPage() {
  usePageTitle(ROUTE_META.checkout.title, ROUTE_META.checkout.description);

  return (
    <section className="section section-alt checkout-section page-section" aria-labelledby="checkoutTitle">
      <div className="container">
        <header className="section-header section-header-split">
          <h1 className="section-title" id="checkoutTitle">
            Almost yours.
          </h1>
          <p className="demo-banner" role="note">
            <strong>This checkout is a demo.</strong> No card or bank details are asked for, no payment is taken,{" "}
            {hasServer()
              ? "and the shop only receives what you order, never your name, email or address. Orders without an account are deleted after " +
                GUEST_ORDER_DAYS +
                " days."
              : "and the order is only saved in this browser."}
          </p>
        </header>
        <CatalogGate skeletons={2}>
          <CheckoutContent />
        </CatalogGate>
      </div>
    </section>
  );
}
