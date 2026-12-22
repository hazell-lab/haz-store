import { describe, expect, it } from "vitest";
import { catalog } from "../test/renderApp.tsx";
import type { Order } from "../types.ts";
import { getCartLines, getCartTotals } from "./cart.ts";
import { addOrder, checkPromoCode, cleanOrders, createOrderRecord, mergeOrders } from "./orders.ts";

const { products } = catalog;

function makeOrder(number: string, date: string, overrides = {}) {
  const lines = getCartLines([{ id: 11, colour: "Glacier", option: "512 GB", quantity: 2 }], products);
  return {
    ...createOrderRecord({ number, date: new Date(date), lines, totals: getCartTotals(lines), payment: "Cash on delivery" }),
    ...overrides,
  };
}

describe("promo discount", () => {
  it("can drop an order below free shipping", () => {
    // 2 x MX Keys S = RM998 pays shipping. 2 x MX Master 4 = RM1,098 ships free,
    // but 10% off brings it to RM988.20, under the limit, so shipping comes back
    const lines = getCartLines([{ id: 18, colour: null, option: null, quantity: 2 }], products);
    expect(getCartTotals(lines)).toMatchObject({ subtotal: 998, shipping: 15 });
    const edge = getCartLines([{ id: 17, colour: null, option: null, quantity: 2 }], products);
    expect(getCartTotals(edge)).toMatchObject({ subtotal: 1098, shipping: 0 });
    expect(getCartTotals(edge, 10)).toMatchObject({ discount: 109.8, shipping: 15, total: 1003.2 });
  });

  it("accepts only the demo code, ignoring case and spaces", () => {
    expect(checkPromoCode("  hazdemo10 ")).toEqual({ ok: true, code: "HAZDEMO10", percent: 10 });
    expect(checkPromoCode("FREE100")).toEqual({ ok: false, message: "This code is not valid" });
    expect(checkPromoCode("  ")).toEqual({ ok: false, message: "Enter a promo code" });
  });
});

describe("order history", () => {
  it("keeps only what the history needs, no personal details", () => {
    const order = makeOrder("HAZ-000001", "2026-11-20T10:00:00Z");
    expect(order).toEqual({
      number: "HAZ-000001",
      date: "2026-11-20T10:00:00.000Z",
      payment: "Cash on delivery",
      promoCode: null,
      items: [{ id: 11, name: "Apple iPhone 18 Pro", colour: "Glacier", option: "512 GB", quantity: 2, unitPrice: 6499 }],
      subtotal: 12998,
      discount: 0,
      shipping: 0,
      total: 12998,
    });
  });

  it("puts the newest order first and keeps at most ten", () => {
    let history: Order[] = [];
    for (let day = 1; day <= 12; day += 1) {
      history = addOrder(history, makeOrder("HAZ-" + day, "2026-11-" + String(day).padStart(2, "0") + "T10:00:00Z"));
    }
    expect(history).toHaveLength(10);
    expect(history[0].number).toBe("HAZ-12");
    expect(history[9].number).toBe("HAZ-3");
  });

  it("drops broken saved orders", () => {
    const good = makeOrder("HAZ-1", "2026-11-20T10:00:00Z");
    expect(cleanOrders("nope")).toEqual([]);
    expect(cleanOrders([good, null, { ...good, date: "not a date" }, { ...good, items: [] }, { ...good, total: "9" }])).toEqual([good]);
  });
});

it("shows the orders of an account and of this browser as one list, newest first", () => {
  const at = (number: string, date: string) => ({ number, date }) as Order;
  const account = [at("C", "2026-12-03"), at("A", "2026-12-01")];
  const browser = [at("B", "2026-12-02"), at("A", "2026-12-01")];
  expect(mergeOrders(account, browser).map((order) => order.number)).toEqual(["C", "B", "A"]);
});
