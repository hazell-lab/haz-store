// store rules and limits (kept the same as the original vanilla version)
export const STORAGE_KEYS = {
  cart: "HazStoreCart",
  wishlist: "HazStoreWishlist",
  recent: "HazStoreRecent",
  theme: "HazStoreTheme",
  // session storage: the last demo order, so a refresh keeps the confirmation
  lastOrder: "HazStoreLastOrder",
  orders: "HazStoreOrders",
  compare: "HazStoreCompare",
};

export const SHIPPING_FEE = 10;
export const FREE_SHIPPING_LIMIT = 300;
export const RECENT_LIMIT = 6;
export const FEATURED_LIMIT = 5;
export const DEALS_LIMIT = 4;
export const SPOTLIGHT_LIMIT = 3;
// the three products in the desk editorial on the home page (missing ids are skipped)
export const DESK_EDIT_IDS = [4, 10, 13];
export const RELATED_LIMIT = 4;
export const ORDER_HISTORY_LIMIT = 10;
export const COMPARE_LIMIT = 3;

// the one demo promo code (shown openly at checkout, nothing real is discounted)
export const DEMO_PROMO = { code: "HAZDEMO10", percent: 10 };

// shop page size by screen width
export const PAGE_SIZES = { small: 8, medium: 9, large: 12 };

// where the product catalog is loaded from (a static json file, no backend)
export const CATALOG_URL = `${import.meta.env.BASE_URL}data/products.json`;

// fake delay for the demo checkout so the loading state is visible
export const DEMO_ORDER_DELAY = 900;

export const PAYMENT_METHODS = [
  { value: "Credit/debit card", icon: "card" },
  { value: "Online banking", icon: "bank" },
  { value: "Cash on delivery", icon: "cash" },
];

export const MALAYSIAN_STATES = [
  "Johor",
  "Kedah",
  "Kelantan",
  "Kuala Lumpur",
  "Labuan",
  "Melaka",
  "Negeri Sembilan",
  "Pahang",
  "Penang",
  "Perak",
  "Perlis",
  "Putrajaya",
  "Sabah",
  "Sarawak",
  "Selangor",
  "Terengganu",
];

// four departments group the seven categories, used the same way in the header, home, shop and footer
// (products.json repeats the department on each category; a test keeps the two in step)
export const DEPARTMENTS = [
  { name: "Audio", slug: "audio", categories: ["Headphones"] },
  { name: "Computing", slug: "computing", categories: ["Laptops"] },
  { name: "Phones & watches", slug: "phones", categories: ["Smartphones", "Smartwatches"] },
  { name: "Desk", slug: "desk", categories: ["Keyboards", "Mice", "Accessories"] },
];

// the department a category belongs to, as a short name the plates use for their tint
export function departmentSlug(category) {
  return DEPARTMENTS.find((department) => department.categories.includes(category))?.slug;
}

// link to the shop filtered to one department
export function departmentUrl(department) {
  return "/shop?category=" + department.categories.map(encodeURIComponent).join(",");
}
