// store rules and limits (kept the same as the original vanilla version)
export const STORAGE_KEYS = {
  // version 3: the catalog moved to real products, so saved ids from the old one are not reused
  cart: "HazStore3Cart",
  wishlist: "HazStore3Wishlist",
  recent: "HazStore3Recent",
  theme: "HazStoreTheme",
  // session storage: the last demo order, so a refresh keeps the confirmation
  lastOrder: "HazStore3LastOrder",
  orders: "HazStore3Orders",
  compare: "HazStore3Compare",
};

export const SHIPPING_FEE = 15;
export const FREE_SHIPPING_LIMIT = 1000;
export const RECENT_LIMIT = 6;
export const NEW_IN_LIMIT = 5;
// the home page collections: products picked by id (missing ids are skipped)
export const COLLECTIONS = [
  {
    slug: "desk",
    title: "A quiet desk",
    text: "A fanless laptop, a keyboard that lights up as your hands arrive, and a mouse with a haptic thumb panel.",
    ids: [7, 18, 17],
  },
  {
    slug: "travel",
    title: "Long flight",
    text: "Noise cancelling for the cabin, a phone for the photos, and a speaker for wherever you end up.",
    ids: [3, 13, 6],
  },
];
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

// four departments group the nine categories, used the same way in the header, home, shop and footer
// (products.json repeats the department on each category; a test keeps the two in step)
export const DEPARTMENTS = [
  { name: "Audio", slug: "audio", categories: ["Headphones", "Earbuds", "Speakers"] },
  { name: "Computing", slug: "computing", categories: ["Laptops", "Tablets"] },
  { name: "Phones & watches", slug: "phones", categories: ["Smartphones", "Smartwatches"] },
  { name: "Desk", slug: "desk", categories: ["Keyboards", "Mice"] },
];

// link to the shop filtered to one department
export function departmentUrl(department) {
  return "/shop?category=" + department.categories.map(encodeURIComponent).join(",");
}
