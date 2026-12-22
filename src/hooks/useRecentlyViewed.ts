import { useCallback, useMemo } from "react";
import { RECENT_LIMIT } from "../config.ts";
import { useCatalog } from "../context/CatalogContext.tsx";
import { useStore } from "../context/StoreContext.tsx";
import { getProductsByIds } from "../utils/catalog.ts";
import { pushRecent } from "../utils/cart.ts";

// newest first, no duplicates, at most six products
export function useRecentlyViewed() {
  const { products } = useCatalog();
  const { recent, setRecent } = useStore();

  const items = useMemo(() => getProductsByIds(products, recent), [recent, products]);

  const addViewed = useCallback(
    (id: number) => {
      setRecent((current) => {
        const next = pushRecent(current, id, RECENT_LIMIT);
        // keep the same list when nothing changed (avoids extra renders)
        return next.join() === current.join() ? current : next;
      });
    },
    [setRecent],
  );

  const clear = useCallback(() => setRecent([]), [setRecent]);

  return { items, addViewed, clear };
}
