import { describe, expect, it } from "vitest";
import { catalog } from "../test/renderApp.tsx";
import {
  addManyToCart,
  addToCart,
  cleanCart,
  cleanChoice,
  cleanIdList,
  describeChoice,
  getCartLines,
  getCartTotals,
  lineKey,
  pushRecent,
  quantityOf,
  removeFromCart,
  setCartQuantity,
  toggleId,
} from "./cart.ts";

const { products } = catalog;
const byId = (id: number) => products.find((p) => p.id === id)!;
const keys = byId(18); // MX Keys S, RM499, 17 in stock, Graphite or Pale Grey
const zephyrus = byId(10); // RM16,999, 4 in stock
const iphone = byId(11); // four colours, 256 GB to 2 TB
const soldOut = products.find((p) => p.stock === 0)!;

describe("choices", () => {
  it("fills in the first colour and configuration, and drops unknown ones", () => {
    expect(cleanChoice(iphone)).toEqual({ colour: "Black", option: "256 GB" });
    expect(cleanChoice(iphone, { colour: "Glacier", option: "1 TB" })).toEqual({ colour: "Glacier", option: "1 TB" });
    expect(cleanChoice(iphone, { colour: "Gold", option: "64 GB" })).toEqual({ colour: "Black", option: "256 GB" });
    expect(cleanChoice(keys)).toEqual({ colour: "Graphite", option: null });
  });

  it("describes a line by what was chosen", () => {
    expect(describeChoice({ colour: "Glacier", option: "512 GB" })).toBe("Glacier, 512 GB");
    expect(describeChoice({ colour: "Graphite", option: null })).toBe("Graphite");
  });
});

describe("cart operations", () => {
  it("adds a new product and increases an existing line", () => {
    let result = addToCart([], keys, 2);
    expect(result).toMatchObject({ ok: true, cart: [{ id: 18, colour: "Graphite", option: null, quantity: 2 }] });
    result = addToCart(result.cart, keys, 1);
    expect(result.cart).toEqual([{ id: 18, colour: "Graphite", option: null, quantity: 3 }]);
  });

  it("keeps each colour and configuration on its own line", () => {
    let cart = addToCart([], iphone, 1, { colour: "Silver", option: "512 GB" }).cart;
    cart = addToCart(cart, iphone, 1, { colour: "Burgundy", option: "512 GB" }).cart;
    cart = addToCart(cart, iphone, 2, { colour: "Silver", option: "512 GB" }).cart;
    expect(cart).toEqual([
      { id: 11, colour: "Silver", option: "512 GB", quantity: 3 },
      { id: 11, colour: "Burgundy", option: "512 GB", quantity: 1 },
    ]);
    expect(quantityOf(cart, 11)).toBe(4);
  });

  it("never goes over the stock, counted over every line of the product", () => {
    const cart = addToCart([], zephyrus, 4).cart;
    const result = addToCart(cart, zephyrus, 1);
    expect(result).toMatchObject({ ok: false, reason: "stock-limit" });
    expect(result.cart).toBe(cart);
  });

  it("refuses sold out products", () => {
    expect(addToCart([], soldOut, 1)).toMatchObject({ ok: false, reason: "out-of-stock" });
  });

  it("sets quantities by line, removing the line below one", () => {
    const cart = [{ id: 18, colour: "Graphite", option: null, quantity: 2 }];
    const key = lineKey(cart[0]);
    expect(setCartQuantity(cart, keys, key, 5).cart).toEqual([{ id: 18, colour: "Graphite", option: null, quantity: 5 }]);
    expect(setCartQuantity(cart, keys, key, 0)).toMatchObject({ ok: true, removed: true, cart: [] });
    expect(setCartQuantity(cart, keys, key, 99)).toMatchObject({ ok: false, reason: "stock-limit" });
    expect(setCartQuantity(cart, keys, "18|Pale Grey|", 1)).toMatchObject({ ok: false, reason: "missing" });
    expect(removeFromCart(cart, key)).toEqual([]);
  });

  it("adds several products, cutting each to what is left in stock", () => {
    const start = addToCart([], zephyrus, 3).cart;
    const result = addManyToCart(start, products, [
      { id: 10, quantity: 2 },
      { id: soldOut.id },
      { id: 17, quantity: 1, colour: "Pale Grey" },
    ]);
    expect(result.added).toEqual([
      { id: 10, quantity: 1 },
      { id: 17, quantity: 1 },
    ]);
    expect(result.skipped).toEqual([soldOut.id]);
    expect(result.cart.find((line) => line.id === 17)?.colour).toBe("Pale Grey");
  });

  it("cleans saved carts, including ones saved before colours existed", () => {
    const saved = [
      { id: 18, quantity: 2 },
      { id: 18, colour: "Graphite", quantity: 5 },
      { id: 10, quantity: 50 },
      { id: 11, colour: "Gold", option: "512 GB", quantity: 1 },
      { id: 999, quantity: 1 },
      { id: soldOut.id, quantity: 1 },
      { id: 2, quantity: -3 },
      null,
      "junk",
    ];
    expect(cleanCart(saved, products)).toEqual([
      { id: 18, colour: "Graphite", option: null, quantity: 7 },
      { id: 10, colour: "Eclipse Grey", option: "Starting configuration", quantity: 4 },
      { id: 11, colour: "Black", option: "512 GB", quantity: 1 },
    ]);
    expect(cleanCart("not a list", products)).toEqual([]);
    expect(cleanIdList([3, 3, 999, 4], products)).toEqual([3, 4]);
  });
});

