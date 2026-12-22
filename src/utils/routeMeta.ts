export interface RouteMeta {
  path: string;
  title: string;
  description: string;
}

// title and search description of each app page that has a fixed path.
// the pages show these, and the build writes <path>.html with them, so github pages
// answers those links with a real page (status 200) instead of the 404.html fallback
export const ROUTE_META = {
  shop: {
    path: "/shop",
    title: "Shop all products",
    description: "Browse every Haz Store product. Filter by category, brand, price and stock, and sort by price, date or name.",
  },
  cart: {
    path: "/cart",
    title: "Your bag",
    description: "Review the products in your Haz Store bag, change quantities and see shipping before the demo checkout.",
  },
  wishlist: {
    path: "/wishlist",
    title: "Wishlist",
    description: "Products you saved for later at Haz Store.",
  },
  checkout: {
    path: "/checkout",
    title: "Checkout",
    description: "Haz Store demo checkout. No payment is taken and nothing is shipped.",
  },
  orders: {
    path: "/orders",
    title: "Demo orders",
    description: "Demo orders placed in this browser at Haz Store. Nothing was charged or shipped.",
  },
  compare: {
    path: "/compare",
    title: "Compare products",
    description: "Compare the price, specifications and stock of up to three Haz Store products.",
  },
} satisfies Record<string, RouteMeta>;

export const SITE_NAME = "Haz Store";

// the browser tab title, the same way usePageTitle builds it
export function getPageTitle(title: string) {
  return title + " | " + SITE_NAME;
}
