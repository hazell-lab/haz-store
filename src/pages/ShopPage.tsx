import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CatalogGate } from "../components/CatalogGate.tsx";
import { ActiveFilters, CategoryPills, FilterPanel, SortControl } from "../components/FilterPanel.tsx";
import { Icon } from "../components/Icon.tsx";
import { ProductGrid } from "../components/ProductGrid.tsx";
import { ShopWall } from "../components/ShopWall.tsx";
import { DEPARTMENTS } from "../config.ts";
import { useCatalog } from "../context/CatalogContext.tsx";
import { useUI } from "../context/UIContext.tsx";
import { usePageSize } from "../hooks/useMediaQuery.ts";
import { usePageTitle } from "../hooks/usePageMeta.ts";
import { parseFilters } from "../utils/filters.ts";
import { ROUTE_META } from "../utils/routeMeta.ts";
import { useProductFilters } from "../hooks/useProductFilters.ts";

function ShopResults() {
  const { products, categories } = useCatalog();
  const { openPanel, closePanel } = useUI();
  const {
    filters,
    results,
    chips,
    panelCount,
    priceBounds,
    brands,
    setFilter,
    toggleCategory,
    toggleBrand,
    setPrice,
    clearFilter,
    clearAll,
  } = useProductFilters(products, categories);
  const pageSize = usePageSize();
  const [visible, setVisible] = useState(pageSize);
  const [animateFrom, setAnimateFrom] = useState(-1);
  const gridRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const filterKey = JSON.stringify(filters);

  // any filter change goes back to the first page
  // (adjusted during render, so the old page count is never shown)
  const resetKey = filterKey + "|" + pageSize;
  const [lastResetKey, setLastResetKey] = useState(resetKey);
  if (resetKey !== lastResetKey) {
    setLastResetKey(resetKey);
    setVisible(pageSize);
    setAnimateFrom(0);
  }

  // leaving the mobile layout closes the filter sheet
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1025px)");
    const onChange = (event: MediaQueryListEvent) => event.matches && closePanel();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [closePanel]);

  const shown = results.slice(0, visible);
  const total = products.length;
  const countText = results.length === total ? "All " + total + " products" : results.length + " of " + total + " products match";

  function showMore() {
    const previous = visible;
    setAnimateFrom(previous);
    setVisible(previous + pageSize);
    // move keyboard focus to the first new product
    requestAnimationFrame(() => {
      const card = gridRef.current?.querySelectorAll(".product-card")[previous];
      card?.querySelector<HTMLElement>(".product-name a")?.focus({ preventScroll: true });
    });
  }

  function removeChip(key: string) {
    clearFilter(key);
    searchRef.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <CategoryPills
        categories={categories}
        products={products}
        selected={filters.category}
        onToggle={toggleCategory}
        onClear={() => setFilter("category", [])}
      />

      <div className="shop-toolbar">
        <div className="search-box">
          <label htmlFor="searchInput" className="visually-hidden">
            Search products
          </label>
          <Icon name="search" />
          <input
            ref={searchRef}
            type="search"
            id="searchInput"
            className="form-control"
            placeholder="Search by brand, product or category"
            autoComplete="off"
            value={filters.q}
            onChange={(event) => setFilter("q", event.target.value)}
          />
          {filters.q && (
            <button
              type="button"
              className="search-clear"
              aria-label="Clear search"
              onClick={() => {
                setFilter("q", "");
                searchRef.current?.focus();
              }}
            >
              <Icon name="close" />
            </button>
          )}
        </div>
        <button type="button" className="btn btn-outline filter-toggle" onClick={() => openPanel("filters")} aria-controls="filterPanel">
          <Icon name="filter" /> Filters
          {panelCount > 0 && <span className="filter-count">{panelCount}</span>}
        </button>
        <SortControl value={filters.sort} onChange={(value) => setFilter("sort", value)} />
      </div>

      <div className="shop-layout">
        <FilterPanel
          filters={filters}
          brands={brands}
          products={products}
          priceBounds={priceBounds}
          onChange={setFilter}
          onToggleBrand={toggleBrand}
          onPriceChange={setPrice}
          onClear={clearAll}
          resultCount={results.length}
        />

        <div className="shop-results">
          <h2 className="visually-hidden">Products</h2>
          <div className="results-bar">
            <p className="results-count" aria-live="polite" data-testid="results-count">
              {countText}
            </p>
            <ActiveFilters chips={chips} onRemove={removeChip} onClearAll={clearAll} />
          </div>
          <div ref={gridRef}>
            <ProductGrid
              products={shown}
              className="shop-grid"
              animateFrom={animateFrom}
              emptyMessage="Nothing matches that search. Check the spelling, or clear a filter to widen it."
            />
          </div>
          {results.length === 0 && chips.length > 0 && (
            <div className="shop-empty-actions">
              <button type="button" className="btn btn-outline" onClick={clearAll}>
                Clear all filters
              </button>
            </div>
          )}
          {results.length > visible && (
            <div className="load-more">
              <p className="load-more-text">
                Viewing {shown.length} of {results.length}
              </p>
              <div className="load-more-bar" aria-hidden="true">
                <span style={{ width: (shown.length / results.length) * 100 + "%" }} />
              </div>
              <button type="button" className="btn btn-outline" onClick={showMore}>
                Show more products
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

const CATEGORY_NAMES = DEPARTMENTS.flatMap((department) => department.categories);

export default function ShopPage() {
  usePageTitle(ROUTE_META.shop.title, ROUTE_META.shop.description);
  const [searchParams] = useSearchParams();
  const { category } = parseFilters(searchParams, CATEGORY_NAMES);

  return (
    <section className="shop-page" id="shop" aria-labelledby="shopTitle">
      <ShopWall selected={category} />
      <div className="container">
        <CatalogGate skeletons={8}>
          <ShopResults />
        </CatalogGate>
      </div>
    </section>
  );
}
