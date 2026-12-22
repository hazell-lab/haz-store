import { FREE_SHIPPING_LIMIT, SHIPPING_FEE } from "../config.ts";
import type { CartItem, CartLine, CartTotals, Choice, Product } from "../types.ts";
import { getProductById } from "./catalog.ts";
import { findOption, getUnitPrice } from "./pricing.ts";
import { DEFAULT_ROOM } from "./rooms.ts";

// what cart changes return: the new cart, or the old one with the reason nothing changed
type AddResult = { cart: CartItem[]; ok: true; key: string } | { cart: CartItem[]; ok: false; reason: "out-of-stock" | "stock-limit" };
type SetResult = { cart: CartItem[]; ok: true; removed?: boolean } | { cart: CartItem[]; ok: false; reason: "missing" | "stock-limit" };

// a product to add, with a default quantity and choice
export type CartRequest = Pick<CartItem, "id"> & Partial<CartItem>;

// only the parts of a product a choice depends on
type ChoiceProduct = { colours?: Pick<Product["colours"][number], "name">[]; options?: Product["options"] };

// money math in cents, so totals never show float noise
function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

// the colour and configuration picked when nothing else is said
export function defaultChoice(product: ChoiceProduct): Choice {
  return { colour: product.colours?.[0]?.name ?? null, option: product.options?.[0]?.label ?? null };
}

// a valid choice for this product: unknown values fall back to the default
export function cleanChoice(product: ChoiceProduct, choice: Partial<Choice> = {}): Choice {
  const fallback = defaultChoice(product);
  const colour = product.colours?.find((item) => item.name === choice.colour)?.name ?? fallback.colour;
  const option = findOption(product, choice.option)?.label ?? fallback.option;
  return { colour, option };
}

// one line per product, colour and configuration
export function lineKey(item: Pick<CartItem, "id"> & Partial<Choice>) {
  return [item.id, item.colour ?? "", item.option ?? ""].join("|");
}

// how many of a product the bag already holds, over all its colours and configurations
export function quantityOf(cart: CartItem[], id: number) {
  return cart.filter((item) => item.id === id).reduce((sum, item) => sum + item.quantity, 0);
}

// keep only valid cart items, merge duplicates, and never more than the stock
export function cleanCart(savedCart: unknown, products: Product[]): CartItem[] {
  if (!Array.isArray(savedCart)) {
    return [];
  }
  let cleaned: CartItem[] = [];
  savedCart.forEach((item: Partial<CartItem> | null) => {
    if (!item || typeof item !== "object") {
      return;
    }
    const product = getProductById(products, item.id);
    const quantity = Math.floor(Number(item.quantity));
    if (!product || product.stock === 0 || !(quantity > 0)) {
      return;
    }
    const entry = { id: product.id, ...cleanChoice(product, item), quantity };
    const room = product.stock - quantityOf(cleaned, product.id);
    if (room < 1) {
      return;
    }
    const existing = cleaned.find((line) => lineKey(line) === lineKey(entry));
    const amount = Math.min(quantity, room);
    cleaned = existing
      ? cleaned.map((line) => (line === existing ? { ...line, quantity: line.quantity + amount } : line))
      : [...cleaned, { ...entry, quantity: amount }];
  });
  return cleaned;
}

// keep only ids of products that exist, without duplicates
export function cleanIdList(savedIds: unknown, products: Product[]): number[] {
  if (!Array.isArray(savedIds)) {
    return [];
  }
  return savedIds.filter((id, index) => getProductById(products, id) !== undefined && savedIds.indexOf(id) === index);
}

// add to the cart, returns { cart, ok, reason, key }
export function addToCart(cart: CartItem[], product: Product | undefined, quantity = 1, choice: Partial<Choice> = {}): AddResult {
  if (!product || product.stock === 0) {
    return { cart, ok: false, reason: "out-of-stock" };
  }
  if (quantity < 1 || quantityOf(cart, product.id) + quantity > product.stock) {
    return { cart, ok: false, reason: "stock-limit" };
  }
  const entry = { id: product.id, ...cleanChoice(product, choice) };
  const key = lineKey(entry);
  const existing = cart.find((item) => lineKey(item) === key);
  const next = existing
    ? cart.map((item) => (item === existing ? { ...item, quantity: item.quantity + quantity } : item))
    : [...cart, { ...entry, quantity }];
  return { cart: next, ok: true, key };
}

