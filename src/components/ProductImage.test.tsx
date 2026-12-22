import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { ProductImage } from "./ProductImage.tsx";

it("falls back to the full photo, then to the placeholder", () => {
  render(<ProductImage src="/assets/products/a.webp" alt="A" sizes="100px" />);
  const image = screen.getByAltText("A");
  expect(image).toHaveAttribute("srcset", expect.stringContaining("a-320.webp 320w"));
  expect(image).toHaveAttribute("sizes", "100px");

  fireEvent.error(image);
  expect(image).not.toHaveAttribute("srcset");
  expect(image).toHaveAttribute("src", "/assets/products/a.webp");

  fireEvent.error(image);
  expect(image).toHaveAttribute("src", expect.stringMatching(/^data:image/));
});
