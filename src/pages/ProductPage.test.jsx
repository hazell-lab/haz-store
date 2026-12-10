import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { STORAGE_KEYS } from "../config.js";
import { renderApp } from "../test/renderApp.jsx";

describe("product page", () => {
  it("shows real product data, adds the chosen quantity and saves it as recently viewed", async () => {
    const { user } = renderApp("/product/1");
    expect(await screen.findByRole("heading", { level: 1, name: "Nova Wireless Headphones" })).toBeInTheDocument();
    expect(screen.getByText("You save RM49.80")).toBeInTheDocument();
    expect(screen.getByText("15 in stock", { selector: ".stock-text" })).toBeInTheDocument();
    // audio has only three products, so the row is filled with featured picks and says so
    expect(screen.getByRole("heading", { name: "You might also like" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "The long test" })).toBeInTheDocument();
    expect(screen.getByText(/sample rating/)).toBeInTheDocument();
    // the title is set in an effect after the page renders, so wait for it on a busy machine
    await waitFor(() => expect(document.title).toBe("Nova Wireless Headphones | Haz Store"));
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute("content", expect.stringMatching(/over-ear headphones/i));
    expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute("href", "https://hazell-lab.github.io/haz-store/product/1");
    const jsonLd = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent);
    expect(jsonLd).toMatchObject({
      "@type": "Product",
      name: "Nova Wireless Headphones",
      offers: { price: "199.20", priceCurrency: "MYR" },
    });

    await user.click(screen.getByRole("button", { name: "Increase quantity" }));
    await user.click(screen.getByRole("button", { name: "Increase quantity" }));
    expect(screen.getByTestId("qty-value")).toHaveTextContent("3");
    await user.click(screen.getByRole("button", { name: /add to bag rm597\.60/i }));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEYS.cart))).toEqual([{ id: 1, quantity: 3 }]);
    expect(screen.getByText("3 already in your bag")).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEYS.recent))).toEqual([1]);
  });

  it("tells the long test as a spread: the verdict, the close-up, what to check and three stages", async () => {
    renderApp("/product/1");
    const test = within(await screen.findByRole("region", { name: "The long test" }));
    expect(test.getByRole("blockquote")).toHaveTextContent("Quiet, light and easy to forget you are wearing.");
    expect(test.getByText(/^Close-up of the ear cup/)).toBeInTheDocument();
    const checks = test.getByRole("heading", { name: "Worth checking" }).nextElementSibling;
    expect(
      within(checks)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Noise cancelling switch", "Closed-back ear cups"]);
    expect(test.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual([
      "Worth checking",
      "First week",
      "First month",
      "Long term",
    ]);
  });

  it("offers each view of the drawing by name, including a second angle", async () => {
    renderApp("/product/4");
    const views = within(await screen.findByRole("group", { name: "Choose a view" }));
    expect(views.getAllByRole("button").map((button) => button.getAttribute("aria-label"))).toEqual([
      "Full view",
      "Close-up: Close-up of the hinge and keyboard deck",
      "Closed: The laptop closed, seen from above and to the side",
    ]);
  });

  it("lists the product's specifications", async () => {
    renderApp("/product/13");
    const specs = within(await screen.findByRole("region", { name: "Specifications" }));
    expect(specs.getByText("Battery life").nextElementSibling).toHaveTextContent("Up to 12 months, 1 × AA");
    expect(specs.getAllByRole("term")).toHaveLength(5);
  });

  it("compares the product with the others in its category, row by shared specification", async () => {
    renderApp("/product/4");
    const table = within(await screen.findByRole("table"));
    expect(table.getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual([
      expect.stringContaining("Aero Slim Laptop 14"),
      expect.stringContaining("Aero Book 15 Creator"),
      expect.stringContaining("Nova Go Laptop 13"),
    ]);
    // graphics is only listed for one laptop, so it is not a row; battery life is shared by two
    expect(table.queryByRole("rowheader", { name: "Graphics" })).not.toBeInTheDocument();
    expect(table.getByRole("rowheader", { name: "Battery life" })).toBeInTheDocument();
    expect(table.getByText("This product")).toBeInTheDocument();
    expect(table.getByRole("link", { name: "Nova Go Laptop 13" })).toHaveAttribute("href", "/product/6");
  });

  it("caps the quantity at what is left in stock", async () => {
    // product 5 has 4 in stock, 3 are already in the bag
    window.localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify([{ id: 5, quantity: 3 }]));
    renderApp("/product/5");
    await screen.findByRole("heading", { level: 1 });
    expect(screen.getByRole("button", { name: "Increase quantity" })).toBeDisabled();
  });

  it("disables buying for sold out products", async () => {
    // product 6 is sold out
    renderApp("/product/6");
    expect(await screen.findByText("Out of stock", { selector: ".stock-text" })).toBeInTheDocument();
    screen.getAllByRole("button", { name: "Out of stock" }).forEach((button) => expect(button).toBeDisabled());
    expect(screen.queryByRole("button", { name: "Increase quantity" })).not.toBeInTheDocument();
  });

  it("shows a not found message for unknown products", async () => {
    renderApp("/product/999");
    expect(await screen.findByRole("heading", { level: 1, name: "Product not found." })).toBeInTheDocument();
  });

  it("orders recently viewed newest first without duplicates", async () => {
    window.localStorage.setItem(STORAGE_KEYS.recent, JSON.stringify([3, 1, 2]));
    renderApp("/product/2");
    await screen.findByRole("heading", { level: 1 });
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEYS.recent))).toEqual([2, 3, 1]);
  });
});
