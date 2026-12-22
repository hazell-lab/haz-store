import type { IconName } from "./components/Icon.tsx";
import type { Department } from "./types.ts";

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
  session: "HazStore3Session",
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
    room: "#e2b443",
  },
  {
    slug: "travel",
    title: "Long flight",
    text: "Noise cancelling for the cabin, a phone for the photos, and a speaker for wherever you end up.",
    ids: [3, 13, 6],
    room: "#8fb4e8",
  },
];
// photos of wide products leave more empty space above and below, so in the window they are shown larger.
// every product then reaches just into its own name (product id: scale)
export const WINDOW_SCALE: Record<number, number> = { 2: 1.28, 7: 1.3 };

// the home page close-up: one product and three of its published specifications.
// each figure has to appear in the spec it comes from (config.test.js checks it against the catalog)
export const CLOSE_UP = {
  id: 4,
  figures: [
    { spec: "Driver", figure: "40 mm" },
    { spec: "Battery life", figure: "35 hours" },
    { spec: "Charging", figure: "5 minutes" },
  ],
};
export const RELATED_LIMIT = 4;
export const ORDER_HISTORY_LIMIT = 10;
export const COMPARE_LIMIT = 3;
// how long the server keeps an order placed without an account
export const GUEST_ORDER_DAYS = 30;

// the one demo promo code (shown openly at checkout, nothing real is discounted)
export const DEMO_PROMO = { code: "HAZDEMO10", percent: 10 };

// shop page size by screen width
export const PAGE_SIZES = { small: 8, medium: 9, large: 12 };

// where the product catalog is loaded from (a static json file, no backend)
export const CATALOG_URL = `${import.meta.env.BASE_URL}data/products.json`;

// fake delay for the demo checkout so the loading state is visible
export const DEMO_ORDER_DELAY = 900;

export const PAYMENT_METHODS: { value: string; icon: IconName }[] = [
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
// room is the wall colour on the home page, display the products that stand against it, the first one in front
// (products.json repeats the department on each category; a test keeps the two in step)
export const DEPARTMENTS: Department[] = [
  { name: "Audio", slug: "audio", categories: ["Headphones", "Earbuds", "Speakers"], room: "#ef7d4f", display: [3, 6, 1] },
  { name: "Computing", slug: "computing", categories: ["Laptops", "Tablets"], room: "#74a9e6", display: [9, 8, 10] },
  { name: "Phones & watches", slug: "phones", categories: ["Smartphones", "Smartwatches"], room: "#6fb27c", display: [11, 16, 13] },
  { name: "Desk", slug: "desk", categories: ["Keyboards", "Mice"], room: "#b7a4ec", display: [20, 17, 19] },
];

// link to the shop filtered to one department
export function departmentUrl(department: Pick<Department, "categories">) {
  return "/shop?category=" + department.categories.map(encodeURIComponent).join(",");
}
