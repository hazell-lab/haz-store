import type { Availability, FilterChip, Filters, Product, SortKey } from "../types.ts";
import { getSalePrice } from "./pricing.ts";

type PriceRange = Pick<Filters, "min" | "max">;

interface SelectOption<T extends string> {
  value: T;
  label: string;
}

// default value of every shop filter
export const DEFAULT_FILTERS: Filters = {
  q: "",
  category: [],
  min: null,
  max: null,
  brand: [],
  availability: "all",
  sort: "featured",
};

// step of the price sliders, in RM
export const PRICE_STEP = 50;

// old links used fixed price ranges, they still open the same results
const LEGACY_PRICE_RANGES: Record<string, PriceRange> = {
  under100: { min: null, max: 100 },
  "100-300": { min: 100, max: 300 },
  "300-1000": { min: 300, max: 1000 },
  above1000: { min: 1000, max: null },
};

export const AVAILABILITY_OPTIONS: SelectOption<Availability>[] = [
  { value: "all", label: "All" },
  { value: "in-stock", label: "In stock" },
  { value: "out-of-stock", label: "Out of stock" },
];

export const SORT_OPTIONS: SelectOption<SortKey>[] = [
  { value: "featured", label: "Featured" },
  { value: "price-low", label: "Price: low to high" },
  { value: "price-high", label: "Price: high to low" },
  { value: "newest", label: "Newest" },
  { value: "name", label: "Name: A-Z" },
];

// the option a url value names, or the fallback when it is missing or unknown
function readOption<T extends string>(options: SelectOption<T>[], value: string | null, fallback: T): T {
  return options.find((option) => option.value === value)?.value ?? fallback;
}

function labelOf<T extends string>(options: SelectOption<T>[], value: T) {
  const option = options.find((item) => item.value === value);
  return option ? option.label : value;
}

// lowest and highest sale price, rounded out to the slider step
export function getPriceBounds(products: Product[]) {
  if (products.length === 0) {
    return { min: 0, max: 0 };
  }
  const prices = products.map(getSalePrice);
  return {
    min: Math.floor(Math.min(...prices) / PRICE_STEP) * PRICE_STEP,
    max: Math.ceil(Math.max(...prices) / PRICE_STEP) * PRICE_STEP,
  };
}

function readPrice(value: string | null) {
  if (value === null || value.trim() === "") {
    return null;
  }
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.round(number) : null;
}

// a comma separated list, keeping only allowed values, without duplicates
function readList(value: string | null, allowed: string[]) {
  return (value || "").split(",").filter((name, index, list) => allowed.includes(name) && list.indexOf(name) === index);
}

// read filters from the url, ignoring values that are not allowed
export function parseFilters(searchParams: URLSearchParams, categoryNames: string[], brandNames: string[] = []): Filters {
  // several categories are separated by commas, unknown ones are dropped
  const category = readList(searchParams.get("category"), categoryNames);
  const brand = readList(searchParams.get("brand"), brandNames);

  let min = readPrice(searchParams.get("min"));
  let max = readPrice(searchParams.get("max"));
  const legacy = LEGACY_PRICE_RANGES[searchParams.get("price") ?? ""];
  if (legacy && min === null && max === null) {
    ({ min, max } = legacy);
  }
  if (min !== null && max !== null && min > max) {
    [min, max] = [max, min];
  }

  return {
    q: (searchParams.get("q") || "").slice(0, 80),
    category,
    min,
    max,
    brand,
    availability: readOption(AVAILABILITY_OPTIONS, searchParams.get("availability"), DEFAULT_FILTERS.availability),
    sort: readOption(SORT_OPTIONS, searchParams.get("sort"), DEFAULT_FILTERS.sort),
  };
}

// only keep non default values in the url
export function filtersToParams(filters: Filters) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.category.length > 0) params.set("category", filters.category.join(","));
  if (filters.min !== null) params.set("min", String(filters.min));
  if (filters.max !== null) params.set("max", String(filters.max));
  if (filters.brand.length > 0) params.set("brand", filters.brand.join(","));
  (["availability", "sort"] as const).forEach((key) => {
    if (filters[key] !== DEFAULT_FILTERS[key]) {
      params.set(key, filters[key]);
    }
  });
  return params;
}

