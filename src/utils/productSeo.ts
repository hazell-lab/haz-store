import type { PricedProduct, Product } from "../types.ts";
import { fullName } from "./catalog.ts";
import { formatPrice } from "./format.ts";
import { getSalePrice, hasPriceRange } from "./pricing.ts";
import { getPageTitle, type RouteMeta, SITE_NAME } from "./routeMeta.ts";

// shared by the build (pre-rendered product pages) and the app (client side navigation),
// so search engines and link previews see the same data the shopper sees.
// siteUrl is the live site with its base path and no trailing slash,
// e.g. https://hazell-lab.github.io/haz-store (set in vite.config.ts)
const CURRENCY = "MYR";

// the build passes products straight from the json, where some fields can be missing
export type SeoProduct = PricedProduct &
  Pick<Product, "id" | "name" | "brand" | "category" | "description" | "image" | "stock"> & { imageAlt?: string };

function getProductPath(product: SeoProduct) {
  return "/product/" + product.id;
}

// title, description and link preview data for one product
// product.image is a path that already includes the base path (/haz-store/assets/...)
export function getProductMeta(product: SeoProduct, siteUrl: string) {
  const priceText = (hasPriceRange(product) ? "From " : "") + formatPrice(getSalePrice(product));
  return {
    title: getPageTitle(fullName(product)),
    description: product.description,
    previewDescription: priceText + ". " + product.description,
    url: siteUrl + getProductPath(product),
    image: new URL(product.image, siteUrl + "/").href,
    imageAlt: product.imageAlt || product.name,
  };
}

// schema.org product data (shows price and stock in search results)
// no aggregateRating: the catalog has no review counts, and google needs one
export function getProductJsonLd(product: SeoProduct, siteUrl: string) {
  const meta = getProductMeta(product, siteUrl);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    sku: String(product.id),
    name: fullName(product),
    brand: { "@type": "Brand", name: product.brand },
    description: product.description,
    image: [meta.image],
    category: product.category,
    url: meta.url,
    offers: {
      "@type": "Offer",
      url: meta.url,
      priceCurrency: CURRENCY,
      price: getSalePrice(product).toFixed(2),
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: SITE_NAME },
    },
  };
}

// json inside a <script> tag must not be able to close the tag
export function serializeJsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function escapeAttribute(value: string) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeText(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// set the content of a <meta> tag in an html string (matched by name or property)
function setMetaContent(html: string, key: string, value: string) {
  const pattern = new RegExp('(<meta\\s+(?:name|property)="' + key + '"\\s+content=")[^"]*(")');
  if (!pattern.test(html)) {
    throw new Error("index.html has no meta tag for " + key);
  }
  return html.replace(pattern, (_match, start: string, end: string) => start + escapeAttribute(value) + end);
}

// turn the built index.html into the html for one product page
export function renderProductHtml(html: string, product: SeoProduct, siteUrl: string) {
  const meta = getProductMeta(product, siteUrl);
  let page = html.replace(/<title>[\s\S]*?<\/title>/, "<title>" + escapeText(meta.title) + "</title>");
  page = setMetaContent(page, "description", meta.description);
  page = setMetaContent(page, "og:title", meta.title);
  page = setMetaContent(page, "og:description", meta.previewDescription);
  page = setMetaContent(page, "og:type", "product");
  page = setMetaContent(page, "og:url", meta.url);
  page = setMetaContent(page, "og:image", meta.image);
  page = setMetaContent(page, "og:image:alt", meta.imageAlt);
  // product share images are 1200x630 like the site image, so the size tags stay
  page = setMetaContent(page, "twitter:card", "summary_large_image");
  const extraTags =
    '<link rel="canonical" href="' +
    escapeAttribute(meta.url) +
    '" data-product-seo />\n' +
    '<script type="application/ld+json" data-product-seo>' +
    serializeJsonLd(getProductJsonLd(product, siteUrl)) +
    "</script>\n";
  return page.replace("</head>", extraTags + "</head>");
}

// turn the built index.html into the html for an app page with a fixed path (the shop, the bag...)
export function renderRouteHtml(html: string, route: RouteMeta, siteUrl: string) {
  const title = getPageTitle(route.title);
  let page = html.replace(/<title>[\s\S]*?<\/title>/, "<title>" + escapeText(title) + "</title>");
  page = setMetaContent(page, "description", route.description);
  page = setMetaContent(page, "og:title", title);
  page = setMetaContent(page, "og:description", route.description);
  page = setMetaContent(page, "og:url", siteUrl + route.path);
  return page;
}
