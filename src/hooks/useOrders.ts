import { useCallback } from "react";
import { useStore } from "../context/StoreContext.tsx";
import type { Order } from "../types.ts";
import { addOrder } from "../utils/orders.ts";

// demo orders placed in this browser (newest first)
export function useOrders() {
  const { orders, setOrders } = useStore();

  const save = useCallback((order: Order) => setOrders((current) => addOrder(Array.isArray(current) ? current : [], order)), [setOrders]);
  const clear = useCallback(() => setOrders([]), [setOrders]);

  return { orders, save, clear };
}
