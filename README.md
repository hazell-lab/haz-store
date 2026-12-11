# Haz Store – E-commerce Frontend

[![CI](https://github.com/hazell-lab/haz-store/actions/workflows/ci.yml/badge.svg)](https://github.com/hazell-lab/haz-store/actions/workflows/ci.yml)

Haz Store is a responsive e-commerce frontend for a fictional technology shop, built as a **React + Vite** single page app with real routes, reusable components, custom hooks and an automated test suite. Version 3, "The long test", gives it an editorial voice: every product has a one-line verdict and notes on what it is like after a week, a month and a year, and every product is shown as an original labelled drawing.

It is a portfolio project. The products, brands, prices, stock, ratings and long-test notes are all sample content written for this demo and are labelled as such on the site. The checkout is a clearly marked demo: no order is sent anywhere, no payment is taken and nothing is shipped.

**[🔗 Live Demo](https://hazell-lab.github.io/haz-store/)** · [Source code](https://github.com/hazell-lab/haz-store) · [Portfolio](https://hazell-lab.github.io)

![Haz Store home page: the headline Technology, edited runs across the bench like a masthead, with a labelled drawing of the Nova Wireless Headphones standing in front of it and its file on a tag](docs/screenshot.png)

| How it compares                                                                                 | Shop                                                                              | Dark theme                                                  |
| ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| ![A laptop's product page comparing it with the other two laptops](docs/screenshot-product.png) | ![Shop with the price range, filters and product cards](docs/screenshot-shop.png) | ![Product page in the dark theme](docs/screenshot-dark.png) |

| Editor's picks                                                                              | Home page on a phone                                | Checkout on a phone                                                                       |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| ![Editor's picks: one pick told in full, three told briefly](docs/screenshot-editorial.png) | ![Home page on a phone](docs/screenshot-mobile.png) | ![Checkout on a phone with the folded order summary](docs/screenshot-checkout-mobile.png) |

## Features

**Shopping**

- Home page, each section laid out for its job: a cover on the test bench (the headline runs across it as a masthead sized to the bench's width, the product on test stands in front of the type, cut out by a thin outline, and its file hangs on the right as a tag; pick one of three products and its drawing labels its own features), the four departments, editor's picks (one pick told in full with the first stage of its long test and an add to bag button, three told briefly), a desk spread written as a short piece, current offers as a price list on a dark band (the saving leads each line, so an offer never looks like a recommendation), how the long test works as a three-stage timeline with a plain note on what is real, and recently viewed
- Shop page with search (with its own clear button), category pills grouped by department, one price track with two handles plus typed "from" and "to" limits, rating and availability filters that all combine, five sort options, a result count, removable filter chips, "clear all", an empty state and "show more" paging
- Filters live in the URL (`/shop?category=Mice,Laptops&max=300`), so results can be shared, bookmarked and restored with the back button; old links with fixed price ranges still work
- Header search with live product suggestions (keyboard friendly combobox)
- Product pages (`/product/:id`) built around the drawing: labelled features you can hide, a close-up, a second angle where shape or thickness matters (laptops closed, keyboards and mice from the side, the vertical mouse from the front, the watch from the side) and zoom, then the verdict, price, stock, quantity, add to bag, wishlist and comparison. Below sit "The long test" as a spread (the verdict as a pull quote, the close-up with the features worth checking, and the journal: first week, first month, long term), the specifications, "How it compares" (a table of the product beside the others in its category, with only the specification rows they share; on phones the columns snap one product at a time, a line says which products are in view, previous and next buttons move one product, a fade shows there is more and the row names stay pinned), related products (same category, then same department) and recently viewed. On phones a buy bar appears once the main button scrolls away
- Header departments (Audio, Computing, Phones & watches, Desk) open the shop with the matching categories, and the current one is marked
- Compare up to three products side by side (`/compare`): price, discount, rating, stock, category and description

**Bag, wishlist and checkout**

- Slide-in bag drawer and a full bag page, with quantity limits based on stock and a free shipping progress bar (free from RM300, otherwise RM10). Removing a product or clearing the bag can be undone from the message that follows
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
- Self-hosted variable fonts (Schibsted Grotesk, preloaded, and Literata) and SVG product drawings; space is reserved while content loads, so the page does not jump
- Page titles and descriptions per route, a link preview image, `robots.txt` and a `sitemap.xml` generated from the catalog at build time
- Every product page is pre-rendered at build time with its own title, description, link preview tags and schema.org product data, so search engines and link previews see the product without running JavaScript
- A strict Content Security Policy in a meta tag: scripts, styles, fonts and data only load from the site itself, and the inline theme script is allowed by its hash

## Technologies

- React 19 and React Router 7
- Vite 8
- Vitest, React Testing Library, user-event and jest-dom (jsdom), with V8 coverage
- Playwright and axe-core for browser and accessibility tests
- ESLint (with the React hooks rules) and Prettier
- GitHub Actions for continuous integration
- CSS with custom properties, grid and flexbox (no CSS framework)
- Schibsted Grotesk and Literata variable fonts, self-hosted with Fontsource, and inline SVG icons

## Getting started

You need [Node.js](https://nodejs.org/) 22.12 or newer (Vitest needs it; Vite alone runs on 20.19+).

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
| `npm test`              | Run the unit and DOM tests once                         |
| `npm run test:watch`    | Run them in watch mode                                  |
| `npm run test:coverage` | Run them with a coverage report (`coverage/index.html`) |
| `npm run test:e2e`      | Build the site and run the Playwright browser tests     |
| `npm run lint`          | Check the code with ESLint                              |
| `npm run format`        | Format every file with Prettier                         |
| `npm run check`         | Lint, format check, unit tests and build (what CI runs) |
| `npm run draw:products` | Redraw the product drawings and link preview images     |

On Windows PowerShell 5.1, run commands one at a time (`&&` is not supported there). `npm run check` works everywhere, because npm runs its steps itself.

The browser tests use your installed Google Chrome. Without Chrome, download Playwright's own browser once:

```bash
npx playwright install chromium
```

`.gitattributes` keeps every file on LF line endings, also on Windows. The security policy pins the hash of the inline theme script in `index.html`, and a CRLF checkout would change that hash and block the script.

## Environment variables

None. The app has no backend, API keys or secrets. Products are loaded from the static file `public/data/products.json`.

## Project structure

```
haz-store/
├── index.html                 # vite entry (theme script, csp, meta tags, root element)
├── public/
│   ├── og-image.jpg           # link preview image
│   ├── assets/products/       # product drawings (svg) and link preview images (png)
│   └── data/products.json     # the product catalog
├── src/
│   ├── main.jsx               # renders the app
│   ├── App.jsx                # providers and routes
│   ├── config.js              # store rules (shipping, limits, storage keys)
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
├── e2e/                       # playwright browser and accessibility tests
├── scripts/                   # draw-products.mjs and the drawing kit it uses
├── .github/workflows/
│   ├── ci.yml                 # lint, tests, build and browser tests on every push
│   └── pages.yml              # publishes the site to github pages
├── docs/                      # screenshots (docs/before: the previous design)
├── .gitattributes             # lf line endings on every os
├── eslint.config.js
├── playwright.config.js
└── vite.config.js             # build, tests, sitemap, robots.txt, 404 page,
                               # pre-rendered product pages and font preload
```

Business rules (prices, filters, cart totals, validation) are plain functions in `src/utils`, so they are easy to test and reuse. Components stay small and get their data from hooks.

## Tests

`npm test` runs 125 tests in 18 files (about 90% of lines covered):

- unit tests for pricing, price formatting, search, every filter and sort, URL filter parsing (including old links), cart maths, the promo discount, adding several products at once, saved data cleaning, order history, recently viewed order, form validation, the catalog loader (including cleaning product specs), product meta tags and schema.org data, that every product has its drawing, close-up, link preview image, verdict and three long-test notes, related products widening from category to department, and the security policy (every inline script's hash is allowed)
- DOM tests that render the whole app and use it like a person would: filtering and clearing, search suggestions, adding to the bag, quantity and stock limits, undoing a removal or a cleared bag, typed price limits, the search clear button, wishlist and "move all", compare, product pages and their specifications, the department links in the header, the desk edit, the editor's picks (adding the lead pick), the offers list and the long test timeline, the product comparison table, the long test spread, each view of the drawing by name, the empty bag's suggestions, the demo checkout (progress steps, errors, promo code, loading, confirmation, keeping it after a refresh), order history and "buy again", loading and error states, the mobile menu and the 404 page

`npm run test:e2e` runs 48 Playwright tests against the production build, on a desktop and a phone screen (96 runs; two phone-only tests are skipped on desktop and one desktop-only test on the phone):

- every page opens directly from its link without console errors and is served as its own file with its own title, robots.txt and the sitemap are served, no page scrolls sideways
- filters, chips, the back button, "show more", header search, the mobile filter sheet, the bag drawer (totals, focus trap, Escape), stock limits, the second angle in the product gallery, stepping through the comparison on a phone, saving across reloads, the wishlist, the demo checkout and order history
- axe-core finds no WCAG 2.1 A/AA or best practice problems on 10 pages, in light and dark themes

## Continuous integration

`.github/workflows/ci.yml` runs on every push to `main` and on pull requests: ESLint, the Prettier check, unit tests with coverage, the production build, and the Playwright tests in Chromium. The coverage report is kept as a download on each run, and so is the Playwright report when a browser test fails.

## Deployment (GitHub Pages)

The live shop is at [hazell-lab.github.io/haz-store](https://hazell-lab.github.io/haz-store/). `.github/workflows/pages.yml` builds and publishes it on every push to `main` (repository settings > Pages > Source must be **GitHub Actions**).

The build reads two optional environment variables:

- `BASE_PATH`: the folder the app is served from. The Pages workflow sets `/haz-store/`; it defaults to `/` for local development, tests and other hosts. The router, product images, the font preload and robots.txt all follow it.
- `SITE_URL`: the public address used in link previews, the sitemap and robots.txt. Defaults to the GitHub Pages address.

GitHub Pages has no rewrites, so the build writes a real file for every page: `shop.html`, `cart.html`, `wishlist.html`, `checkout.html`, `orders.html`, `compare.html` and one per product, each with its own title and description, so direct links answer with status 200. Any other path gets `404.html`, a copy of the app that shows the not-found page. Pages also cannot send custom HTTP headers, so the Content Security Policy is a meta tag in `index.html`, and protections that only work as headers (such as blocking the site from being framed) are not available.

## Lighthouse

Run on the live GitHub Pages site on 10 December 2026, on the previous (version 2.1) design, Lighthouse 13.8:

| Page    | Mobile (perf / a11y / best practices / SEO) | Desktop               |
| ------- | ------------------------------------------- | --------------------- |
| Home    | 98 / 100 / 100 / 100                        | 100 / 100 / 100 / 100 |
| Shop    | 99 / 100 / 100 / 100                        | 100 / 100 / 100 / 100 |
| Product | 99 / 100 / 100 / 100                        | 100 / 100 / 100 / 100 |

The bag and checkout pages score lower on SEO on purpose: `robots.txt` keeps them out of search results. Performance can move a point or two between runs because of network conditions.

## Adding products

Add an object to the `products` array in `public/data/products.json`:

```json
{
  "id": 21,
  "name": "Nova Speaker Mini",
  "category": "Accessories",
  "price": 119,
  "discount": 0,
  "rating": 4.3,
  "stock": 20,
  "image": "/assets/products/product-21.svg",
  "imageAlt": "Drawing of the Nova Speaker Mini",
  "verdict": "A small speaker that is louder than it looks.",
  "notes": [
    { "when": "First week", "text": "..." },
    { "when": "First month", "text": "..." },
    { "when": "Long term", "text": "..." }
  ],
  "callouts": [{ "x": 40, "y": 55, "label": "Fabric grille" }],
  "description": "Small Bluetooth speaker with deep bass.",
  "featured": false,
  "specs": { "Battery life": "Up to 12 hours", "Connection": "Bluetooth 5.3", "Weight": "310 g" }
}
```

- `id` must be unique and `category` must match a name in `categories` (each category belongs to a department)
- `discount` is a percentage; the sale price is calculated
- `featured: true` puts the product in the editor's picks and the hero
- `verdict`, `notes`, `callouts`, `gallery` and `shareImage` are optional; `callouts` are percentages across and down the drawing
- `specs` is optional: text label and value pairs shown in the product page's specifications table (anything else is dropped)
- Entries with missing fields are skipped instead of breaking the page; a missing image shows a placeholder
- Add a drawing for it in `scripts/illustrations/products.mjs` and run `npm run draw:products`, or point `image` at any SVG, PNG, JPG or WebP you have the rights to use

## Design: "The long test"

Version 3 is built around one idea: most product pages describe the first day, so this store describes the year after. Each product gets a one-line verdict and three short notes (first week, first month, long term). The design is there to make that writing easy to read and honest about what it is.

**Colour.** Six named colours, all in `src/styles/tokens.css`:

| Name      | Hex       | Used for                                                          |
| --------- | --------- | ----------------------------------------------------------------- |
| Porcelain | `#F4F4F0` | page background                                                   |
| Bench     | `#E2E5E3` | the plates the drawings sit on, tinted by department              |
| Inkwell   | `#1B2130` | text, buttons, badges and counts, the announcement bar and footer |
| Graphite  | `#4B525D` | secondary text (7.1:1 on Porcelain)                               |
| Cobalt    | `#2340D9` | finding your way: links, focus and what is selected (6.8:1)       |
| Marker    | `#F2DE4B` | verdicts only, so the yellow always means "this is what we think" |

Each accent has one job, so a button never competes with a verdict. Plates take a quiet tint from their department (sand for audio, steel for computing, sage for phones and watches, straw for the desk), set once with `data-dept` and one shared rule.

The dark theme swaps Porcelain for a blue-black `#11151E`, keeps the plates lit with a soft glow and a thin light edge round dark products, turns buttons light, and uses a lighter periwinkle `#8EA2FF` for Cobalt. Every text colour meets WCAG AA in both themes, and control borders meet the 3:1 rule for non-text contrast.

**Type.** Schibsted Grotesk for the interface and headings (heavy, tight and plain, like a reviewer's headline) and Literata for anything meant to be read (verdicts, long-test notes, editorial copy). Labels are sentence case, never tracked-out capitals, and nothing is smaller than 13px.

**Drawings, not photos.** The original version used product photos that showed real brands' logos and designs under made-up names. They are replaced by original drawings made in code (`scripts/draw-products.mjs`), each one matching its product's name, description and specifications. The script measures every drawing in a browser and frames it the same way, so a mouse and a keyboard fill their plates alike, and each stands on two shadows (a soft one and a tight contact one). Each says it is a drawing of a fictional product, and the product page labels the features the specifications mention.

**Decisions.**

- Product cards show the verdict instead of a list of badges, so the grid reads like a shortlist. On phones a card keeps a two-line verdict, names get two lines of room and prices line up across a row. Sample ratings stay off the cards and appear only on the product page, next to the words "sample rating"; the shop's rating filter and sort say "Sample rating" too.
- Ratings are labelled as sample ratings, not customer reviews, everywhere they appear. The long test is labelled as an illustrative review written for the demo, and the specifications as sample data for a fictional product.
- The header and the shop use the same four departments (Audio, Computing, Phones & watches, Desk), and the product page breadcrumb follows them too.
- One load animation: the hero drawing settles and its feature labels draw in one after another. Other motion only answers something you did (opening the bag, adding to it). All of it stops with "reduce motion".
- Numbers only where there is a real order: the checkout steps and the long-test timeline. No numbered section markers.
- Every control is at least 44px tall, focus is a visible cobalt ring, and the phone buy bar is hidden from screen readers and the keyboard until it is on screen.

### Before and after

| Before (version 2.1)                                         | After (version 3)                                |
| ------------------------------------------------------------ | ------------------------------------------------ |
| ![Previous home page](docs/before/screenshot.png)            | ![New home page](docs/screenshot.png)            |
| ![Previous product page](docs/before/screenshot-product.png) | ![New product page](docs/screenshot-product.png) |

### Limitations

- The drawings are illustrations, not photographs. A real store would need licensed photography of real products.
- The long-test notes, verdicts, ratings and specifications are written for this demo. Nobody has used these products, and the site says so.
- The checkout, promo code and order history only work in your browser; there is no backend or payment provider.
- The Lighthouse scores above were measured on the previous design and have not been re-run yet.

## Future improvements

- Real backend, accounts and order history
- A real payment provider (in its test mode first)
- Real, licensed product photography alongside the drawings
- Release dates in the product data, so "new arrivals" can be shown honestly

## Author

Built by **Hazim Aqil**, Software Engineering student at the German-Malaysian Institute (GMI).

- Portfolio: [hazell-lab.github.io](https://hazell-lab.github.io)
- GitHub: [@hazell-lab](https://github.com/hazell-lab)
- LinkedIn: [mdhazimaqil](https://www.linkedin.com/in/mdhazimaqil/)
