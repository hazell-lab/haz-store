import { formatPrice } from "./format.js";
import { getSalePrice } from "./pricing.js";

// shared by the build (pre-rendered product pages) and the app (client side navigation),
// so search engines and link previews see the same data the shopper sees
export const SITE_URL = "https://hazstore-ecommerce.netlify.app";
export const SITE_NAME = "Haz Store";
export const CURRENCY = "MYR";

export function getProductPath(product) {
  return "/product/" + product.id;
}

// title, description and link preview data for one product
export function getProductMeta(product) {
  const salePrice = getSalePrice(product);
  const priceText = formatPrice(salePrice);
  const dealText = product.discount > 0 ? " (" + product.discount + "% off)" : "";
  return {
    title: product.name + " | " + SITE_NAME,
    description: product.description,
    previewDescription: priceText + dealText + ". " + product.description,
    url: SITE_URL + getProductPath(product),
    image: SITE_URL + product.image,
    imageAlt: product.name,
  };
}

// schema.org product data (shows price and stock in search results)
// no aggregateRating: the catalog has no review counts, and google needs one
export function getProductJsonLd(product) {
  const meta = getProductMeta(product);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    sku: String(product.id),
    name: product.name,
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
export function serializeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function escapeAttribute(value) {
  return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeText(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// set the content of a <meta> tag in an html string (matched by name or property)
function setMetaContent(html, key, value) {
  const pattern = new RegExp('(<meta\\s+(?:name|property)="' + key + '"\\s+content=")[^"]*(")');
  if (!pattern.test(html)) {
    throw new Error("index.html has no meta tag for " + key);
  }
  return html.replace(pattern, (match, start, end) => start + escapeAttribute(value) + end);
}

// turn the built index.html into the html for one product page
export function renderProductHtml(html, product) {
  const meta = getProductMeta(product);
  let page = html.replace(/<title>[\s\S]*?<\/title>/, "<title>" + escapeText(meta.title) + "</title>");
  page = setMetaContent(page, "description", meta.description);
  page = setMetaContent(page, "og:title", meta.title);
  page = setMetaContent(page, "og:description", meta.previewDescription);
  page = setMetaContent(page, "og:type", "product");
  page = setMetaContent(page, "og:url", meta.url);
  page = setMetaContent(page, "og:image", meta.image);
  page = setMetaContent(page, "og:image:alt", meta.imageAlt);
  page = setMetaContent(page, "twitter:card", "summary");
  // the site image is 1200x630, product photos are square
  page = page.replace(/\s*<meta\s+property="og:image:(?:width|height)"\s+content="[^"]*"\s*\/?>/g, "");
  const extraTags =
    '<link rel="canonical" href="' +
    escapeAttribute(meta.url) +
    '" data-product-seo />\n' +
    '<script type="application/ld+json" data-product-seo>' +
    serializeJsonLd(getProductJsonLd(product)) +
    "</script>\n";
  return page.replace("</head>", extraTags + "</head>");
}
