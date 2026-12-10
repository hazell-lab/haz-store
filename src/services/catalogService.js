import { CATALOG_URL } from "../config.js";

// check that one product has every field the app relies on
function isValidProduct(product) {
  return (
    product &&
    Number.isInteger(product.id) &&
    typeof product.name === "string" &&
    typeof product.category === "string" &&
    typeof product.price === "number" &&
    typeof product.discount === "number" &&
    typeof product.rating === "number" &&
    Number.isInteger(product.stock) &&
    typeof product.image === "string" &&
    typeof product.description === "string"
  );
}

// specs are optional: keep only "label": "value" text pairs, drop anything else
function cleanSpecs(specs) {
  if (!specs || typeof specs !== "object" || Array.isArray(specs)) {
    return undefined;
  }
  const entries = Object.entries(specs).filter(([label, value]) => label.trim() !== "" && typeof value === "string" && value.trim() !== "");
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

const isText = (value) => typeof value === "string" && value.trim() !== "";

// extra views of the product: [{ src, alt }], entries without both are dropped
function cleanGallery(gallery) {
  if (!Array.isArray(gallery)) {
    return [];
  }
  // label names the view ("Close-up", "Side view"); old data without one is a close-up
  return gallery
    .filter((item) => item && isText(item.src) && isText(item.alt))
    .map((item) => ({ src: withBase(item.src), alt: item.alt, label: isText(item.label) ? item.label : "Close-up" }));
}

// illustrative journal notes: [{ when, text }]
function cleanNotes(notes) {
  return Array.isArray(notes) ? notes.filter((note) => note && isText(note.when) && isText(note.text)) : [];
}

// labelled points on the drawing: [{ x, y, label }], x and y are percentages
function cleanCallouts(callouts) {
  const inRange = (value) => typeof value === "number" && value >= 0 && value <= 100;
  return Array.isArray(callouts) ? callouts.filter((item) => item && inRange(item.x) && inRange(item.y) && isText(item.label)) : [];
}

// image paths in the json start at the site root ("/assets/..."),
// so add the base path when the app is served from a sub folder (github pages)
export function withBase(path, base = import.meta.env.BASE_URL) {
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) {
    return path;
  }
  return base.replace(/\/$/, "") + path;
}

// make sure the json has the expected shape (bad entries are dropped, not shown)
export function normalizeCatalog(data) {
  if (!data || !Array.isArray(data.products) || !Array.isArray(data.categories)) {
    throw new Error("The product catalog has an unexpected format.");
  }
  const products = data.products.filter(isValidProduct).map((product) => ({
    ...product,
    image: withBase(product.image),
    imageAlt: isText(product.imageAlt) ? product.imageAlt : product.name,
    gallery: cleanGallery(product.gallery),
    shareImage: withBase(isText(product.shareImage) ? product.shareImage : product.image),
    verdict: isText(product.verdict) ? product.verdict : "",
    notes: cleanNotes(product.notes),
    callouts: cleanCallouts(product.callouts),
    featured: Boolean(product.featured),
    specs: cleanSpecs(product.specs),
  }));
  const categories = data.categories
    .filter((category) => category && typeof category.name === "string")
    .map((category) => ({ name: category.name, department: isText(category.department) ? category.department : category.name }));
  return { products, categories };
}

// load the catalog from the static json file
export async function fetchCatalog({ signal, fetcher = fetch } = {}) {
  const response = await fetcher(CATALOG_URL, { signal });
  if (!response.ok) {
    throw new Error("Could not load products (status " + response.status + ").");
  }
  return normalizeCatalog(await response.json());
}
