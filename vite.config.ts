import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Plugin, type Rolldown, transformWithOxc } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { renderProductHtml, renderRouteHtml, type SeoProduct } from "./src/utils/productSeo.ts";
import { ROUTE_META } from "./src/utils/routeMeta.ts";

// the live shop is on github pages under /haz-store/ (set by the pages workflow)
// local dev, tests and other hosts build for "/" unless BASE_PATH is set
const BASE_PATH = process.env.BASE_PATH || "/";
const DEFAULT_SITE_URL = "https://hazell-lab.github.io/haz-store";
const SITE_URL = (process.env.SITE_URL || DEFAULT_SITE_URL).replace(/\/$/, "");

function readProducts(): SeoProduct[] {
  return JSON.parse(readFileSync("public/data/products.json", "utf8")).products;
}

// image paths in the json start at the site root, like the app, add the base path
function withBasePath(path: string) {
  return path.startsWith("/") ? BASE_PATH.replace(/\/$/, "") + path : path;
}

// write sitemap.xml and robots.txt at build time from the product catalog,
// so new products are listed without editing the sitemap by hand
function sitemap(): Plugin {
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

function outDir(options: Rolldown.NormalizedOutputOptions) {
  return options.dir ?? "dist";
}

function builtHtml(bundle: Rolldown.OutputBundle) {
  const entry = bundle["index.html"];
  if (entry?.type !== "asset") {
    throw new Error("prerender: index.html is missing from the build");
  }
  return String(entry.source);
}

// write dist/product/<id>.html for every product, with its own title, description,
// link preview tags and schema.org data, so crawlers and link previews see the product
// without running javascript. github pages serves /product/1 from
// product/1.html with a 200 (a product/1/index.html folder would redirect to /product/1/)
function prerenderProducts(): Plugin {
  return {
    name: "hazstore-prerender-products",
    apply: "build",
    writeBundle(options, bundle) {
      const html = builtHtml(bundle);
      const dir = join(outDir(options), "product");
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
function prerenderRoutes(): Plugin {
  return {
    name: "hazstore-prerender-routes",
    apply: "build",
    writeBundle(options, bundle) {
      const html = builtHtml(bundle);
      for (const route of Object.values(ROUTE_META)) {
        writeFileSync(join(outDir(options), route.path.slice(1) + ".html"), renderRouteHtml(html, route, SITE_URL));
      }
    },
  };
}

// preload the latin interface and heading fonts so text does not reflow when they arrive late
const PRELOAD_FONTS = [/schibsted-grotesk-latin-wght-normal.*\.woff2$/];

function preloadFont(): Plugin {
  return {
    name: "hazstore-preload-font",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(_html, context) {
        const files = Object.keys(context.bundle || {});
        return PRELOAD_FONTS.map((pattern) => files.find((name) => pattern.test(name)))
          .filter((file) => file !== undefined)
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
function preloadCatalog(): Plugin {
  return {
    name: "hazstore-preload-catalog",
    apply: "build",
    transformIndexHtml: () => [
      { tag: "link", attrs: { rel: "preload", href: BASE_PATH + "data/products.json", as: "fetch", crossorigin: "" }, injectTo: "head" },
    ],
  };
}

// link preview urls in index.html point at the live site (SITE_URL can move it elsewhere)
function siteUrl(): Plugin {
  return {
    name: "hazstore-site-url",
    transformIndexHtml(html: string) {
      return html.replaceAll(DEFAULT_SITE_URL, SITE_URL);
    },
  };
}

// the page may only talk to the site itself, and to the shop's server when there is one
function serverPolicy(): Plugin {
  let address = "";
  return {
    name: "hazstore-server-policy",
    configResolved(config) {
      address = config.env.VITE_API_URL ?? "";
    },
    transformIndexHtml(html: string) {
      return address ? html.replace("connect-src 'self'", "connect-src 'self' " + new URL(address).origin) : html;
    },
  };
}

// the dev server injects css as inline style tags, which the strict policy blocks.
// allow inline styles in dev only, the build keeps style-src 'self'
function devStylePolicy(): Plugin {
  return {
    name: "hazstore-dev-style-policy",
    apply: "serve",
    transformIndexHtml(html: string) {
      return html.replace("style-src 'self'", "style-src 'self' 'unsafe-inline'");
    },
  };
}

// github pages has no rewrites, so unknown paths (like /haz-store/shop on refresh)
// get 404.html: make it a copy of the app so the router can show the right page
function spaFallback(): Plugin {
  return {
    name: "hazstore-spa-fallback",
    apply: "build",
    writeBundle(options) {
      copyFileSync(join(outDir(options), "index.html"), join(outDir(options), "404.html"));
    },
  };
}

// the manifest lets phones and computers install the shop as an app
function webManifest(): Plugin {
  const icon = (file: string, size: number, purpose: string) => ({
    src: BASE_PATH + "icons/" + file,
    sizes: size + "x" + size,
    type: "image/png",
    purpose,
  });
  const manifest = {
    id: BASE_PATH,
    name: "Haz Store",
    short_name: "Haz Store",
    description: "A demo electronics store: twenty real products at Malaysian list prices. Nothing is charged or shipped.",
    lang: "en",
    start_url: BASE_PATH,
    scope: BASE_PATH,
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    categories: ["shopping"],
    icons: [icon("icon-192.png", 192, "any"), icon("icon-512.png", 512, "any"), icon("maskable-512.png", 512, "maskable")],
    shortcuts: [
      { name: "Shop all", url: BASE_PATH + "shop" },
      { name: "Bag", url: BASE_PATH + "cart" },
      { name: "Wishlist", url: BASE_PATH + "wishlist" },
    ],
  };
  return {
    name: "hazstore-manifest",
    apply: "build",
    transformIndexHtml: () => [{ tag: "link", attrs: { rel: "manifest", href: BASE_PATH + "manifest.webmanifest" }, injectTo: "head" }],
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "manifest.webmanifest", source: JSON.stringify(manifest, null, 2) });
    },
  };
}

// write dist/sw.js from worker/sw.ts with the files of this build filled in.
// the versions follow the contents, so visitors only download again what has changed
function serviceWorker(): Plugin {
  return {
    name: "hazstore-service-worker",
    apply: "build",
    async writeBundle(options, bundle) {
      const dir = outDir(options);
      const entry = Object.values(bundle).find((file) => file.type === "chunk" && file.isEntry)?.fileName ?? "";
      // the fonts for other alphabets load when a page needs them
      const built = Object.keys(bundle).filter((file) => /\.(js|css)$/.test(file) || /-latin-wght-normal.*\.woff2$/.test(file));
      const shell = ["index.html", ...built, "data/products.json", "manifest.webmanifest", "favicon.svg", "icons/icon-192.png"];
      const photos = readdirSync(join(dir, "assets/products")).map((file) => "assets/products/" + file);

      const version = (files: string[]) => {
        const hash = createHash("sha256");
        files.toSorted().forEach((file) => hash.update(file).update(readFileSync(join(dir, file))));
        return hash.digest("hex").slice(0, 12);
      };
      const list = (files: string[]) => files.map((file) => BASE_PATH + (file === "index.html" ? "" : file));

      const { code } = await transformWithOxc(readFileSync("worker/sw.ts", "utf8"), "sw.ts", {
        define: {
          __BASE__: JSON.stringify(BASE_PATH),
          __SHELL__: JSON.stringify({ version: version(shell), files: list(shell), entry }),
          // the version covers every size, the smallest one is saved up front
          __PHOTOS__: JSON.stringify({ version: version(photos), files: list(photos.filter((file) => file.endsWith("-320.webp"))) }),
        },
      });
      writeFileSync(join(dir, "sw.js"), code);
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
    serverPolicy(),
    devStylePolicy(),
    spaFallback(),
    prerenderProducts(),
    prerenderRoutes(),
    webManifest(),
    serviceWorker(),
  ],
  server: { port: 5173 },
  preview: { port: 4173 },
  test: {
    // full app dom tests and the local database can be slow on a busy machine or ci runner
    testTimeout: 15000,
    projects: [
      {
        extends: true,
        test: {
          name: "app",
          environment: "jsdom",
          globals: true,
          setupFiles: "./src/test/setup.ts",
          css: false,
          include: ["src/**/*.test.{ts,tsx}"],
        },
      },
      {
        extends: true,
        test: { name: "server", environment: "node", include: ["server/**/*.test.ts"] },
      },
    ],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}", "server/**/*.ts"],
      exclude: [
        "**/*.test.{ts,tsx}",
        "server/.wrangler/**",
        "server/testServer.ts",
        "src/test/**",
        "src/main.tsx",
        "**/*.d.ts",
        "src/types.ts",
      ],
      reporter: ["text-summary", "html"],
    },
  },
});
