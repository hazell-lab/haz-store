import { useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { COMPARE_LIMIT } from "../config.ts";
import { useCatalog } from "../context/CatalogContext.tsx";
import { useStore } from "../context/StoreContext.tsx";
import { useToast } from "../context/ToastContext.tsx";
import { getProductsByIds } from "../utils/catalog.ts";

// up to three products to compare side by side
export function useCompare() {
  const { products } = useCatalog();
  const { compare, setCompare } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const items = useMemo(() => getProductsByIds(products, compare), [compare, products]);
  const has = useCallback((id: number) => compare.includes(id), [compare]);
  // returns false when the list is already full
  const toggle = useCallback(
    (id: number) => {
      const view = { label: "Compare now", onClick: () => navigate("/compare") };
      if (compare.includes(id)) {
        setCompare(compare.filter((item) => item !== id));
        showToast("Removed from compare");
        return true;
      }
      if (compare.length >= COMPARE_LIMIT) {
        showToast("You can compare up to " + COMPARE_LIMIT + " products", view);
        return false;
      }
      setCompare([...compare, id]);
      showToast("Added to compare", view);
      return true;
    },
    [compare, setCompare, showToast, navigate],
  );

  const remove = useCallback((id: number) => setCompare(compare.filter((item) => item !== id)), [compare, setCompare]);
  const clear = useCallback(() => setCompare([]), [setCompare]);

  return { items, has, toggle, remove, clear, count: items.length, isFull: compare.length >= COMPARE_LIMIT };
}
