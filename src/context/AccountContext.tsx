import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { STORAGE_KEYS } from "../config.ts";
import { useLocalStorage } from "../hooks/useLocalStorage.ts";
import {
  type AccountAnswer,
  createPasskeyAccount,
  deleteAccount,
  endSession,
  fetchAccountOrders,
  signInWithPasskey,
} from "../services/account.ts";
import { hasServer } from "../services/shopServer.ts";
import type { Order } from "../types.ts";

interface Account {
  // proves to the server who this is, null when signed out
  token: string | null;
  orders: Order[];
  ordersStatus: "loading" | "ready" | "error";
  create: () => Promise<AccountAnswer>;
  signIn: () => Promise<AccountAnswer>;
  signOut: () => void;
  // false when the server could not do it, the account is still there then
  remove: () => Promise<boolean>;
  forget: () => void;
  addOrder: (order: Order) => void;
  reloadOrders: () => void;
}

const AccountContext = createContext<Account | null>(null);

// what was loaded, and for which sign-in, so one account never shows another one's orders
interface Loaded {
  token: string | null;
  orders: Order[];
  failed: boolean;
}

const NOTHING: Loaded = { token: null, orders: [], failed: false };

// an optional account that keeps orders on the server. without one the shop works the same
export function AccountProvider({ children }: { children: ReactNode }) {
  const [saved, setToken] = useLocalStorage<string | null>(STORAGE_KEYS.session, null);
  const token = hasServer() && typeof saved === "string" ? saved : null;
  const [loaded, setLoaded] = useState(NOTHING);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (token === null) {
      return undefined;
    }
    let current = true;
    fetchAccountOrders(token).then((orders) => {
      if (!current) {
        return;
      }
      if (orders === "signed-out") {
        setToken(null);
      } else {
        setLoaded({ token, orders: orders ?? [], failed: orders === null });
      }
    });
    return () => {
      current = false;
    };
  }, [token, attempt, setToken]);

  const enter = useCallback(
    async (way: () => Promise<AccountAnswer>) => {
      const answer = await way();
      if (answer.ok) {
        setToken(answer.token);
      }
      return answer;
    },
    [setToken],
  );
  const forget = useCallback(() => {
    setToken(null);
    setLoaded(NOTHING);
  }, [setToken]);

  const value = useMemo<Account>(() => {
    const mine = token !== null && loaded.token === token ? loaded : null;
    return {
      token,
      orders: mine?.orders ?? [],
      ordersStatus: token === null || (mine && !mine.failed) ? "ready" : mine ? "error" : "loading",
      create: () => enter(createPasskeyAccount),
      signIn: () => enter(signInWithPasskey),
      signOut: () => {
        // this device forgets the sign-in either way, the server is told when it can be reached
        if (token !== null) endSession(token);
        forget();
      },
      remove: async () => {
        const done = token !== null && (await deleteAccount(token));
        if (done) forget();
        return done;
      },
      forget,
      addOrder: (order) =>
        setLoaded((current) => ({ ...current, token, orders: [order, ...(current.token === token ? current.orders : [])] })),
      reloadOrders: () => {
        setLoaded(NOTHING);
        setAttempt((count) => count + 1);
      },
    };
  }, [token, loaded, enter, forget]);

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  const context = useContext(AccountContext);
  if (!context) {
    throw new Error("useAccount must be used inside AccountProvider");
  }
  return context;
}
