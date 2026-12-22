# Haz Store – E-commerce Frontend

[![CI](https://github.com/hazell-lab/haz-store/actions/workflows/ci.yml/badge.svg)](https://github.com/hazell-lab/haz-store/actions/workflows/ci.yml)

Haz Store is a responsive e-commerce frontend for a demo technology shop, built as a **React + TypeScript + Vite** single page app with real routes, reusable components, custom hooks and an automated test suite. It sells twenty real products from nine brands, shown in their makers' photographs, at Malaysian prices you can check at the source.

It is a portfolio project. Prices are the list prices on each brand's Malaysian store, linked from every product page with the date they were checked. Where a brand shows no Malaysian price, the site says it is a demo price. Stock levels are made up, and the checkout is a clearly marked demo: an order sends what was bought to the shop's own server (never the name, email or address), no payment is taken and nothing is shipped.

**[🔗 Live Demo](https://hazell-lab.github.io/haz-store/)** · [Source code](https://github.com/hazell-lab/haz-store) · [Portfolio](https://hazell-lab.github.io)

![Haz Store home page: the AirPods Max 2 standing in front of their own name on a blue wall, with two more products on either side](docs/screenshot.png)

| How it compares                                                 | Shop                                                                                | Dark theme                                                  |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| ![A table comparing three laptops](docs/screenshot-product.png) | ![Shop with brand filters, categories and product photos](docs/screenshot-shop.png) | ![Product page in the dark theme](docs/screenshot-dark.png) |

| Collections                                                                         | Home page on a phone                                | Checkout on a phone                                                                       |
| ----------------------------------------------------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| ![A desk collection of a laptop, keyboard and mouse](docs/screenshot-editorial.png) | ![Home page on a phone](docs/screenshot-mobile.png) | ![Checkout on a phone with the folded order summary](docs/screenshot-checkout-mobile.png) |

## Features

**Shopping**

- Home page that opens on a room: one featured product in front of its own name, with the next ones waiting on a rail you can drag. Choosing a colour repaints the wall
- Below it, the four departments as walls that open when you point at them, the newest products, a close-up that turns while three published figures scroll past, two collections that can be added to the bag in one go, a table of where each price comes from, and recently viewed
- Shop page with search by brand, product or category, category pills grouped by department, brand and availability filters, a price track with two handles plus typed "from" and "to" limits, five sort options (including newest), a result count, removable filter chips, "clear all", an empty state and "show more" paging
- Filters live in the URL (`/shop?category=Mice,Laptops&max=3000`), so results can be shared, bookmarked and restored with the back button
- Header search with live product suggestions (keyboard friendly combobox)
- Product pages (`/product/:id`) with the maker's photos and zoom, the price and its source, colour swatches that change the photo and are kept in the link, configurations that change the price, highlights, specifications, "How it compares" (a table of the product beside others in its category; on phones it moves one product at a time), related products and recently viewed
- Each colour and configuration is its own line in the bag
- Header departments (Audio, Computing, Phones & watches, Desk) open the shop with the matching categories, and the current one is marked
- Compare up to three products side by side (`/compare`): price, brand, category, colours, stock and specifications

**Bag, wishlist and checkout**

- Slide-in bag drawer and a full bag page, with quantity limits based on stock and a free shipping progress bar (free from RM1,000, otherwise RM15). Removing a product or clearing the bag can be undone from the message that follows
- Demo checkout where the order summary folds away on phones, so the form comes first
- Wishlist page with a heart toggle on every product card and "Move all to bag" (out of stock products stay saved)
- Recently viewed products (newest first, no duplicates, last six)
- Demo checkout with a Bag → Details → Confirmation progress bar, field validation (Malaysian phone numbers, 5-digit postcodes), a loading state and a confirmation that survives a page refresh; no card or bank details are ever asked for
- One openly shown demo promo code (`HAZDEMO10`, 10% off the subtotal; free shipping is counted after the discount)
- Demo order history (`/orders`) with "Buy again"; it keeps only products, prices and the order number, never the name, email or address
- Bag, wishlist, recently viewed, comparison, demo orders and theme are saved in local storage, checked against the catalog on load and kept in sync between tabs

**Quality**

- Loading skeletons, an error state with "try again", empty states and a 404 page
- Light and dark theme (follows the system setting, choice is saved)
- Keyboard accessible throughout: focus moves to the page heading after navigation, drawers trap focus and close with Escape, labels and live regions everywhere
- Animations are turned off for users who enable "reduce motion"
- Pages other than home are code split and load on first visit
- Self-hosted variable fonts (Schibsted Grotesk, preloaded, and Literata) and WebP product photos; space is reserved while content loads, so the page does not jump
- Page titles and descriptions per route, a link preview image, `robots.txt` and a `sitemap.xml` generated from the catalog at build time
- Every product page is pre-rendered at build time with its own title, description, link preview tags and schema.org product data, so search engines and link previews see the product without running JavaScript
- A strict Content Security Policy in a meta tag: scripts, styles and fonts only load from the site itself, data only from the site and the shop's own server, and the inline theme script is allowed by its hash

## Technologies

- React 19 and React Router 7
- TypeScript in strict mode, for the app, the tests and the build config
- Vite 8
- Vitest, React Testing Library, user-event and jest-dom (jsdom), with V8 coverage
- Playwright and axe-core for browser and accessibility tests
- ESLint (with the React hooks rules) and Prettier
- GitHub Actions for continuous integration
- CSS with custom properties, grid and flexbox (no CSS framework)
- Schibsted Grotesk and Literata variable fonts, self-hosted with Fontsource, and inline SVG icons

## Getting started

You need [Node.js](https://nodejs.org/) 22.19 or newer (Wrangler needs it).

```bash
git clone https://github.com/hazell-lab/haz-store.git
```

```bash
cd haz-store
```

```bash
npm install
```

| Command                 | What it does                                            |
| ----------------------- | ------------------------------------------------------- |
| `npm run dev`           | Start the dev server at http://localhost:5173           |
| `npm run build`         | Build the production site into `dist/`                  |
| `npm run preview`       | Serve the production build at http://localhost:4173     |
| `npm run server`        | Run the shop's server and database on this computer     |
| `npm run server:deploy` | Update the live database and deploy the server          |
| `npm test`              | Run the unit and DOM tests once                         |
| `npm run test:watch`    | Run them in watch mode                                  |
| `npm run test:coverage` | Run them with a coverage report (`coverage/index.html`) |
| `npm run test:e2e`      | Build the site and run the Playwright browser tests     |
| `npm run lint`          | Check the code with ESLint                              |
| `npm run typecheck`     | Check the types with TypeScript                         |
| `npm run format`        | Format every file with Prettier                         |
| `npm run check`         | Lint, types, format check, unit tests and build         |

On Windows PowerShell 5.1, run commands one at a time (`&&` is not supported there). `npm run check` works everywhere, because npm runs its steps itself.

The browser tests use your installed Google Chrome. Without Chrome, download Playwright's own browser once:

```bash
npx playwright install chromium
```

`.gitattributes` keeps every file on LF line endings, also on Windows. The security policy pins the hash of the inline theme script in `index.html`, and a CRLF checkout would change that hash and block the script.

## Environment variables

None are required, and there are no API keys or secrets. Products are loaded from the static file `public/data/products.json`.

`VITE_API_URL` is the address of the shop's server (`server/`, a Cloudflare Worker with a D1 database), which keeps the live stock, places the demo orders and holds the optional accounts. An account is a passkey and its orders: no name, email or password is stored. Without a server the shop works on its own: catalog stock, no accounts, and orders saved only in the browser. To try both together, run `npm run server` and start the shop with `VITE_API_URL=http://localhost:8787`.

## Project structure

```
haz-store/
├── index.html                 # vite entry (theme script, csp, meta tags, root element)
├── public/
│   ├── og-image.jpg           # link preview image
│   ├── assets/products/       # product photos (webp)
│   ├── icons/                 # icons for the installed app
│   └── data/products.json     # the product catalog
├── src/
│   ├── main.tsx               # renders the app
│   ├── App.tsx                # providers and routes
│   ├── config.ts              # store rules (shipping, limits, storage keys)
│   ├── types.ts               # the shapes of products, bag, orders and filters
│   ├── components/            # header, footer, cards, drawer, filters, forms...
│   ├── context/               # catalog, store (bag/wishlist/recent), toasts, ui
│   ├── hooks/                 # useCart, useWishlist, useRecentlyViewed,
│   │                          # useProductFilters, useLocalStorage, useDialog...
│   ├── pages/                 # home, shop, product, bag, wishlist, checkout,
│   │                          # compare, demo orders, 404
│   ├── services/              # loads and checks the catalog json
│   ├── styles/                # design tokens and styles, split by area
│   ├── utils/                 # pricing, filters, cart maths, orders, validation,
│   │                          # product seo (meta tags and schema.org data)
│   └── test/                  # test setup and helpers
├── worker/sw.ts               # service worker, keeps the shop working offline
├── e2e/                       # playwright browser and accessibility tests
├── .github/workflows/
│   ├── ci.yml                 # lint, tests, build and browser tests on every push
│   └── pages.yml              # publishes the site to github pages
├── docs/                      # screenshots (docs/before: the previous design)
├── .gitattributes             # lf line endings on every os
├── eslint.config.js
├── playwright.config.ts
├── tsconfig.json              # strict typescript
└── vite.config.ts             # build, tests, sitemap, robots.txt, 404 page,
                               # pre-rendered product pages, font preload, app manifest
                               # and the service worker's file list
```

Business rules (prices, filters, cart totals, validation) are plain functions in `src/utils`, so they are easy to test and reuse. Components stay small and get their data from hooks.

## Tests

`npm test` runs 206 tests in 28 files (about 90% of lines covered):

- unit tests for pricing and price formatting, search, filters and sorting, URL filter parsing, cart maths with colours and configurations, saved data cleaning, order history, room colours and their contrast, the shop wall, form validation, the catalog loader, product meta tags and schema.org data, and the security policy (every inline script's hash is allowed)
- DOM tests that render the whole app and use it like a person would: browsing and filtering, adding to the bag, the product page, compare, the wishlist, the demo checkout, order history, loading and error states and the 404 page

`npm run test:e2e` runs 82 Playwright tests against the production build: 73 on a desktop and a phone screen, and 9 with the shop's server and database running locally (155 runs, 6 of them skipped because they only apply to one screen size):

- every page opens directly from its link without console errors, robots.txt and the sitemap are served, and no page scrolls sideways
- the home page rail (dragging, choosing, every name fitting the wall from 320px up), filters, chips, header search, the mobile filter sheet, the bag drawer, stock limits, choosing a colour, the product gallery, the comparison on a phone, saving across reloads, the wishlist, the demo checkout and order history
- axe-core finds no WCAG 2.1 A/AA or best practice problems on 10 pages, in light and dark themes

## Continuous integration

`.github/workflows/ci.yml` runs on every push to `main` and on pull requests: ESLint, the TypeScript check, the Prettier check, unit tests with coverage, the production build, and the Playwright tests in Chromium. The coverage report is kept as a download on each run, and so is the Playwright report when a browser test fails.

## Deployment

The live shop is at [hazell-lab.github.io/haz-store](https://hazell-lab.github.io/haz-store/). `.github/workflows/pages.yml` builds and publishes it on every push to `main` (repository settings > Pages > Source must be **GitHub Actions**).

The same workflow first deploys the shop's server to Cloudflare, because the server has its own copy of the products and refuses an order with another price. It needs the repository secret `CLOUDFLARE_API_TOKEN` (a token that may edit Workers scripts and D1) and the variable `CLOUDFLARE_ACCOUNT_ID`. Without the secret, the workflow warns and only publishes the website. `npm run server:deploy` does the same by hand, after `npx wrangler login`.

The build reads three optional environment variables:

- `BASE_PATH`: the folder the app is served from. The Pages workflow sets `/haz-store/`; it defaults to `/` for local development, tests and other hosts. The router, product images, the font preload and robots.txt all follow it.
- `SITE_URL`: the public address used in link previews, the sitemap and robots.txt. Defaults to the GitHub Pages address.
- `VITE_API_URL`: the address of the shop's server. The Pages workflow takes it from the repository variable `API_URL`.

GitHub Pages has no rewrites, so the build writes a real file for every page: `shop.html`, `cart.html`, `wishlist.html`, `checkout.html`, `orders.html`, `compare.html` and one per product, each with its own title and description, so direct links answer with status 200. Any other path gets `404.html`, a copy of the app that shows the not-found page. Pages also cannot send custom HTTP headers, so the Content Security Policy is a meta tag in `index.html`, and protections that only work as headers (such as blocking the site from being framed) are not available.

## Lighthouse

Measured on the live site on 23 December 2026, with the shop's server connected, with Lighthouse 13.9.1, using its simulated phone and desktop settings. Each performance score is the middle of three runs.

| Page                    | Performance (phone) | Performance (desktop) | Accessibility | Best practices | SEO |
| ----------------------- | ------------------- | --------------------- | ------------- | -------------- | --- |
| Home                    | 97                  | 100                   | 100           | 100            | 100 |
| Shop                    | 96                  | 100                   | 100           | 100            | 100 |
| Product (AirPods Max 2) | 97                  | 100                   | 100           | 100            | 100 |
| Checkout (empty bag)    | 100                 | 100                   | 100           | 100            | 100 |

Accessibility, best practices and SEO scored the same on both. On the phone setting, single runs scored between 87 and 100. Scores vary with the device and connection, and the accessibility score only covers what can be checked automatically.

## Adding products

Add an object to the `products` array in `public/data/products.json`:

```json
{
  "id": 21,
  "name": "Example Speaker",
  "brand": "Example",
  "category": "Speakers",
  "price": 299,
  "discount": 0,
  "stock": 20,
  "added": "2026-12-11",
  "featured": false,
  "description": "A short description of the speaker.",
  "highlights": ["One thing worth knowing"],
  "image": "/assets/products/example-speaker.webp",
  "imageAlt": "Example Speaker, front view",
  "colours": [{ "name": "Black", "swatch": "#161616", "room": "#4f8fe0", "image": "/assets/products/example-speaker.webp" }],
  "options": [],
  "specs": { "Battery life": "Up to 12 hours" },
  "source": { "store": "Example Malaysia", "url": "https://example.com", "checked": "2026-12-11", "demo": false }
}
```

- `id` must be unique and `category` must match a name in `categories` (each category belongs to a department)
- `options` are configurations with their own price (`{ "label", "price" }`); the lowest one is shown as the "from" price
- `room` is the wall colour behind that colourway, as `#rrggbb`; without one a neutral grey is used
- `source` says where the price was checked; set `demo` to `true` when the brand shows no Malaysian price
- `featured: true` puts the product in the home page window (the photo needs a transparent background)
- Entries with missing required fields are skipped instead of breaking the page

## Design: the showroom

A white gallery with coloured rooms. In the shop every product stands on the same quiet aluminium field; when you walk up to one, on the home page, on its own page or by pointing at its card, the wall behind it takes the colour of the product.

**Rooms.** Every colourway in `products.json` names its own wall colour (`room`). `src/utils/rooms.ts` decides whether the large name on it is white or graphite, and a test checks that graphite text has at least 4.5:1 contrast on every room and the large name at least 3:1.

**Motion.** Nothing plays by itself: products move when you drag, choose, point or scroll. All of it is CSS transitions and a CSS scroll timeline, with no animation library, and it is switched off by "reduce motion".

**Colour.** Five named colours, in `src/styles/tokens.css`:

| Name      | Hex       | Used for                                     |
| --------- | --------- | -------------------------------------------- |
| Gallery   | `#FFFFFF` | page background                              |
| Aluminium | `#EFEFED` | the field every product stands on            |
| Graphite  | `#161616` | text, buttons, badges and the footer         |
| Slate     | `#5F5F5B` | secondary text                               |
| Oxblood   | `#8A1C2B` | what is selected, focus and the current page |

There is one accent and it only ever means "this one", so buttons are graphite. There is a separate dark theme.

**Type.** Schibsted Grotesk for names, headings and the interface, set large and tight. Literata for the sentences you read: descriptions, collections and the note about prices.

**Honesty.** No ratings, discounts or reviews are invented. Prices without a Malaysian listing are marked as demo prices, stock is described as made up, and the checkout says it is a demo.

### Before and after

| Before                                                       | After                                                |
| ------------------------------------------------------------ | ---------------------------------------------------- |
| ![Previous home page](docs/before/screenshot.png)            | ![New home page](docs/screenshot.png)                |
| ![Previous product page](docs/before/screenshot-product.png) | ![New comparison table](docs/screenshot-product.png) |

### Limitations

- Prices were checked on the date shown on each product page and will go out of date.
- Stock levels are made up.
- There is no payment provider, nothing is charged or shipped. Without an account, the order history is only shown in the browser that placed the orders.
- An account cannot be opened again when its passkey is lost.

### Product names and photographs

Product names, photographs and trademarks belong to their makers. They are used here only to demonstrate a store interface; this project is not affiliated with or endorsed by any of those brands, and the MIT licence covers the code only.

## Future improvements

- A real payment provider (in its test mode first)
- A way to re-check list prices automatically

## Author

Built by **Hazim Aqil**, Software Engineering student at the German-Malaysian Institute (GMI).

- Portfolio: [hazell-lab.github.io](https://hazell-lab.github.io)
- GitHub: [@hazell-lab](https://github.com/hazell-lab)
- LinkedIn: [mdhazimaqil](https://www.linkedin.com/in/mdhazimaqil/)
