import { PAYMENT_METHODS } from "../src/config.ts";
import type { CartItem, Order, OrderItem, OrderRequest, Product } from "../src/types.ts";
import { cleanChoice, getCartLines, getCartTotals, lineKey } from "../src/utils/cart.ts";
import { getProductById } from "../src/utils/catalog.ts";
import { checkPromoCode, createOrderRecord } from "../src/utils/orders.ts";
import { createOrderNumber } from "../src/utils/validation.ts";

const MAX_LINES = 50;
const ACCOUNT_ORDERS = 50;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const MALAYSIA_OFFSET = 8 * 60 * 60 * 1000;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

// one bag line, or null when it is not exactly something the shop sells
function readItem(value: unknown, products: Product[]): CartItem | null {
  if (!isRecord(value) || !Number.isInteger(value.id) || !Number.isInteger(value.quantity) || Number(value.quantity) < 1) {
    return null;
  }
  const product = getProductById(products, Number(value.id));
  if (!product) {
    return null;
  }
  const choice = cleanChoice(product, value);
  return value.colour === choice.colour && value.option === choice.option
    ? { id: product.id, ...choice, quantity: Number(value.quantity) }
    : null;
}

// nothing from the browser is trusted: a request is taken as a whole or not at all
export function readOrderRequest(value: unknown, products: Product[]): OrderRequest | null {
  if (!isRecord(value) || !Array.isArray(value.items) || value.items.length < 1 || value.items.length > MAX_LINES) {
    return null;
  }
  const items = value.items.map((item) => readItem(item, products)).filter((item) => item !== null);
  const { requestId, payment, promoCode, total } = value;
  const valid =
    items.length === value.items.length &&
    new Set(items.map(lineKey)).size === items.length &&
    typeof requestId === "string" &&
    UUID.test(requestId) &&
    typeof payment === "string" &&
    PAYMENT_METHODS.some((method) => method.value === payment) &&
    (promoCode === null || (typeof promoCode === "string" && checkPromoCode(promoCode).ok)) &&
    typeof total === "number";
  return valid ? { requestId, payment, promoCode, total, items } : null;
}

// the order with the server's own prices
export function priceOrder(request: OrderRequest, products: Product[], now: Date): Order {
  const lines = getCartLines(request.items, products);
  const promo = request.promoCode === null ? null : checkPromoCode(request.promoCode);
  return createOrderRecord({
    // workers run on utc, the date in the number is the malaysian one
    number: createOrderNumber({ now: new Date(now.getTime() + MALAYSIA_OFFSET) }),
    date: now,
    lines,
    totals: getCartTotals(lines, promo?.ok ? promo.percent : 0),
    payment: request.payment,
    promoCode: promo?.ok ? promo.code : null,
  });
}

const cents = (ringgit: number) => Math.round(ringgit * 100);

// the order and its stock in one transaction. it throws, and changes nothing, when anything is sold out
export async function saveOrder(db: D1Database, order: Order, requestId: string, products: Product[], userId: string | null) {
  const wanted = new Map<number, number>();
  order.items.forEach((item) => wanted.set(item.id, (wanted.get(item.id) ?? 0) + item.quantity));

  await db.batch([
    ...[...wanted].flatMap(([id, quantity]) => [
      db
        .prepare("INSERT INTO stock (product_id, quantity) VALUES (?, ?) ON CONFLICT DO NOTHING")
        .bind(id, getProductById(products, id)?.stock ?? 0),
      db.prepare("UPDATE stock SET quantity = quantity - ? WHERE product_id = ?").bind(quantity, id),
    ]),
    db
      .prepare(
        "INSERT INTO orders (number, request_id, created_at, payment, promo_code, subtotal, discount, shipping, total, user_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      )
      .bind(
        order.number,
        requestId,
        order.date,
        order.payment,
        order.promoCode,
        cents(order.subtotal),
        cents(order.discount),
        cents(order.shipping),
        cents(order.total),
        userId,
      ),
    ...order.items.map((item, position) =>
      db
        .prepare(
          "INSERT INTO order_items (order_number, position, product_id, name, colour, option, quantity, unit_price) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        )
        .bind(order.number, position, item.id, item.name, item.colour, item.option, item.quantity, cents(item.unitPrice)),
    ),
  ]);
}

interface OrderRow {
  user_id: string | null;
  number: string;
  created_at: string;
  payment: string;
  promo_code: string | null;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
}

type ItemRow = OrderItem & { orderNumber: string };

const ITEMS =
  "SELECT order_number AS orderNumber, product_id AS id, name, colour, option, quantity, unit_price AS unitPrice FROM order_items";

function toOrder(row: OrderRow, items: ItemRow[]): Order {
  return {
    number: row.number,
    date: row.created_at,
    payment: row.payment,
    promoCode: row.promo_code,
    items: items
      .filter((item) => item.orderNumber === row.number)
      .map(({ id, name, colour, option, quantity, unitPrice }) => ({ id, name, colour, option, quantity, unitPrice: unitPrice / 100 })),
    subtotal: row.subtotal / 100,
    discount: row.discount / 100,
    shipping: row.shipping / 100,
    total: row.total / 100,
  };
}

// an order this browser has already placed, for example when the first answer got lost.
// a customer who signed in since then gets it in their account, unless it already has an owner
export async function findOrder(db: D1Database, requestId: string, userId: string | null): Promise<Order | null> {
  const row = await db.prepare("SELECT * FROM orders WHERE request_id = ?").bind(requestId).first<OrderRow>();
  if (!row) {
    return null;
  }
  if (userId !== null && row.user_id === null) {
    await db.prepare("UPDATE orders SET user_id = ? WHERE number = ? AND user_id IS NULL").bind(userId, row.number).run();
  }
  const { results } = await db
    .prepare(ITEMS + " WHERE order_number = ? ORDER BY position")
    .bind(row.number)
    .all<ItemRow>();
  return toOrder(row, results);
}

// the newest orders of an account
export async function listOrders(db: D1Database, userId: string): Promise<Order[]> {
  const newest = "FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT " + ACCOUNT_ORDERS;
  const [orders, items] = await db.batch([
    db.prepare("SELECT * " + newest).bind(userId),
    db.prepare(ITEMS + " WHERE order_number IN (SELECT number " + newest + ") ORDER BY position").bind(userId),
  ]);
  return (orders.results as unknown as OrderRow[]).map((row) => toOrder(row, items.results as unknown as ItemRow[]));
}

export async function getStock(db: D1Database, products: Product[]): Promise<Record<number, number>> {
  const { results } = await db.prepare("SELECT product_id AS id, quantity FROM stock").all<{ id: number; quantity: number }>();
  const left = new Map(results.map((row) => [row.id, row.quantity]));
  return Object.fromEntries(products.map((product) => [product.id, left.get(product.id) ?? product.stock]));
}
