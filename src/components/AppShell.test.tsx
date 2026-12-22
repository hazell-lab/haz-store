import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import catalogJson from "../../public/data/products.json";
import type { CartItem } from "../types.ts";
import { renderApp } from "../test/renderApp.tsx";

const okResponse = () => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(catalogJson) });

describe("catalog loading", () => {
  it("shows a loading state, then the products", async () => {
    const fetcher = vi.fn(okResponse);
    renderApp("/shop", { fetcher });
    // the page chunk or the catalog shows a loading status first
    expect(screen.getAllByRole("status").some((node) => /loading/i.test(node.textContent))).toBe(true);
    expect(await screen.findByText("All 20 products")).toBeInTheDocument();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("shows an error with a retry that works", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce({ ok: false, status: 503 }).mockImplementation(okResponse);
    const { user } = renderApp("/shop", { fetcher });
    expect(await screen.findByRole("alert")).toHaveTextContent("Products could not be loaded.");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("All 20 products")).toBeInTheDocument();
  });
});

describe("header", () => {
  it("suggests products while typing and opens the shop on enter", async () => {
    const { user } = renderApp("/");
    await user.click(screen.getByRole("button", { name: "Search products" }));
    const input = screen.getByRole("combobox");
    expect(input).toHaveFocus();
    await user.type(input, "galaxy");
    expect(screen.getAllByRole("option").length).toBeGreaterThan(1);
    await user.keyboard("{Enter}");
    expect(screen.getByTestId("location")).toHaveTextContent("/shop?q=galaxy");
    expect(await screen.findByText(/products match/)).toBeInTheDocument();
  });

  it("opens a product from the suggestions with the keyboard", async () => {
    const { user } = renderApp("/");
    await user.click(screen.getByRole("button", { name: "Search products" }));
    await user.type(screen.getByRole("combobox"), "macbook air");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(await screen.findByRole("heading", { level: 1, name: "MacBook Air 13-inch (M5)" })).toBeInTheDocument();
  });

  it("opens and closes the mobile menu", async () => {
    const { user } = renderApp("/");
    const toggle = screen.getByRole("button", { name: "Toggle menu" });
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{Escape}");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("marks the shop link as the current page", async () => {
    renderApp("/shop");
    await screen.findByRole("heading", { level: 1 });
    // the footer links to the shop too, so look in the main navigation
    const nav = within(screen.getByRole("navigation", { name: "Main navigation" }));
    expect(nav.getByRole("link", { name: "Shop all" })).toHaveAttribute("aria-current", "page");
  });

  it("marks a department link as current when the shop shows exactly that department", async () => {
    renderApp("/shop?category=Keyboards,Mice");
    await screen.findByRole("heading", { level: 1 });
    const nav = within(screen.getByRole("navigation", { name: "Main navigation" }));
    expect(nav.getByRole("link", { name: "Desk" })).toHaveAttribute("aria-current", "location");
    expect(nav.getByRole("link", { name: "Shop all" })).not.toHaveAttribute("aria-current");
    expect(nav.getByRole("link", { name: "Audio" })).not.toHaveAttribute("aria-current");
  });
});

