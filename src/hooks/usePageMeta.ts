import { useEffect } from "react";
import type { Product } from "../types.ts";
import { getProductJsonLd, getProductMeta, serializeJsonLd } from "../utils/productSeo.ts";
import { getPageTitle, SITE_NAME } from "../utils/routeMeta.ts";

const DEFAULT_DESCRIPTION =
  "Haz Store is a demo electronics store: twenty real products from Apple, Sony, Samsung and more, at Malaysian list prices.";

// page title and search description for each route
// (screen readers announce the title on navigation)
export function usePageTitle(title: string, description = DEFAULT_DESCRIPTION) {
  useEffect(() => {
    document.title = title ? getPageTitle(title) : SITE_NAME + " | Real products, list prices";
  }, [title]);

  useEffect(() => {
    let tag = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!tag) {
      tag = document.createElement("meta");
      tag.name = "description";
      document.head.appendChild(tag);
    }
    tag.content = description;
  }, [description]);
}

// canonical link and schema.org product data for a product page
// (product pages are also pre-rendered with these tags at build time;
// this keeps them right when the shopper moves between pages in the app)
const SITE_URL = import.meta.env.VITE_SITE_URL;

export function useProductSeo(product: Product | undefined) {
  useEffect(() => {
    if (!product) {
      return undefined;
    }
    document.head.querySelectorAll("[data-product-seo]").forEach((element) => element.remove());

    const canonical = document.createElement("link");
    canonical.rel = "canonical";
    canonical.href = getProductMeta(product, SITE_URL).url;
    canonical.setAttribute("data-product-seo", "");

    const jsonLd = document.createElement("script");
    jsonLd.type = "application/ld+json";
    jsonLd.textContent = serializeJsonLd(getProductJsonLd(product, SITE_URL));
    jsonLd.setAttribute("data-product-seo", "");

    document.head.append(canonical, jsonLd);
    return () => {
      canonical.remove();
      jsonLd.remove();
    };
  }, [product]);
}
