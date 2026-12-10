import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import catalogJson from "../../public/data/products.json";
import { renderApp } from "../test/renderApp.jsx";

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
    await user.type(input, "nova");
    expect(screen.getAllByRole("option").length).toBeGreaterThan(1);
    await user.keyboard("{Enter}");
    expect(screen.getByTestId("location")).toHaveTextContent("/shop?q=nova");
    expect(await screen.findByText(/products match/)).toBeInTheDocument();
  });

  it("opens a product from the suggestions with the keyboard", async () => {
    const { user } = renderApp("/");
    await user.click(screen.getByRole("button", { name: "Search products" }));
    await user.type(screen.getByRole("combobox"), "aero slim");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(await screen.findByRole("heading", { level: 1, name: "Aero Slim Laptop 14" })).toBeInTheDocument();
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
    renderApp("/shop?category=Keyboards,Mice,Accessories");
    await screen.findByRole("heading", { level: 1 });
    const nav = within(screen.getByRole("navigation", { name: "Main navigation" }));
    expect(nav.getByRole("link", { name: "Desk" })).toHaveAttribute("aria-current", "location");
    expect(nav.getByRole("link", { name: "Shop all" })).not.toHaveAttribute("aria-current");
    expect(nav.getByRole("link", { name: "Audio" })).not.toHaveAttribute("aria-current");
  });
});

describe("home page", () => {
  it("only shows sections the data supports", async () => {
    renderApp("/");
    expect(screen.getByRole("heading", { level: 1, name: "Technology, edited." })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "A desk that gets out of the way." })).toBeInTheDocument();
    // the desk editorial lists its three products with links to their pages
    const desk = within(screen.getByRole("region", { name: "A desk that gets out of the way." }));
    expect(desk.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      expect.stringContaining("Aero Slim Laptop 14"),
      expect.stringContaining("Keystone Mechanical Keyboard"),
      expect.stringContaining("Glide Wireless Mouse"),
    ]);
    expect(desk.getByRole("link", { name: /Glide Wireless Mouse/ })).toHaveAttribute("href", "/product/13");
    expect(screen.queryByText(/new arrivals|best sellers/i)).not.toBeInTheDocument();
    // recently viewed stays hidden until a product is opened
    expect(screen.queryByRole("heading", { name: "Recently viewed" })).not.toBeInTheDocument();
  });

  it("tells one editor's pick in full and adds it to the bag from the home page", async () => {
    const { user } = renderApp("/");
    const picks = within(screen.getByRole("region", { name: "Editor's picks" }));
    // the lead pick quotes the first stage of its long test
    expect(picks.getByText("First week")).toBeInTheDocument();
    await user.click(picks.getByRole("button", { name: "Add to bag: Nova Wireless Headphones" }));
    expect(picks.getByRole("button", { name: "Added to bag: Nova Wireless Headphones" })).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem("HazStoreCart"))).toEqual([{ id: 1, quantity: 1 }]);
    // the three short picks link to their pages
    expect(picks.getAllByRole("listitem")).toHaveLength(3);
  });

  it("lists offers with their saving and the long test as three stages", async () => {
    renderApp("/");
    const offers = within(screen.getByRole("region", { name: "Current offers" }));
    expect(offers.getAllByRole("listitem")).toHaveLength(4);
    expect(offers.getByText("Save RM49.80")).toBeInTheDocument();
    const story = within(screen.getByRole("region", { name: "How the long test works" }));
    expect(story.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual([
      "Setting it up",
      "Living with it",
      "Keeping it",
    ]);
  });

  it("switches spotlight products with the arrow keys", async () => {
    const { user } = renderApp("/");
    const tabs = screen.getAllByRole("tab");
    await user.click(tabs[0]);
    await user.keyboard("{ArrowRight}");
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
    expect(tabs[1]).toHaveFocus();
  });

  it("shows a 404 page for unknown routes", async () => {
    renderApp("/does-not-exist");
    expect(await screen.findByRole("heading", { level: 1, name: "This page does not exist." })).toBeInTheDocument();
  });
});
