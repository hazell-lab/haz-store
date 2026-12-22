import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { STORAGE_KEYS } from "../config.ts";
import { renderApp } from "../test/renderApp.tsx";

const savedCart = () => JSON.parse(window.localStorage.getItem(STORAGE_KEYS.cart)!);

describe("product page", () => {
  it("shows real product data, adds the chosen quantity and saves it as recently viewed", async () => {
    const { user } = renderApp("/product/3");
    expect(await screen.findByRole("heading", { level: 1, name: "WH-1000XM6" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sony" })).toHaveAttribute("href", "/shop?brand=Sony");
    expect(screen.getByText("In stock", { selector: ".stock-text" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Sony Store Malaysia/ })).toHaveAttribute("target", "_blank");
    expect(screen.getByText(/checked 11 December 2026/)).toBeInTheDocument();
    expect(screen.queryByText(/rating|review/i)).not.toBeInTheDocument();
    // the title is set in an effect after the page renders, so wait for it on a busy machine
    await waitFor(() => expect(document.title).toBe("Sony WH-1000XM6 | Haz Store"));
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute("content", expect.stringMatching(/noise cancelling/i));
    expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute("href", "https://hazell-lab.github.io/haz-store/product/3");
    const jsonLd = JSON.parse(document.querySelector('script[type="application/ld+json"]')!.textContent);
    expect(jsonLd).toMatchObject({
      "@type": "Product",
      name: "Sony WH-1000XM6",
      brand: { name: "Sony" },
      offers: { price: "2099.00", priceCurrency: "MYR" },
    });

    await user.click(screen.getByRole("button", { name: "Increase quantity" }));
    await user.click(screen.getByRole("button", { name: "Increase quantity" }));
    expect(screen.getByTestId("qty-value")).toHaveTextContent("3");
    await user.click(screen.getByRole("button", { name: /add to bag rm6,297\.00/i }));
    expect(savedCart()).toEqual([{ id: 3, colour: "Black", option: null, quantity: 3 }]);
    expect(screen.getByText("3 already in your bag")).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEYS.recent)!)).toEqual([3]);
  });

  it("changes the photo with the colour and the price with the configuration", async () => {
    const { user } = renderApp("/product/11?colour=Silver");
    await screen.findByRole("heading", { level: 1, name: "iPhone 18 Pro" });
    // the colour from the link is chosen
    expect(screen.getByRole("radio", { name: "Silver" })).toBeChecked();
    expect(screen.getByText("Zoom: iPhone 18 Pro in Silver, back and front")).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "Burgundy" }));
    expect(screen.getByText("Zoom: iPhone 18 Pro in Burgundy, back and front")).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent("/product/11?colour=Burgundy");

    await user.click(screen.getByRole("radio", { name: /1 TB/ }));
    expect(screen.getByText("RM8,499.00", { selector: ".pdp-price .price" })).toBeInTheDocument();
    expect(screen.getByText("Adds Burgundy, 1 TB")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /add to bag rm8,499\.00/i }));
    expect(savedCart()).toEqual([{ id: 11, colour: "Burgundy", option: "1 TB", quantity: 1 }]);
  });

  it("says plainly when a price is a demo price", async () => {
    renderApp("/product/17");
    await screen.findByRole("heading", { level: 1, name: "MX Master 4" });
    const note = document.querySelector(".price-source");
    expect(note).toHaveClass("is-demo");
    expect(note).toHaveTextContent("Demo price. Logitech Malaysia (opens in a new tab) lists no Malaysian price for this product");
  });

  it("offers each photo by name, including extra views", async () => {
    renderApp("/product/6");
    const views = within(await screen.findByRole("group", { name: "Choose a view" }));
    expect(views.getAllByRole("button").map((button) => button.getAttribute("aria-label"))).toEqual([
      "Black: JBL Charge 6 speaker in Black, seen from the front",
      "Side: JBL Charge 6 in Black, seen from the left at three quarters",
    ]);
    expect(screen.getByText("Photographs from JBL.")).toBeInTheDocument();
  });

  it("lists the highlights and the maker's specifications", async () => {
    renderApp("/product/18");
    const specs = within(await screen.findByRole("region", { name: "Specifications" }));
    expect(specs.getByText("Weight").nextElementSibling).toHaveTextContent("810 g");
    expect(specs.getAllByRole("term")).toHaveLength(7);
    expect(specs.getAllByRole("listitem")).toHaveLength(3);
  });

  it("compares the product with the others in its category, row by shared specification", async () => {
    renderApp("/product/7");
    const table = within(await screen.findByRole("table"));
    expect(table.getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual([
      expect.stringContaining("MacBook Air 13-inch (M5)"),
      expect.stringContaining("MacBook Pro 14-inch (M6)"),
      expect.stringContaining("ROG Zephyrus G16 (2026)"),
    ]);
    // only the two macs list a chip; display and weight are shared by all three
    expect(table.getByRole("rowheader", { name: "Chip" })).toBeInTheDocument();
    expect(table.queryByRole("rowheader", { name: "Processor" })).not.toBeInTheDocument();
    expect(table.getByRole("rowheader", { name: "Weight" })).toBeInTheDocument();
    expect(table.getByText("This product")).toBeInTheDocument();
    expect(table.getByRole("link", { name: /ROG Zephyrus G16/ })).toHaveAttribute("href", "/product/10");
  });

  it("caps the quantity at what is left in stock, over every colour", async () => {
    // the zephyrus has 4 in stock, 3 are already in the bag
    window.localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify([{ id: 10, quantity: 3 }]));
    renderApp("/product/10");
    await screen.findByRole("heading", { level: 1 });
    expect(screen.getByRole("button", { name: "Increase quantity" })).toBeDisabled();
  });

  it("disables buying for sold out products", async () => {
    renderApp("/product/5");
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
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEYS.recent)!)).toEqual([2, 3, 1]);
  });
});