// label for the price chip, e.g. "RM100 - RM300", "From RM100", "Up to RM300"
export function getPriceLabel(min: number | null, max: number | null) {
  if (min !== null && max !== null) return "RM" + min + " - RM" + max;
  if (min !== null) return "From RM" + min;
  if (max !== null) return "Up to RM" + max;
  return "Any price";
}

// the words a product can be found by: brand, name and category
function searchText(product: Product) {
  return (product.brand + " " + product.name + " " + product.category).toLowerCase();
}

// search by brand, name or category; every word must match (case does not matter)
export function searchProducts(list: Product[], query: string) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return list;
  }
  return list.filter((product) => words.every((word) => searchText(product).includes(word)));
}

// brands in the catalog, a to z
export function getBrands(products: Product[]) {
  return [...new Set(products.map((product) => product.brand))].sort((a, b) => a.localeCompare(b));
}

// price limits use the sale price and include the limit itself
function matchesPrice(product: Product, min: number | null, max: number | null) {
  const price = getSalePrice(product);
  return (min === null || price >= min) && (max === null || price <= max);
}

// category, brand, price and stock filters all combine
function filterProducts(list: Product[], filters: Filters) {
  return list.filter((product) => {
    if (filters.category.length > 0 && !filters.category.includes(product.category)) {
      return false;
    }
    if (!matchesPrice(product, filters.min, filters.max)) {
      return false;
    }
    if (filters.brand.length > 0 && !filters.brand.includes(product.brand)) {
      return false;
    }
    if (filters.availability === "in-stock" && product.stock === 0) {
      return false;
    }
    if (filters.availability === "out-of-stock" && product.stock > 0) {
      return false;
    }
    return true;
  });
}

export function sortProducts(list: Product[], sort: SortKey) {
  const sorted = [...list];
  switch (sort) {
    case "price-low":
      return sorted.sort((a, b) => getSalePrice(a) - getSalePrice(b));
    case "price-high":
      return sorted.sort((a, b) => getSalePrice(b) - getSalePrice(a));
    case "newest":
      return sorted.sort((a, b) => Date.parse(b.added) - Date.parse(a.added) || a.id - b.id);
    case "name":
      return sorted.sort((a, b) => a.name.localeCompare(b.name));
    default:
      // featured first, then by id
      return sorted.sort((a, b) => Number(b.featured) - Number(a.featured) || a.id - b.id);
  }
}

// search, filter and sort in one go
export function getShopResults(products: Product[], filters: Filters) {
  return sortProducts(filterProducts(searchProducts(products, filters.q), filters), filters.sort);
}

// the filters left after removing one chip
export function removeChipFilter(filters: Filters, key: string): Filters {
  const [group, name] = key.split(":");
  if (name !== undefined && (group === "category" || group === "brand")) {
    return { ...filters, [group]: filters[group].filter((item) => item !== name) };
  }
  if (key === "price") {
    return { ...filters, min: null, max: null };
  }
  return { ...filters, [key]: DEFAULT_FILTERS[key as keyof Filters] };
}

// removable chips for every active filter (sort is not a filter)
export function getActiveFilterChips(filters: Filters) {
  const chips: FilterChip[] = [];
  if (filters.q.trim() !== "") {
    chips.push({ key: "q", label: "“" + filters.q.trim() + "”" });
  }
  // one chip per category, so each can be removed on its own
  filters.category.forEach((name) => {
    chips.push({ key: "category:" + name, label: name });
  });
  if (filters.min !== null || filters.max !== null) {
    chips.push({ key: "price", label: getPriceLabel(filters.min, filters.max) });
  }
  filters.brand.forEach((name) => {
    chips.push({ key: "brand:" + name, label: name });
  });
  if (filters.availability !== "all") {
    chips.push({ key: "availability", label: labelOf(AVAILABILITY_OPTIONS, filters.availability) });
  }
  return chips;
}

// quick suggestions for the header search, names that start with the term come first
export function getSearchSuggestions(products: Product[], query: string, limit = 6) {
  const term = query.trim().toLowerCase();
  if (term === "") {
    return [];
  }
  const startsWith = (product: Product) =>
    Number(product.name.toLowerCase().startsWith(term) || product.brand.toLowerCase().startsWith(term));
  return [...searchProducts(products, term)].sort((a, b) => startsWith(b) - startsWith(a) || a.id - b.id).slice(0, limit);
}
