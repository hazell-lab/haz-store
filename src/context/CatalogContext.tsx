import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { type CatalogFetcher, fetchCatalog } from "../services/catalogService.ts";
import { fetchStock, hasServer, type LiveStock } from "../services/shopServer.ts";
import type { Catalog } from "../types.ts";
import { withLiveStock } from "../utils/catalog.ts";

interface CatalogState extends Catalog {
  status: "loading" | "ready" | "error";
  error: Error | null;
}

export interface CatalogProviderProps {
  children: ReactNode;
  initialCatalog?: Catalog;
  fetcher?: CatalogFetcher;
}

const CatalogContext = createContext<
  (CatalogState & { reload: () => void; setStock: (stock: LiveStock) => void; refreshStock: (maxAge?: number) => void }) | null
>(null);

// loads the products once and shares them with the whole app
// initialCatalog skips the request (used by tests)
export function CatalogProvider({ children, initialCatalog, fetcher }: CatalogProviderProps) {
  const [state, setState] = useState<CatalogState>(() =>
    initialCatalog ? { status: "ready", ...initialCatalog, error: null } : { status: "loading", products: [], categories: [], error: null },
  );
  const [attempt, setAttempt] = useState(0);
  // what the server says is left, the catalog's own numbers are used until it answers
  const [stock, setStock] = useState<LiveStock | null>(null);

  useEffect(() => {
    if (initialCatalog) {
      return undefined;
    }
    const controller = new AbortController();
    fetchCatalog({ signal: controller.signal, fetcher })
      .then((catalog) => setState({ status: "ready", ...catalog, error: null }))
      .catch((error: Error) => {
        if (error.name !== "AbortError") {
          setState({ status: "error", products: [], categories: [], error });
        }
      });
    return () => controller.abort();
  }, [attempt, initialCatalog, fetcher]);

  // maxAge: do not ask again when the last question is younger than this (milliseconds)
  const askedAt = useRef(-Infinity);
  const refreshStock = useCallback((maxAge = 0) => {
    if (hasServer() && performance.now() - askedAt.current >= maxAge) {
      askedAt.current = performance.now();
      fetchStock().then((next) => next && setStock(next));
    }
  }, []);
  useEffect(() => refreshStock(), [refreshStock]);

  // show the loading state again, then fetch once more
  const reload = useCallback(() => {
    setState((current) => ({ ...current, status: "loading", error: null }));
    setAttempt((count) => count + 1);
  }, []);
  const value = useMemo(
    () => ({ ...state, products: withLiveStock(state.products, stock), reload, setStock, refreshStock }),
    [state, stock, reload, refreshStock],
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const context = useContext(CatalogContext);
  if (!context) {
    throw new Error("useCatalog must be used inside CatalogProvider");
  }
  return context;
}
