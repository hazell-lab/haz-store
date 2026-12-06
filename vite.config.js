import { copyFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// the live shop is on github pages under /haz-store/ (set by the pages workflow)
// local dev, tests and other hosts build for "/" unless BASE_PATH is set
const BASE_PATH = process.env.BASE_PATH || "/";
const SITE_URL = (process.env.SITE_URL || "https://hazell-lab.github.io/haz-store").replace(/\/$/, "");
const OLD_SITE_URL = "https://hazstore-ecommerce.netlify.app";

// write sitemap.xml and robots.txt at build time from the product catalog,
// so new products are listed without editing the sitemap by hand
function sitemap() {
  return {
    name: "hazstore-sitemap",
    apply: "build",
    generateBundle() {
      const { products } = JSON.parse(readFileSync("public/data/products.json", "utf8"));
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

// preload the latin archivo file so text does not reflow when the font arrives late
function preloadFont() {
  return {
    name: "hazstore-preload-font",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html, context) {
        const file = Object.keys(context.bundle || {}).find((name) => /archivo-latin-wdth-normal.*\.woff2$/.test(name));
        if (!file) {
          return html;
        }
        return [
          {
            tag: "link",
            attrs: { rel: "preload", href: BASE_PATH + file, as: "font", type: "font/woff2", crossorigin: "" },
            injectTo: "head-prepend",
          },
        ];
      },
    },
  };
}

// link preview urls in index.html point at the live site
function siteUrl() {
  return {
    name: "hazstore-site-url",
    transformIndexHtml(html) {
      return html.replaceAll(OLD_SITE_URL, SITE_URL);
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
  plugins: [react(), sitemap(), preloadFont(), siteUrl(), spaFallback()],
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
