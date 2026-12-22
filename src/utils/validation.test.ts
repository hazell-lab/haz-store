import { describe, expect, it } from "vitest";
import { createOrderNumber, validateCheckout, validateField } from "./validation.ts";

const valid = {
  fullName: "Test Buyer",
  email: "test@example.com",
  phone: "012-345 6789",
  address: "1 Jalan Test",
  city: "Shah Alam",
  postcode: "40000",
  state: "Selangor",
};

describe("checkout validation", () => {
  it("accepts a complete form", () => {
    expect(validateCheckout(valid)).toEqual({});
  });

  it("reports every empty field", () => {
    expect(Object.keys(validateCheckout({}))).toEqual(["fullName", "email", "phone", "address", "city", "postcode", "state"]);
  });

  it("checks email format", () => {
    expect(validateField("email", "nope")).toMatch(/valid email/);
    expect(validateField("email", "a@b.co")).toBe("");
  });

  it("accepts malaysian phone formats", () => {
    ["0123456789", "012-345 6789", "+60123456789", "03-1234 5678"].forEach((phone) => {
      expect(validateField("phone", phone)).toBe("");
    });
    ["12345", "0012345678", "+1 555 1234"].forEach((phone) => {
      expect(validateField("phone", phone)).not.toBe("");
    });
  });

  it("needs a five digit postcode and a two letter name", () => {
    expect(validateField("postcode", "4000")).toMatch(/5 digits/);
    expect(validateField("postcode", "40000")).toBe("");
    expect(validateField("fullName", " A ")).toMatch(/full name/);
  });

  it("makes demo order numbers from the date and a readable random code", () => {
    const number = createOrderNumber({ now: new Date(2026, 11, 6, 9, 30) });
    expect(number).toMatch(/^HAZ-261206-[2-9A-HJKMNP-Z]{6}$/);
  });

  it("does not repeat order numbers placed in the same millisecond", () => {
    const now = new Date(2026, 11, 6, 9, 30);
    const numbers = new Set(Array.from({ length: 500 }, () => createOrderNumber({ now })));
    expect(numbers.size).toBe(500);
  });

  it("skips numbers that are already used", () => {
    const now = new Date(2026, 0, 2);
    // the first draw repeats a saved number, the next one is new
    const draws = [0, 0, 0, 0, 0, 0, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5];
    const random = () => draws.shift() ?? 0;
    expect(createOrderNumber({ now, existing: ["HAZ-260102-222222"], random })).toBe("HAZ-260102-HHHHHH");
  });
});
