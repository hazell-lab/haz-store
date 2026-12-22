import { createContext, type Dispatch, type ReactNode, type SetStateAction, useContext, useEffect, useMemo } from "react";
import { COMPARE_LIMIT, RECENT_LIMIT, STORAGE_KEYS } from "../config.ts";
import { useLocalStorage } from "../hooks/useLocalStorage.ts";
import type { CartItem, Order } from "../types.ts";
import { cleanCart, cleanIdList } from "../utils/cart.ts";
import { cleanOrders } from "../utils/orders.ts";
import { useCatalog } from "./CatalogContext.tsx";
import { useToast } from "./ToastContext.tsx";

interface Store {
  cart: CartItem[];
  wishlist: number[];
  recent: number[];
  compare: number[];
  orders: Order[];
  setCart: Dispatch<SetStateAction<CartItem[]>>;
  setWishlist: Dispatch<SetStateAction<number[]>>;
  setRecent: Dispatch<SetStateAction<number[]>>;
  setCompare: Dispatch<SetStateAction<number[]>>;
  setOrders: Dispatch<SetStateAction<Order[]>>;
}

const StoreContext = createContext<Store | null>(null);

function sameJson(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function countUnits(items: unknown) {
  return Array.isArray(items) ? items.reduce((sum: number, item) => sum + (Number(item?.quantity) || 0), 0) : 0;
}

// cart, wishlist, recently viewed, compare list and demo orders, saved in local storage
export function StoreProvider({ children }: { children: ReactNode }) {
  const { status, products } = useCatalog();
  const { showToast } = useToast();
  const [cart, setCart] = useLocalStorage<CartItem[]>(STORAGE_KEYS.cart, []);
  const [wishlist, setWishlist] = useLocalStorage<number[]>(STORAGE_KEYS.wishlist, []);
  const [recent, setRecent] = useLocalStorage<number[]>(STORAGE_KEYS.recent, []);
  const [compare, setCompare] = useLocalStorage<number[]>(STORAGE_KEYS.compare, []);
  const [orders, setOrders] = useLocalStorage<Order[]>(STORAGE_KEYS.orders, []);

  // orders keep their own product names, so they do not need the catalog
  useEffect(() => {
    const cleanedOrders = cleanOrders(orders);
    if (!sameJson(cleanedOrders, orders)) setOrders(cleanedOrders);
  }, [orders, setOrders]);

  // once the products are known, drop saved items that are no longer valid
  useEffect(() => {
    if (status !== "ready") {
      return;
    }
    const cleanedCart = cleanCart(cart, products);
    const cleanedWishlist = cleanIdList(wishlist, products);
    const cleanedRecent = cleanIdList(recent, products).slice(0, RECENT_LIMIT);
    const cleanedCompare = cleanIdList(compare, products).slice(0, COMPARE_LIMIT);
    if (!sameJson(cleanedCart, cart)) {
      setCart(cleanedCart);
      if (countUnits(cleanedCart) < countUnits(cart)) showToast("Your bag was changed to match what is in stock");
    }
    if (!sameJson(cleanedWishlist, wishlist)) setWishlist(cleanedWishlist);
    if (!sameJson(cleanedRecent, recent)) setRecent(cleanedRecent);
    if (!sameJson(cleanedCompare, compare)) setCompare(cleanedCompare);
  }, [status, products, cart, wishlist, recent, compare, setCart, setWishlist, setRecent, setCompare, showToast]);

  const value = useMemo(
    () => ({
      cart: Array.isArray(cart) ? cart : [],
      wishlist: Array.isArray(wishlist) ? wishlist : [],
      recent: Array.isArray(recent) ? recent : [],
      compare: Array.isArray(compare) ? compare : [],
      orders: Array.isArray(orders) ? orders : [],
      setCart,
      setWishlist,
      setRecent,
      setCompare,
      setOrders,
    }),
    [cart, wishlist, recent, compare, orders, setCart, setWishlist, setRecent, setCompare, setOrders],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return context;
}
