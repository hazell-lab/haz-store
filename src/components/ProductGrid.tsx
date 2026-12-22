import { useCallback, useLayoutEffect, useRef } from "react";
import type { Product } from "../types.ts";
import { useCart } from "../hooks/useCart.ts";
import { useWishlist } from "../hooks/useWishlist.ts";
import type { IconName } from "./Icon.tsx";
import { type AddHandler, ProductCard } from "./ProductCard.tsx";
import { EmptyState } from "./States.tsx";

interface ProductGridProps {
  products: Product[];
  className?: string;
  emptyIcon?: IconName;
  emptyMessage?: string;
  animateFrom?: number;
  eagerCount?: number;
  leadSizes?: string;
  label?: string;
}

// a grid of product cards, or an empty state when the list is empty
// animateFrom: index of the first card that animates in (-1 for none)
// leadSizes: how wide the first photo is shown, when a layout makes that card larger
export function ProductGrid({
  products,
  className = "",
  emptyIcon = "search",
  emptyMessage,
  animateFrom = -1,
  eagerCount = 0,
  leadSizes,
  label,
}: ProductGridProps) {
  const { add } = useCart();
  const { ids, toggle } = useWishlist();
  // stable callbacks so memoized cards only re-render when their own data changes
  const latest = useRef({ add, toggle });
  useLayoutEffect(() => {
    latest.current = { add, toggle };
  });
  const handleAdd = useCallback<AddHandler>((id, quantity, choice) => latest.current.add(id, quantity, choice), []);
  const handleToggle = useCallback((id: number) => latest.current.toggle(id), []);

  if (products.length === 0) {
    return (
      <div className={"product-grid " + className}>
        <EmptyState icon={emptyIcon}>{emptyMessage}</EmptyState>
      </div>
    );
  }

  return (
    <div className={"product-grid " + className} aria-label={label}>
      {products.map((product, index) => (
        <ProductCard
          key={product.id}
          product={product}
          inWishlist={ids.includes(product.id)}
          onAdd={handleAdd}
          onToggleWishlist={handleToggle}
          index={Math.max(0, index - Math.max(animateFrom, 0))}
          animate={animateFrom >= 0 && index >= animateFrom}
          eager={index < eagerCount}
          sizes={index === 0 ? leadSizes : undefined}
        />
      ))}
    </div>
  );
}