describe("cart totals", () => {
  it("prices each line by its configuration and shows the chosen colour's photo", () => {
    const [line] = getCartLines([{ id: 11, colour: "Glacier", option: "1 TB", quantity: 2 }], products);
    expect(line).toMatchObject({ unitPrice: 8499, lineTotal: 16998, key: "11|Glacier|1 TB", maxQuantity: 20 });
    expect(line.image).toContain("iphone-18-pro-glacier");
  });

  it("charges shipping under RM1,000", () => {
    const totals = getCartTotals(getCartLines([{ id: 18, colour: "Graphite", option: null, quantity: 1 }], products));
    expect(totals).toMatchObject({ subtotal: 499, shipping: 15, total: 514, itemCount: 1, isFreeShipping: false });
    expect(totals.remainingForFree).toBe(501);
  });

  it("gives free shipping from RM1,000", () => {
    const totals = getCartTotals(
      getCartLines(
        [
          { id: 18, colour: "Graphite", option: null, quantity: 2 },
          { id: 17, colour: "Graphite", option: null, quantity: 1 },
        ],
        products,
      ),
    );
    expect(totals).toMatchObject({ subtotal: 1547, shipping: 0, total: 1547, isFreeShipping: true, progress: 1 });
  });

  it("takes a discount off before shipping is worked out", () => {
    const totals = getCartTotals(
      getCartLines(
        [
          { id: 18, colour: "Graphite", option: null, quantity: 2 },
          { id: 17, colour: "Graphite", option: null, quantity: 1 },
        ],
        products,
      ),
      10,
    );
    expect(totals).toMatchObject({ discount: 154.7, shipping: 0, total: 1392.3 });
    const below = getCartTotals(getCartLines([{ id: 18, colour: "Graphite", option: null, quantity: 2 }], products), 10);
    expect(below).toMatchObject({ subtotal: 998, discount: 99.8, shipping: 15, total: 913.2 });
  });

  it("is zero for an empty cart", () => {
    expect(getCartTotals([])).toMatchObject({ subtotal: 0, shipping: 0, total: 0, itemCount: 0, isFreeShipping: false });
  });
});

describe("id lists", () => {
  it("keeps recently viewed newest first, without duplicates, capped", () => {
    let list: number[] = [];
    [1, 2, 3, 2, 4, 5, 6, 7].forEach((id) => {
      list = pushRecent(list, id, 6);
    });
    expect(list).toEqual([7, 6, 5, 4, 2, 3]);
  });

  it("toggles wishlist ids", () => {
    expect(toggleId([1, 2], 3)).toEqual([1, 2, 3]);
    expect(toggleId([1, 2], 1)).toEqual([2]);
  });
});