describe("home page", () => {
  it("opens with a product in the window and only shows sections the data supports", async () => {
    renderApp("/");
    expect(screen.getByRole("heading", { level: 1, name: "Haz Store, a demo electronics store" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "AirPods Max 2" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Four departments" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "New in" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Prices you can check" })).toBeInTheDocument();
    // no invented sales or best sellers
    expect(screen.queryByText(/best sellers|% off|limited deal/i)).not.toBeInTheDocument();
    // recently viewed stays hidden until a product is opened
    expect(screen.queryByRole("heading", { name: "Recently viewed" })).not.toBeInTheDocument();
  });

  it("changes the product in the window when another is chosen", async () => {
    const { user } = renderApp("/");
    const index = within(screen.getByRole("navigation", { name: "In the window" }));
    const sony = index.getByRole("button", { name: /WH-1000XM6/ });
    await user.click(sony);
    expect(sony).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("heading", { level: 2, name: "WH-1000XM6" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add to bag: WH-1000XM6" }));
    expect(JSON.parse(window.localStorage.getItem("HazStore3Cart")!)).toEqual([{ id: 3, colour: "Black", option: null, quantity: 1 }]);
  });

  it("repaints the room and keeps the colour when one is chosen in the window", async () => {
    const { user } = renderApp("/");
    const stage = screen.getByRole("region", { name: "Haz Store, a demo electronics store" });
    const before = stage.style.getPropertyValue("--room");
    const orange = screen.getAllByRole("button", { name: "Orange" })[0];
    await user.click(orange);
    expect(orange).toHaveAttribute("aria-pressed", "true");
    expect(stage.style.getPropertyValue("--room")).not.toBe(before);
    // the choice is still there after looking at another product, and it is what goes in the bag and in the link
    const index = within(screen.getByRole("navigation", { name: "In the window" }));
    await user.click(index.getByRole("button", { name: /iPhone 18 Pro/ }));
    await user.click(index.getByRole("button", { name: /AirPods Max 2/ }));
    expect(within(stage).getByRole("link", { name: "View product" })).toHaveAttribute("href", "/product/2?colour=Orange");
    await user.click(screen.getByRole("button", { name: "Add to bag: AirPods Max 2" }));
    expect(JSON.parse(window.localStorage.getItem("HazStore3Cart")!)).toEqual([{ id: 2, colour: "Orange", option: null, quantity: 1 }]);
  });

  it("shows three published figures up close, each with the full specification", async () => {
    renderApp("/");
    const closeUp = within(screen.getByRole("region", { name: "A closer look at Nothing\u2019s Headphone (1)" }));
    expect(closeUp.getByText("Up to 35 hours with ANC, 80 hours without")).toBeInTheDocument();
    expect(closeUp.getAllByRole("term")).toHaveLength(3);
    expect(closeUp.getByRole("link", { name: "View Headphone (1)" })).toHaveAttribute("href", "/product/4");
  });

  it("indexes the four departments with their product counts", async () => {
    renderApp("/");
    const links = within(screen.getByRole("region", { name: "Four departments" })).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      expect.stringContaining("6 products"),
      expect.stringContaining("4 products"),
      expect.stringContaining("6 products"),
      expect.stringContaining("4 products"),
    ]);
    expect(links[3]).toHaveAttribute("href", "/shop?category=Keyboards,Mice");
  });

  it("adds a whole collection to the bag", async () => {
    const { user } = renderApp("/");
    const desk = within(screen.getByRole("article", { name: "A quiet desk" }));
    expect(desk.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      expect.stringContaining("Apple MacBook Air 13-inch (M5)"),
      expect.stringContaining("Logitech MX Keys S"),
      expect.stringContaining("Logitech MX Master 4"),
    ]);
    expect(desk.getByText("RM6,547.00")).toBeInTheDocument();
    await user.click(desk.getByRole("button", { name: "Add all 3 to bag" }));
    expect(JSON.parse(window.localStorage.getItem("HazStore3Cart")!).map((line: CartItem) => line.id)).toEqual([7, 18, 17]);
  });

  it("says where every price comes from, and which are demo prices", async () => {
    renderApp("/");
    const table = within(screen.getByRole("table", { name: "Where each price comes from" }));
    const logitech = table.getByRole("row", { name: /Logitech Malaysia/ });
    expect(logitech).toHaveTextContent("Demo price");
    expect(table.getByRole("row", { name: /Apple Malaysia/ })).toHaveTextContent("List price");
  });

  it("shows a 404 page for unknown routes", async () => {
    renderApp("/does-not-exist");
    expect(await screen.findByRole("heading", { level: 1, name: "This page does not exist." })).toBeInTheDocument();
  });
});
