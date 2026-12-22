import { expect, it } from "vitest";
import { fromBase64Url, toBase64Url } from "./base64url.ts";

it("writes and reads any bytes without characters that need escaping", () => {
  const bytes = Uint8Array.from({ length: 256 }, (_, index) => 255 - index);
  const text = toBase64Url(bytes);
  expect(text).toMatch(/^[\w-]+$/);
  expect(fromBase64Url(text)).toEqual(bytes);
  expect(() => fromBase64Url("%%")).toThrow();
});
