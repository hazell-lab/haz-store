import { startTransition, useOptimistic, useState } from "react";
import { useUI } from "../context/UIContext.jsx";
import { useDialog } from "../hooks/useDialog.js";
import { AVAILABILITY_OPTIONS, PRICE_STEP, RATING_OPTIONS, SORT_OPTIONS } from "../utils/filters.js";
import { DEPARTMENTS } from "../config.js";
import { Icon } from "./Icon.jsx";

function Select({ id, label, value, options, onChange, className = "filter-group" }) {
  return (
    <div className={className}>
      <label htmlFor={id}>{label}</label>
      <select id={id} className="form-control" value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

// several categories can be picked at once
// the url update runs in a transition, so the boxes show the new state at once
// instead of flicking back until the results are ready
function CategoryChecks({ categories, selected, onToggle }) {
  const [shown, toggleShown] = useOptimistic(selected, (current, name) =>
    current.includes(name) ? current.filter((item) => item !== name) : [...current, name],
  );

  function toggle(name) {
    startTransition(() => {
      toggleShown(name);
      onToggle(name);
    });
  }

  return (
    <fieldset className="filter-group filter-group-category">
      <legend>Category</legend>
      <div className="check-list">
        {categories.map((category) => (
          <label className="check-option" key={category.name}>
            <input type="checkbox" checked={shown.includes(category.name)} onChange={() => toggle(category.name)} />
            <span>{category.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

// a typed price, applied when the field loses focus or enter is pressed (not on every keystroke)
function PriceInput({ id, label, value, bounds, onCommit }) {
  const [draft, setDraft] = useState(null);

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

// one track with two handles (sale price, in RM), plus typed limits for precise values
function PriceRange({ bounds, min, max, onChange }) {
  const low = min ?? bounds.min;
  const high = max ?? bounds.max;
  if (bounds.max <= bounds.min) {
    return null;
  }
  const percent = (value) => ((value - bounds.min) / (bounds.max - bounds.min)) * 100 + "%";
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

// sidebar on desktop, bottom sheet on mobile (opened with the filters button)
export function FilterPanel({ filters, categories, priceBounds, onChange, onToggleCategory, onPriceChange, onClear, resultCount }) {
  const { panel, closePanel } = useUI();
  const open = panel === "filters";
  const ref = useDialog(open, closePanel);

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
        <CategoryChecks categories={categories} selected={filters.category} onToggle={onToggleCategory} />
        <PriceRange bounds={priceBounds} min={filters.min} max={filters.max} onChange={onPriceChange} />
        <Select
          id="ratingFilter"
          label="Sample rating"
          value={filters.rating}
          options={RATING_OPTIONS}
          onChange={(value) => onChange("rating", value)}
        />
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

export function SortControl({ value, onChange }) {
  return <Select id="sortSelect" label="Sort" value={value} options={SORT_OPTIONS} onChange={onChange} className="sort-box" />;
}

// removable chips for active filters, plus clear all
export function ActiveFilters({ chips, onRemove, onClearAll }) {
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

// quick category buttons above the grid, grouped under their departments
// "all" clears the list, the others switch a category on or off
export function CategoryPills({ categories, products, selected, onToggle, onClear }) {
  const names = categories.map((category) => category.name);
  const countOf = (name) => products.filter((product) => product.category === name).length;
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
            {/* a department with one category is named by that category, so it needs no label */}
            {inGroup.length > 1 && (
              <span className="pill-group-label" aria-hidden="true">
                {department.name}
              </span>
            )}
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
