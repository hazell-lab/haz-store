import { DEMO_PROMO, ORDER_HISTORY_LIMIT } from "../config.ts";
import type { CartLine, CartTotals, Order, OrderItem } from "../types.ts";
import { fullName } from "./catalog.ts";

interface OrderDetails {
  number: string;
  date: Date;
  lines: CartLine[];
  totals: Pick<CartTotals, "subtotal" | "discount" | "shipping" | "total">;
  payment: string;
  promoCode?: string | null;
}

// a demo order as it is saved in this browser
// only what the history page needs: no name, email or address is kept
export function createOrderRecord({ number, date, lines, totals, payment, promoCode = null }: OrderDetails): Order {
  return {
    number,
    date: date.toISOString(),
    payment,
    promoCode,
    items: lines.map((line) => ({
      id: line.id,
      name: line.product.brand ? fullName(line.product) : line.product.name,
      colour: line.colour ?? null,
      option: line.option ?? null,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
    })),
    subtotal: totals.subtotal,
    discount: totals.discount || 0,
    shipping: totals.shipping,
    total: totals.total,
  };
}

function isValidItem(item: Partial<OrderItem> | null) {
  return (
    item !== null &&
    typeof item === "object" &&
    Number.isInteger(item.id) &&
    typeof item.name === "string" &&
    Number.isInteger(item.quantity) &&
    Number(item.quantity) > 0 &&
    Number.isFinite(item.unitPrice)
  );
}

function isValidOrder(order: Partial<Order> | null): order is Order {
  return (
    order !== null &&
    typeof order === "object" &&
    typeof order.number === "string" &&
    typeof order.payment === "string" &&
    !Number.isNaN(Date.parse(String(order.date))) &&
    Array.isArray(order.items) &&
    order.items.length > 0 &&
    order.items.every(isValidItem) &&
    (["subtotal", "discount", "shipping", "total"] as const).every((key) => Number.isFinite(order[key]))
  );
}

// keep only well formed orders, newest first, at most the limit
export function cleanOrders(saved: unknown): Order[] {
  if (!Array.isArray(saved)) {
    return [];
  }
  return saved
    .filter(isValidOrder)
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .slice(0, ORDER_HISTORY_LIMIT);
}

// add a new order to the front of the history
export function addOrder(history: Order[], order: Order) {
  return cleanOrders([order, ...history]);
}

// two lists as one, an order in both is shown once
export function mergeOrders(first: Order[], second: Order[]) {
  const known = new Set(first.map((order) => order.number));
  return [...first, ...second.filter((order) => !known.has(order.number))].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}

// check a promo code typed at checkout (case and spaces do not matter)
type PromoResult = { ok: true; code: string; percent: number } | { ok: false; message: string };

export function checkPromoCode(input: string): PromoResult {
  const code = input.trim().toUpperCase();
  if (code === "") {
    return { ok: false, message: "Enter a promo code" };
  }
  if (code !== DEMO_PROMO.code) {
    return { ok: false, message: "This code is not valid" };
  }
  return { ok: true, code, percent: DEMO_PROMO.percent };
}
