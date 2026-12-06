import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { renderProductHtml, SITE_URL } from "./src/utils/productSeo.js";

function readProducts() {
  return JSON.parse(readFileSync("public/data/products.json", "utf8")).products;
}

// write sitemap.xml at build time from the product catalog,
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
    },
  };
}

// write dist/product/<id>.html for every product, with its own title, description,
// link preview tags and schema.org data, so crawlers and link previews see the product
// without running javascript. netlify serves /product/1 from product/1.html before the
// spa fallback (a product/1/index.html folder would redirect to /product/1/ instead)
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
        writeFileSync(join(dir, product.id + ".html"), renderProductHtml(html, product));
      }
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
            attrs: { rel: "preload", href: "/" + file, as: "font", type: "font/woff2", crossorigin: "" },
            injectTo: "head-prepend",
          },
        ];
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), sitemap(), preloadFont(), prerenderProducts()],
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
