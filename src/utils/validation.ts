// checkout form rules
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// malaysian numbers: 0123456789, 012-345 6789, +60123456789, 03-1234 5678
const PHONE_PATTERN = /^(\+?60|0)[1-9][0-9]{7,9}$/;
const POSTCODE_PATTERN = /^[0-9]{5}$/;

// in the order they appear in the form (the first error gets focus)
export const CHECKOUT_FIELDS = ["fullName", "email", "phone", "address", "city", "postcode", "state"] as const;

export type CheckoutField = (typeof CHECKOUT_FIELDS)[number];
export type CheckoutErrors = Partial<Record<CheckoutField, string>>;

const rules: Record<CheckoutField, (value: string) => string> = {
  fullName: (value) => (value.trim().length >= 2 ? "" : "Please enter your full name"),
  email: (value) => (EMAIL_PATTERN.test(value.trim()) ? "" : "Please enter a valid email address"),
  phone: (value) =>
    PHONE_PATTERN.test(value.trim().replace(/[\s-]/g, "")) ? "" : "Please enter a valid Malaysian phone number, e.g. 012-345 6789",
  address: (value) => (value.trim() !== "" ? "" : "Please enter your address"),
  city: (value) => (value.trim() !== "" ? "" : "Please enter your city"),
  postcode: (value) => (POSTCODE_PATTERN.test(value.trim()) ? "" : "Postcode must be 5 digits"),
  state: (value) => (value.trim() !== "" ? "" : "Please select your state"),
};

// error message for one field ("" when it is valid)
export function validateField(name: CheckoutField, value = "") {
  return rules[name](value);
}

// errors for the whole form, only fields with an error are included
export function validateCheckout(values: Partial<Record<CheckoutField, string>>) {
  const errors: CheckoutErrors = {};
  CHECKOUT_FIELDS.forEach((name) => {
    const message = validateField(name, values[name]);
    if (message) {
      errors[name] = message;
    }
  });
  return errors;
}

// letters and digits that are easy to read aloud (no 0/O, 1/I/L)
const ORDER_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const ORDER_CODE_LENGTH = 6;

// a random number from 0 up to (not including) 1, crypto when the browser has it
function randomFraction() {
  if (globalThis.crypto?.getRandomValues) {
    return globalThis.crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
  }
  return Math.random();
}

function randomCode(random: () => number) {
  let code = "";
  for (let i = 0; i < ORDER_CODE_LENGTH; i += 1) {
    code += ORDER_CODE_ALPHABET[Math.floor(random() * ORDER_CODE_ALPHABET.length)];
  }
  return code;
}

// demo order number: the order date plus a random code, e.g. HAZ-261206-K7M2QX
// numbers already in `existing` are never returned again
export function createOrderNumber({
  now = new Date(),
  existing = [],
  random = randomFraction,
}: { now?: Date; existing?: string[]; random?: () => number } = {}) {
  const date = [now.getFullYear() % 100, now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("");
  const taken = new Set(existing);
  let number: string;
  do {
    number = "HAZ-" + date + "-" + randomCode(random);
  } while (taken.has(number));
  return number;
}
