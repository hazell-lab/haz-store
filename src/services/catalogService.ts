import { CATALOG_URL } from "../config.ts";
import type { Catalog, Colour, GalleryView, PriceSource, Product, ProductOption } from "../types.ts";
import { DEFAULT_ROOM, isRoom } from "../utils/rooms.ts";

// the json is not trusted: every field is unknown until it has been checked
type Raw = Record<string, unknown>;
type ValidProduct = Raw & Pick<Product, "id" | "name" | "brand" | "category" | "price" | "discount" | "stock" | "image" | "description">;

const isRaw = (value: unknown): value is Raw => typeof value === "object" && value !== null && !Array.isArray(value);
const rawList = (value: unknown): Raw[] => (Array.isArray(value) ? value.filter(isRaw) : []);

const isText = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";
const isPrice = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;

// check that one product has every field the app relies on
function isValidProduct(product: Raw): product is ValidProduct {
  return (
    Number.isInteger(product.id) &&
    isText(product.name) &&
    isText(product.brand) &&
    isText(product.category) &&
    isPrice(product.price) &&
    typeof product.discount === "number" &&
    Number.isInteger(product.stock) &&
    isText(product.image) &&
    isText(product.description)
  );
}

// image paths in the json start at the site root ("/assets/..."),
// so add the base path when the app is served from a sub folder (github pages)
export function withBase(path: string, base: string = import.meta.env.BASE_URL): string {
  if (!path.startsWith("/") || path.startsWith("//")) {
    return path;
  }
  return base.replace(/\/$/, "") + path;
}

// specs are "label": "value" text pairs, anything else is dropped
function cleanSpecs(specs: unknown): Record<string, string> {
  if (!isRaw(specs)) {
    return {};
  }
  return Object.fromEntries(Object.entries(specs).filter((entry): entry is [string, string] => isText(entry[0]) && isText(entry[1])));
}

// colours: [{ name, swatch, room, image, imageAlt }], the room (wall colour) and image are optional
function cleanColours(colours: unknown, product: ValidProduct): Colour[] {
  const list = rawList(colours).filter((colour): colour is Raw & { name: string } => isText(colour.name));
  return list.map((colour) => ({
    name: colour.name,
    swatch: isText(colour.swatch) ? colour.swatch : "#8a8f8c",
    room: isRoom(colour.room) ? colour.room : DEFAULT_ROOM,
    image: withBase(isText(colour.image) ? colour.image : product.image),
    imageAlt: isText(colour.imageAlt) ? colour.imageAlt : product.name + " in " + colour.name,
  }));
}

// configurations with their own price: [{ label, price }]
function cleanOptions(options: unknown): ProductOption[] {
  return rawList(options).filter((option): option is Raw & ProductOption => isText(option.label) && isPrice(option.price));
}

// extra views of the product: [{ src, alt, label }]
function cleanGallery(gallery: unknown): GalleryView[] {
  return rawList(gallery)
    .filter((item): item is Raw & { src: string; alt: string } => isText(item.src) && isText(item.alt))
    .map((item) => ({ src: withBase(item.src), alt: item.alt, label: isText(item.label) ? item.label : "Detail" }));
}

// where the price was checked; demo means the brand shows no malaysian price
function cleanSource(source: unknown): PriceSource {
  if (!isRaw(source) || !isText(source.store)) {
    return { store: "", url: "", checked: "", demo: true };
  }
  return {
    store: source.store,
    url: isText(source.url) ? source.url : "",
    checked: isText(source.checked) ? source.checked : "",
    demo: Boolean(source.demo),
  };
}

// make sure the json has the expected shape (bad entries are dropped, not shown)
export function normalizeCatalog(data: unknown): Catalog {
  if (!isRaw(data) || !Array.isArray(data.products) || !Array.isArray(data.categories)) {
    throw new Error("The product catalog has an unexpected format.");
  }
  const products = rawList(data.products)
    .filter(isValidProduct)
    .map((product): Product => {
      const options = cleanOptions(product.options);
      return {
        ...product,
        image: withBase(product.image),
        imageAlt: isText(product.imageAlt) ? product.imageAlt : product.brand + " " + product.name,
        imageFit: product.imageFit === "cover" ? "cover" : "contain",
        colours: cleanColours(product.colours, product),
        options,
        // the lowest configuration is the "from" price
        price: options.length > 0 ? Math.min(...options.map((option) => option.price)) : product.price,
        gallery: cleanGallery(product.gallery),
        highlights: Array.isArray(product.highlights) ? product.highlights.filter(isText) : [],
        added: isText(product.added) && !Number.isNaN(Date.parse(product.added)) ? product.added : "2026-01-01",
        featured: Boolean(product.featured),
        specs: cleanSpecs(product.specs),
        source: cleanSource(product.source),
      };
    });
  const categories = rawList(data.categories)
    .filter((category): category is Raw & { name: string } => isText(category.name))
    .map((category) => ({ name: category.name, department: isText(category.department) ? category.department : category.name }));
  return { products, categories };
}

// load the catalog from the static json file
export type CatalogFetcher = (url: string, init: { signal?: AbortSignal }) => Promise<Pick<Response, "ok" | "status" | "json">>;

export async function fetchCatalog({ signal, fetcher = fetch }: { signal?: AbortSignal; fetcher?: CatalogFetcher } = {}) {
  const response = await fetcher(CATALOG_URL, { signal });
  if (!response.ok) {
    throw new Error("Could not load products (status " + response.status + ").");
  }
  return normalizeCatalog(await response.json());
}
