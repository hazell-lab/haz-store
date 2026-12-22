import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { renderProductHtml, renderRouteHtml } from "./src/utils/productSeo.js";
import { ROUTE_META } from "./src/utils/routeMeta.js";

// the live shop is on github pages under /haz-store/ (set by the pages workflow)
// local dev, tests and other hosts build for "/" unless BASE_PATH is set
const BASE_PATH = process.env.BASE_PATH || "/";
const DEFAULT_SITE_URL = "https://hazell-lab.github.io/haz-store";
const SITE_URL = (process.env.SITE_URL || DEFAULT_SITE_URL).replace(/\/$/, "");

function readProducts() {
  return JSON.parse(readFileSync("public/data/products.json", "utf8")).products;
}

// image paths in the json start at the site root, like the app, add the base path
function withBasePath(path) {
  return path.startsWith("/") ? BASE_PATH.replace(/\/$/, "") + path : path;
}

// write sitemap.xml and robots.txt at build time from the product catalog,
// so new products are listed without editing the sitemap by hand
function sitemap() {
  return {
    name: "hazstore-sitemap",
    apply: "build",
    generateBundle() {
      const products = readProducts();
      const paths = ["/", "/shop", ...products.map((product) => "/product/" + product.id)];
      const urls = paths.map((path) => "  <url><loc>" + SITE_URL + path + "</loc></url>").join("\n");
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source:
          '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + "\n</urlset>\n",
      });
      this.emitFile({
        type: "asset",
        fileName: "robots.txt",
        source:
          "User-agent: *\nAllow: /\nDisallow: " +
          BASE_PATH +
          "checkout\nDisallow: " +
          BASE_PATH +
          "cart\n\nSitemap: " +
          SITE_URL +
          "/sitemap.xml\n",
      });
    },
  };
}

// write dist/product/<id>.html for every product, with its own title, description,
// link preview tags and schema.org data, so crawlers and link previews see the product
// without running javascript. github pages serves /product/1 from
// product/1.html with a 200 (a product/1/index.html folder would redirect to /product/1/)
function prerenderProducts() {
  return {
    name: "hazstore-prerender-products",
    apply: "build",
    writeBundle(options, bundle) {
      const entry = bundle["index.html"];
      if (!entry) {
        throw new Error("prerender: index.html is missing from the build");
      }
      const html = String(entry.source);
      const dir = join(options.dir, "product");
      mkdirSync(dir, { recursive: true });
      for (const product of readProducts()) {
        const page = renderProductHtml(html, { ...product, image: withBasePath(product.image) }, SITE_URL);
        writeFileSync(join(dir, product.id + ".html"), page);
      }
    },
  };
}

// write dist/shop.html, dist/cart.html and the other fixed app paths, each a copy of the app
// with that page's title and description. without them github pages answers /shop from
// 404.html: the page still shows, but with status 404, so search engines skip it
function prerenderRoutes() {
  return {
    name: "hazstore-prerender-routes",
    apply: "build",
    writeBundle(options, bundle) {
      const html = String(bundle["index.html"].source);
      for (const route of Object.values(ROUTE_META)) {
        writeFileSync(join(options.dir, route.path.slice(1) + ".html"), renderRouteHtml(html, route, SITE_URL));
      }
    },
  };
}

// preload the latin interface and heading fonts so text does not reflow when they arrive late
const PRELOAD_FONTS = [/schibsted-grotesk-latin-wght-normal.*\.woff2$/];

function preloadFont() {
  return {
    name: "hazstore-preload-font",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html, context) {
        const files = Object.keys(context.bundle || {});
        return PRELOAD_FONTS.map((pattern) => files.find((name) => pattern.test(name)))
          .filter(Boolean)
          .map((file) => ({
            tag: "link",
            attrs: { rel: "preload", href: BASE_PATH + file, as: "font", type: "font/woff2", crossorigin: "" },
            injectTo: "head-prepend",
          }));
      },
    },
  };
}

// every page needs the catalog, so ask for it with the html instead of after the app has loaded
function preloadCatalog() {
  return {
    name: "hazstore-preload-catalog",
    apply: "build",
    transformIndexHtml: () => [
      { tag: "link", attrs: { rel: "preload", href: BASE_PATH + "data/products.json", as: "fetch", crossorigin: "" }, injectTo: "head" },
    ],
  };
}

// link preview urls in index.html point at the live site (SITE_URL can move it elsewhere)
function siteUrl() {
  return {
    name: "hazstore-site-url",
    transformIndexHtml(html) {
      return html.replaceAll(DEFAULT_SITE_URL, SITE_URL);
    },
  };
}

// the dev server injects css as inline style tags, which the strict policy blocks.
// allow inline styles in dev only, the build keeps style-src 'self'
function devStylePolicy() {
  return {
    name: "hazstore-dev-style-policy",
    apply: "serve",
    transformIndexHtml(html) {
      return html.replace("style-src 'self'", "style-src 'self' 'unsafe-inline'");
    },
  };
}

// github pages has no rewrites, so unknown paths (like /haz-store/shop on refresh)
// get 404.html: make it a copy of the app so the router can show the right page
function spaFallback() {
  return {
    name: "hazstore-spa-fallback",
    apply: "build",
    writeBundle(options) {
      copyFileSync(join(options.dir, "index.html"), join(options.dir, "404.html"));
    },
  };
}

export default defineConfig({
  base: BASE_PATH,
  // the app builds canonical and structured data urls from this too
  define: { "import.meta.env.VITE_SITE_URL": JSON.stringify(SITE_URL) },
  plugins: [
    react(),
    sitemap(),
    preloadFont(),
    preloadCatalog(),
    siteUrl(),
    devStylePolicy(),
    spaFallback(),
    prerenderProducts(),
    prerenderRoutes(),
  ],
  server: { port: 5173 },
  preview: { port: 4173 },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/test/setup.js",
    css: false,
    include: ["src/**/*.test.{js,jsx}"],
    // full app dom tests can be slow on a busy machine or ci runner
    testTimeout: 15000,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{js,jsx}"],
      exclude: ["src/**/*.test.{js,jsx}", "src/test/**", "src/main.jsx"],
      reporter: ["text-summary", "html"],
    },
  },
});
