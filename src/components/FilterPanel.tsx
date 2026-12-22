import { startTransition, useOptimistic, useState } from "react";
import { useUI } from "../context/UIContext.tsx";
import { useDialog } from "../hooks/useDialog.ts";
import type { Category, FilterChip, Filters, Product, SortKey } from "../types.ts";
import { AVAILABILITY_OPTIONS, PRICE_STEP, SORT_OPTIONS } from "../utils/filters.ts";
import { DEPARTMENTS } from "../config.ts";
import { Icon } from "./Icon.tsx";

interface SelectProps<T extends string> {
  id: string;
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
}

function Select<T extends string>({ id, label, value, options, onChange, className = "filter-group" }: SelectProps<T>) {
  return (
    <div className={className}>
      <label htmlFor={id}>{label}</label>
      <select id={id} className="form-control" value={value} onChange={(event) => onChange(event.target.value as T)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

interface BrandChecksProps {
  brands: string[];
  products: Product[];
  selected: string[];
  onToggle: (name: string) => void;
}

// several brands can be picked at once
// the url update runs in a transition, so the boxes show the new state at once
// instead of flicking back until the results are ready
function BrandChecks({ brands, products, selected, onToggle }: BrandChecksProps) {
  const [shown, toggleShown] = useOptimistic(selected, (current, name: string) =>
    current.includes(name) ? current.filter((item) => item !== name) : [...current, name],
  );

  function toggle(name: string) {
    startTransition(() => {
      toggleShown(name);
      onToggle(name);
    });
  }

  return (
    <fieldset className="filter-group filter-group-brand">
      <legend>Brand</legend>
      <div className="check-list">
        {brands.map((name) => (
          <label className="check-option" key={name}>
            <input type="checkbox" checked={shown.includes(name)} onChange={() => toggle(name)} />
            <span>{name}</span>
            <span className="check-count">{products.filter((product) => product.brand === name).length}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface PriceBounds {
  min: number;
  max: number;
}

interface PriceInputProps {
  id: string;
  label: string;
  value: number;
  bounds: PriceBounds;
  onCommit: (value: number) => void;
}

// a typed price, applied when the field loses focus or enter is pressed (not on every keystroke)
function PriceInput({ id, label, value, bounds, onCommit }: PriceInputProps) {
  const [draft, setDraft] = useState<string | null>(null);

  function commit() {
    if (draft === null) return;
    const number = Number(draft);
    setDraft(null);
    if (draft.trim() !== "" && Number.isFinite(number)) {
      onCommit(Math.round(Math.min(Math.max(number, bounds.min), bounds.max)));
    }
  }

  return (
    <div className="price-input">
      <label htmlFor={id}>{label}</label>
      <div className="price-input-field">
        <span aria-hidden="true">RM</span>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          className="form-control"
          min={bounds.min}
          max={bounds.max}
          step={PRICE_STEP}
          value={draft ?? String(value)}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              commit();
            }
          }}
        />
      </div>
    </div>
  );
}

interface PriceRangeProps {
  bounds: PriceBounds;
  min: number | null;
  max: number | null;
  onChange: (min: number | null, max: number | null) => void;
}

// one track with two handles (sale price, in RM), plus typed limits for precise values
function PriceRange({ bounds, min, max, onChange }: PriceRangeProps) {
  const low = min ?? bounds.min;
  const high = max ?? bounds.max;
  if (bounds.max <= bounds.min) {
    return null;
  }
  const percent = (value: number) => ((value - bounds.min) / (bounds.max - bounds.min)) * 100 + "%";
  return (
    <fieldset className="filter-group price-range">
      <legend>Price</legend>
      <div className="range-track" style={{ "--lo": percent(low), "--hi": percent(high) }}>
        <label htmlFor="priceMin" className="visually-hidden">
          Lowest price: RM{low}
        </label>
        <input
          type="range"
          id="priceMin"
          min={bounds.min}
          max={bounds.max}
          step={PRICE_STEP}
          value={low}
          // the lowest price never passes the highest
          onChange={(event) => onChange(Math.min(Number(event.target.value), high), max)}
        />
        <label htmlFor="priceMax" className="visually-hidden">
          Highest price: RM{high}
        </label>
        <input
          type="range"
          id="priceMax"
          min={bounds.min}
          max={bounds.max}
          step={PRICE_STEP}
          value={high}
          onChange={(event) => onChange(min, Math.max(Number(event.target.value), low))}
        />
      </div>
      <div className="price-inputs">
        <PriceInput id="priceFrom" label="From" value={low} bounds={bounds} onCommit={(value) => onChange(Math.min(value, high), max)} />
        <PriceInput id="priceTo" label="To" value={high} bounds={bounds} onCommit={(value) => onChange(min, Math.max(value, low))} />
      </div>
    </fieldset>
  );
}

interface FilterPanelProps {
  filters: Filters;
  brands: string[];
  products: Product[];
  priceBounds: PriceBounds;
  onChange: (key: "availability", value: Filters["availability"]) => void;
  onToggleBrand: (name: string) => void;
  onPriceChange: PriceRangeProps["onChange"];
  onClear: () => void;
  resultCount: number;
}

// sidebar on desktop, bottom sheet on mobile (opened with the filters button)
export function FilterPanel({
  filters,
  brands,
  products,
  priceBounds,
  onChange,
  onToggleBrand,
  onPriceChange,
  onClear,
  resultCount,
}: FilterPanelProps) {
  const { panel, closePanel } = useUI();
  const open = panel === "filters";
  const ref = useDialog<HTMLElement>(open, closePanel);

  return (
    <aside
      ref={ref}
      className={"filter-panel drawer-like" + (open ? " open" : "")}
      id="filterPanel"
      aria-label="Product filters"
      role={open ? "dialog" : undefined}
      aria-modal={open ? "true" : undefined}
    >
      <div className="drawer-header filter-panel-header">
        <h2>Filters</h2>
        <button type="button" className="icon-btn drawer-close" onClick={closePanel} aria-label="Close filters">
          <Icon name="close" />
        </button>
      </div>

      <div className="filter-body">
        <BrandChecks brands={brands} products={products} selected={filters.brand} onToggle={onToggleBrand} />
        <PriceRange bounds={priceBounds} min={filters.min} max={filters.max} onChange={onPriceChange} />
        <Select
          id="availabilityFilter"
          label="Availability"
          value={filters.availability}
          options={AVAILABILITY_OPTIONS}
          onChange={(value) => onChange("availability", value)}
        />
      </div>

      <div className="filter-footer">
        <button type="button" className="btn btn-outline btn-full" onClick={onClear}>
          Clear filters
        </button>
        <button type="button" className="btn btn-primary btn-full filter-apply" onClick={closePanel}>
          Show {resultCount} {resultCount === 1 ? "result" : "results"}
        </button>
      </div>
    </aside>
  );
}

export function SortControl({ value, onChange }: { value: SortKey; onChange: (value: SortKey) => void }) {
  return <Select id="sortSelect" label="Sort" value={value} options={SORT_OPTIONS} onChange={onChange} className="sort-box" />;
}

interface ActiveFiltersProps {
  chips: FilterChip[];
  onRemove: (key: string) => void;
  onClearAll: () => void;
}

// removable chips for active filters, plus clear all
export function ActiveFilters({ chips, onRemove, onClearAll }: ActiveFiltersProps) {
  if (chips.length === 0) {
    return null;
  }
  return (
    <div className="active-filters">
      {chips.map((chip) => (
        <button type="button" key={chip.key} className="chip" onClick={() => onRemove(chip.key)} aria-label={"Remove filter " + chip.label}>
          {chip.label}
          <Icon name="close" />
        </button>
      ))}
      {chips.length > 1 && (
        <button type="button" className="btn-link btn-link-muted chip-clear" onClick={onClearAll}>
          Clear all
        </button>
      )}
    </div>
  );
}

interface CategoryPillsProps {
  categories: Category[];
  products: Product[];
  selected: string[];
  onToggle: (name: string) => void;
  onClear: () => void;
}

// categories above the grid, grouped under their departments
// "all" clears the list, the others switch a category on or off
export function CategoryPills({ categories, products, selected, onToggle, onClear }: CategoryPillsProps) {
  const names = categories.map((category) => category.name);
  const countOf = (name: string) => products.filter((product) => product.category === name).length;
  return (
    <div className="category-pills" role="group" aria-label="Filter by category">
      <button type="button" className="pill pill-all" aria-pressed={selected.length === 0} onClick={onClear}>
        All <span className="pill-count">{products.length}</span>
      </button>
      {DEPARTMENTS.map((department) => {
        const inGroup = department.categories.filter((name) => names.includes(name));
        if (inGroup.length === 0) return null;
        return (
          <div className="pill-group" key={department.name}>
            <span className="pill-group-label" aria-hidden="true">
              {department.name}
            </span>
            {inGroup.map((name) => (
              <button type="button" key={name} className="pill" aria-pressed={selected.includes(name)} onClick={() => onToggle(name)}>
                {name} <span className="pill-count">{countOf(name)}</span>
              </button>
            ))}
          </div>
        );
      })}
    </div>
  );
}
