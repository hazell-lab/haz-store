import { useCallback, useMemo } from "react";
import { useAccount } from "../context/AccountContext.tsx";
import { useStore } from "../context/StoreContext.tsx";
import type { Order } from "../types.ts";
import { addOrder, mergeOrders } from "../utils/orders.ts";

// demo orders of the signed-in account and of this browser (newest first).
// an order goes to one of the two, so signing out on a shared computer leaves nothing of the account behind
export function useOrders() {
  const { orders: browserOrders, setOrders } = useStore();
  const { token, orders: accountOrders, addOrder: addAccountOrder } = useAccount();

  const orders = useMemo(() => mergeOrders(accountOrders, browserOrders), [accountOrders, browserOrders]);
  const save = useCallback(
    (order: Order) =>
      token === null ? setOrders((current) => addOrder(Array.isArray(current) ? current : [], order)) : addAccountOrder(order),
    [token, setOrders, addAccountOrder],
  );
  const clear = useCallback(() => setOrders([]), [setOrders]);

  return { orders, browserCount: browserOrders.length, save, clear };
}
