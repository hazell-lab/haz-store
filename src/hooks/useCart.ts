import { useCallback, useMemo } from "react";
import { useCatalog } from "../context/CatalogContext.tsx";
import { useStore } from "../context/StoreContext.tsx";
import { useToast } from "../context/ToastContext.tsx";
import { useUI } from "../context/UIContext.tsx";
import type { CartItem, Choice, ToastAction } from "../types.ts";
import { fullName, getProductById } from "../utils/catalog.ts";
import {
  addManyToCart,
  addToCart,
  type CartRequest,
  getCartLines,
  getCartTotals,
  quantityOf,
  removeFromCart,
  setCartQuantity,
} from "../utils/cart.ts";

// everything the ui needs for the shopping bag
export function useCart() {
  const { products } = useCatalog();
  const { cart, setCart } = useStore();
  const { showToast } = useToast();
  const { panel, openPanel } = useUI();

  const lines = useMemo(() => getCartLines(cart, products), [cart, products]);
  const totals = useMemo(() => getCartTotals(lines), [lines]);

  // toast action that puts the bag back the way it was
  const undo = useCallback((previous: CartItem[]): ToastAction => ({ label: "Undo", onClick: () => setCart(previous) }), [setCart]);

  // choice is { colour, option }; returns true when the product was added
  const add = useCallback(
    (id: number, quantity = 1, choice: Partial<Choice> = {}) => {
      const product = getProductById(products, id);
      const result = addToCart(cart, product, quantity, choice);
      if (!product || !result.ok) {
        showToast(!product || product.stock === 0 ? "This product is out of stock" : "Only " + product.stock + " in stock");
        return false;
      }
      setCart(result.cart);
      // no "view bag" link when the bag is already open
      showToast(
        fullName(product) + " added to your bag",
        panel === "cart" ? undefined : { label: "View bag", onClick: () => openPanel("cart") },
      );
      return true;
    },
    [products, cart, setCart, showToast, panel, openPanel],
  );

  // add several products at once, returns { added, skipped } (lists of ids)
  const addMany = useCallback(
    (items: CartRequest[]) => {
      const result = addManyToCart(cart, products, items);
      if (result.added.length > 0) {
        setCart(result.cart);
      }
      const addedCount = result.added.length;
      const parts: string[] = [];
      if (addedCount > 0) {
        parts.push(addedCount + (addedCount === 1 ? " product" : " products") + " added to your bag");
      }
      if (result.skipped.length > 0) {
        parts.push(result.skipped.length + " could not be added (out of stock or at the stock limit)");
      }
      showToast(parts.join(", "), addedCount > 0 && panel !== "cart" ? { label: "View bag", onClick: () => openPanel("cart") } : undefined);
      return { added: result.added.map((item) => item.id), skipped: result.skipped };
    },
    [products, cart, setCart, showToast, panel, openPanel],
  );

  // key names one bag line (product, colour and configuration)
  const setQuantity = useCallback(
    (key: string, quantity: number) => {
      const line = lines.find((item) => item.key === key);
      if (!line) {
        return false;
      }
      const result = setCartQuantity(cart, line.product, key, quantity);
      if (!result.ok) {
        if (result.reason === "stock-limit") {
          showToast("Only " + line.product.stock + " in stock");
        }
        return false;
      }
      setCart(result.cart);
      if (result.removed) {
        showToast(line.product.name + " removed from your bag", undo(cart));
      }
      return true;
    },
    [lines, cart, setCart, showToast, undo],
  );

  const remove = useCallback(
    (key: string) => {
      const line = lines.find((item) => item.key === key);
      setCart(removeFromCart(cart, key));
      showToast((line ? line.product.name : "Product") + " removed from your bag", undo(cart));
    },
    [lines, cart, setCart, showToast, undo],
  );

  // quiet clears the bag without a toast (used after the demo order)
  const clear = useCallback(
    ({ quiet = false } = {}) => {
      setCart([]);
      if (!quiet) {
        showToast("Your bag is empty", undo(cart));
      }
    },
    [cart, setCart, showToast, undo],
  );

  // units of a product in the bag, over all its colours and configurations
  const getQuantity = useCallback((id: number) => quantityOf(cart, id), [cart]);

  return { lines, totals, add, addMany, setQuantity, remove, clear, getQuantity };
}