// add several products at once (wishlist "move all", order "buy again")
// each quantity is cut down to what is left in stock
// returns { cart, added: [{ id, quantity }], skipped: [id] }
export function addManyToCart(cart: CartItem[], products: Product[], items: CartRequest[]) {
  let next = cart;
  const added: Pick<CartItem, "id" | "quantity">[] = [];
  const skipped: number[] = [];
  items.forEach(({ id, quantity = 1, colour, option }) => {
    const product = getProductById(products, id);
    const room = product ? product.stock - quantityOf(next, id) : 0;
    const amount = Math.min(quantity, room);
    if (amount < 1) {
      skipped.push(id);
      return;
    }
    next = addToCart(next, product, amount, { colour, option }).cart;
    added.push({ id, quantity: amount });
  });
  return { cart: next, added, skipped };
}

export function removeFromCart(cart: CartItem[], key: string) {
  return cart.filter((item) => lineKey(item) !== key);
}

// set a line's quantity directly (below 1 removes it), returns { cart, ok, reason, removed }
export function setCartQuantity(cart: CartItem[], product: Product | undefined, key: string, quantity: number): SetResult {
  const line = cart.find((item) => lineKey(item) === key);
  if (!product || !line) {
    return { cart, ok: false, reason: "missing" };
  }
  if (quantity < 1) {
    return { cart: removeFromCart(cart, key), ok: true, removed: true };
  }
  if (quantityOf(cart, product.id) - line.quantity + quantity > product.stock) {
    return { cart, ok: false, reason: "stock-limit" };
  }
  return { cart: cart.map((item) => (item === line ? { ...item, quantity } : item)), ok: true };
}

// cart items joined with their product data
export function getCartLines(cart: CartItem[], products: Product[]): CartLine[] {
  return cart
    .map((item) => {
      const product = getProductById(products, item.id);
      if (!product) {
        return null;
      }
      const colour = product.colours.find((entry) => entry.name === item.colour) ?? null;
      const unitPrice = getUnitPrice(product, item.option);
      // most a stepper can show for this line: the stock left after the other lines of the same product
      const maxQuantity = product.stock - quantityOf(cart, item.id) + item.quantity;
      return {
        ...item,
        key: lineKey(item),
        product,
        image: colour ? colour.image : product.image,
        imageAlt: colour ? colour.imageAlt : product.imageAlt,
        room: colour ? colour.room : DEFAULT_ROOM,
        unitPrice,
        maxQuantity,
        lineTotal: roundMoney(unitPrice * item.quantity),
      };
    })
    .filter((line) => line !== null);
}

// the chosen colour and configuration as one short line, e.g. "Black, 256 GB"
export function describeChoice(item: Partial<Choice>) {
  return [item.colour, item.option].filter(Boolean).join(", ");
}

// subtotal, discount, shipping and total
// free shipping from the limit, counted after the discount
export function getCartTotals(lines: Pick<CartLine, "lineTotal" | "quantity">[], discountPercent = 0): CartTotals {
  const subtotal = roundMoney(lines.reduce((sum, line) => sum + line.lineTotal, 0));
  const discount = roundMoney((subtotal * discountPercent) / 100);
  const afterDiscount = roundMoney(subtotal - discount);
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const shipping = lines.length > 0 && afterDiscount < FREE_SHIPPING_LIMIT ? SHIPPING_FEE : 0;
  return {
    subtotal,
    discount,
    shipping,
    total: roundMoney(afterDiscount + shipping),
    itemCount,
    isFreeShipping: lines.length > 0 && shipping === 0,
    remainingForFree: Math.max(0, roundMoney(FREE_SHIPPING_LIMIT - afterDiscount)),
    progress: Math.min(afterDiscount / FREE_SHIPPING_LIMIT, 1),
  };
}

// put a product first in the recently viewed list (no duplicates, capped)
export function pushRecent(list: number[], id: number, limit: number) {
  return [id, ...list.filter((itemId) => itemId !== id)].slice(0, limit);
}

// add or remove an id
export function toggleId(list: number[], id: number) {
  return list.includes(id) ? list.filter((itemId) => itemId !== id) : [...list, id];
}
