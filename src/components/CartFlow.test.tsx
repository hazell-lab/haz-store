import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { STORAGE_KEYS } from "../config.ts";
import { renderApp } from "../test/renderApp.tsx";

const savedCart = () => JSON.parse(window.localStorage.getItem(STORAGE_KEYS.cart)!);

describe("bag", () => {
  it("adds from a product card, updates the header count and saves to storage", async () => {
    const { user } = renderApp("/shop");
    await user.click(await screen.findByRole("button", { name: "Add WH-1000XM6 to your bag" }));
    expect(screen.getByTestId("bag-count")).toHaveTextContent("1");
    expect(savedCart()).toEqual([{ id: 3, colour: "Black", option: null, quantity: 1 }]);
    expect(screen.getByText("Sony WH-1000XM6 added to your bag")).toBeInTheDocument();
  });

  it("adds the colour picked on the card", async () => {
    const { user } = renderApp("/shop");
    const card = (await screen.findByRole("heading", { name: "AirPods Max 2" })).closest("article")!;
    await user.click(within(card).getByRole("button", { name: "Orange" }));
    expect(within(card).getByRole("button", { name: "Orange" })).toHaveAttribute("aria-pressed", "true");
    expect(within(card).getByRole("link", { name: "AirPods Max 2" })).toHaveAttribute("href", "/product/2?colour=Orange");
    await user.click(within(card).getByRole("button", { name: "Add AirPods Max 2 to your bag" }));
    expect(savedCart()).toEqual([{ id: 2, colour: "Orange", option: null, quantity: 1 }]);
  });

  it("opens the drawer and keeps totals right while quantities change", async () => {
    window.localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify([{ id: 17, colour: "Pale Grey", quantity: 1 }]));
    const { user } = renderApp("/");
    await user.click(screen.getByRole("button", { name: /^bag, \d+ items?$/i }));
    const drawer = screen.getByRole("dialog", { name: /your bag/i });
    expect(within(drawer).getByText("Pale Grey")).toBeInTheDocument();
    expect(within(drawer).getByTestId("shipping")).toHaveTextContent("RM15.00");
    expect(within(drawer).getByTestId("total")).toHaveTextContent("RM564.00");

    await user.click(within(drawer).getByRole("button", { name: "Increase quantity of MX Master 4, Pale Grey" }));
    expect(within(drawer).getByTestId("shipping")).toHaveTextContent("Free");
    expect(within(drawer).getByTestId("total")).toHaveTextContent("RM1,098.00");
    expect(savedCart()).toEqual([{ id: 17, colour: "Pale Grey", option: null, quantity: 2 }]);

    await user.keyboard("{Escape}");
    expect(drawer).not.toHaveClass("open");
  });

  it("stops at the stock limit and removes at zero", async () => {
    // the iPhone has 20 in stock, shared by every colour and storage size
    window.localStorage.setItem(
      STORAGE_KEYS.cart,
      JSON.stringify([
        { id: 11, colour: "Silver", option: "256 GB", quantity: 15 },
        { id: 11, colour: "Burgundy", option: "1 TB", quantity: 5 },
        { id: 1, quantity: 1 },
      ]),
    );
    const { user } = renderApp("/cart");
    const increase = await screen.findByRole("button", { name: "Increase quantity of iPhone 18 Pro, Silver, 256 GB" });
    expect(increase).toBeDisabled();
    expect(screen.getByRole("button", { name: "Increase quantity of iPhone 18 Pro, Burgundy, 1 TB" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Decrease quantity of AirPods Pro 3, White" }));
    expect(screen.queryByRole("link", { name: "AirPods Pro 3" })).not.toBeInTheDocument();
    expect(savedCart()).toHaveLength(2);
  });

  it("drops invalid saved items and shows the empty state when cleared", async () => {
    window.localStorage.setItem(
      STORAGE_KEYS.cart,
      JSON.stringify([
        { id: 999, quantity: 1 },
        { id: 13, quantity: 100 },
      ]),
    );
    const { user } = renderApp("/cart");
    await screen.findByRole("heading", { level: 1, name: /your bag/i });
    // unknown id removed, quantity capped at the 8 in stock, default colour and storage filled in
    expect(savedCart()).toEqual([{ id: 13, colour: "Starlit Green", option: "16 GB, 512 GB", quantity: 8 }]);
    await user.click(screen.getByRole("button", { name: "Clear bag" }));
    expect(within(screen.getByRole("main")).getByText("Your bag is empty.")).toBeInTheDocument();
    expect(savedCart()).toEqual([]);
  });
});

describe("empty bag", () => {
  it("suggests the editor's picks instead of a dead end", async () => {
    renderApp("/cart");
    expect(await screen.findByRole("heading", { name: "Your bag is empty." })).toBeInTheDocument();
    const suggestions = within(screen.getByRole("region", { name: "Worth starting with" }));
    expect(suggestions.getAllByRole("article")).toHaveLength(4);
  });
});

describe("wishlist", () => {
  it("toggles from a card, shows the count and lists the product on the wishlist page", async () => {
    const { user } = renderApp("/shop");
    const heart = await screen.findByRole("button", { name: "Add AirPods Pro 3 to wishlist" });
    await user.click(heart);
    expect(heart).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("link", { name: "Wishlist, 1 item" })).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEYS.wishlist)!)).toEqual([1]);

    await user.click(screen.getByRole("link", { name: "Wishlist, 1 item" }));
    expect(await screen.findByRole("heading", { level: 1, name: /wishlist/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove AirPods Pro 3 from wishlist" }));
    expect(screen.getByText("Nothing saved yet.")).toBeInTheDocument();
  });
});

describe("undo in the bag", () => {
  it("puts a cleared bag back with undo, and toasts can be dismissed", async () => {
    window.localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify([{ id: 3, colour: "Black", option: null, quantity: 2 }]));
    const { user } = renderApp("/cart");
    await screen.findByRole("heading", { level: 1, name: /your bag/i });
    await user.click(screen.getByRole("button", { name: "Clear bag" }));
    expect(savedCart()).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(savedCart()).toEqual([{ id: 3, colour: "Black", option: null, quantity: 2 }]);

    await user.click(screen.getByRole("button", { name: /^remove .* from your bag$/i }));
    expect(screen.getByText(/removed from your bag/)).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Dismiss message" })[0]);
    expect(screen.queryByRole("button", { name: "Undo" })).not.toBeInTheDocument();
  });
});
