import { describe, expect, it } from "vitest";
import { formatPrice, pad } from "./format.js";
import { findOption, getSalePrice, getStockInfo, getUnitPrice, hasPriceRange } from "./pricing.js";

const base = { id: 1, name: "Test", brand: "Test", category: "Mice", price: 249, discount: 0, stock: 10, options: [] };
const phone = {
  ...base,
  price: 5499,
  options: [
    { label: "256 GB", price: 5499 },
    { label: "512 GB", price: 6499 },
  ],
};

describe("pricing", () => {
  it("uses the list price, and takes a discount off when there is one", () => {
    expect(getSalePrice(base)).toBe(249);
    expect(getSalePrice({ ...base, discount: 20 })).toBe(199.2);
  });

  it("prices each configuration on its own", () => {
    expect(getUnitPrice(phone)).toBe(5499);
    expect(getUnitPrice(phone, "512 GB")).toBe(6499);
    expect(getUnitPrice(phone, "8 TB")).toBe(5499);
    expect(findOption(phone, "512 GB")).toEqual({ label: "512 GB", price: 6499 });
  });

  it("says 'from' only when the configurations cost different amounts", () => {
    expect(hasPriceRange(phone)).toBe(true);
    expect(hasPriceRange(base)).toBe(false);
    expect(
      hasPriceRange({
        ...base,
        options: [
          { label: "A", price: 649 },
          { label: "B", price: 649 },
        ],
      }),
    ).toBe(false);
  });

  it("describes stock levels", () => {
    expect(getStockInfo({ ...base, stock: 0 })).toEqual({ text: "Out of stock", tone: "out" });
    expect(getStockInfo({ ...base, stock: 5 })).toEqual({ text: "Only 5 left", tone: "low" });
    expect(getStockInfo({ ...base, stock: 6 })).toEqual({ text: "In stock", tone: "ok" });
  });
});

describe("format", () => {
  it("formats ringgit with two decimals and separators", () => {
    expect(formatPrice(16234.2)).toBe("RM16,234.20");
    expect(formatPrice(0)).toBe("RM0.00");
  });

  it("pads numbers to two digits", () => {
    expect(pad(3)).toBe("03");
    expect(pad(12)).toBe("12");
  });
});
