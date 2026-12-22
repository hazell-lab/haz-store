import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getProductJsonLd, getProductMeta, renderProductHtml, renderRouteHtml, serializeJsonLd } from "./productSeo.ts";
import { ROUTE_META } from "./routeMeta.ts";

const SITE = "https://example.github.io/shop";

const product = {
  id: 6,
  name: 'Air "Go" <13>',
  brand: "Acme",
  category: "Laptops",
  price: 2199,
  discount: 0,
  stock: 0,
  options: [],
  image: "/shop/assets/products/acme-air.webp",
  imageAlt: "The laptop, open",
  description: "Budget friendly laptop & charger.",
};
const configured = {
  ...product,
  options: [
    { label: "8 GB", price: 2199 },
    { label: "16 GB", price: 2599 },
  ],
};

describe("product seo", () => {
  it("builds the page url, preview text and image", () => {
    const meta = getProductMeta(product, SITE);
    expect(meta.url).toBe("https://example.github.io/shop/product/6");
    expect(meta.image).toBe("https://example.github.io/shop/assets/products/acme-air.webp");
    expect(meta.imageAlt).toBe("The laptop, open");
    expect(meta.title).toBe('Acme Air "Go" <13> | Haz Store');
    expect(meta.previewDescription).toBe("RM2,199.00. Budget friendly laptop & charger.");
    expect(getProductMeta(configured, SITE).previewDescription).toBe("From RM2,199.00. Budget friendly laptop & charger.");
  });

  it("describes the offer with the lowest price, the brand and stock", () => {
    const data = getProductJsonLd(product, SITE);
    expect(data["@type"]).toBe("Product");
    expect(data.brand).toEqual({ "@type": "Brand", name: "Acme" });
    expect(data.offers).toMatchObject({ price: "2199.00", priceCurrency: "MYR", availability: "https://schema.org/OutOfStock" });
    expect(getProductJsonLd({ ...product, stock: 3 }, SITE).offers.availability).toBe("https://schema.org/InStock");
  });

  it("keeps json from closing its script tag", () => {
    expect(serializeJsonLd({ name: "</script><script>" })).not.toContain("</script>");
  });

  it("rewrites the site index.html for one product", () => {
    const html = renderProductHtml(readFileSync("index.html", "utf8"), product, SITE);
    expect(html).toContain('<title>Acme Air "Go" &lt;13&gt; | Haz Store</title>');
    expect(html).toContain('<meta property="og:title" content="Acme Air &quot;Go&quot; &lt;13&gt; | Haz Store" />');
    expect(html).toContain('<meta property="og:type" content="product" />');
    expect(html).toContain('<meta property="og:url" content="https://example.github.io/shop/product/6" />');
    expect(html).toMatch(/name="description"\s+content="Budget friendly laptop &amp; charger\."/);
    expect(html).toContain('<link rel="canonical" href="https://example.github.io/shop/product/6"');
    expect(html).toContain('content="https://example.github.io/shop/assets/products/acme-air.webp"');
    expect(html).toContain("og:image:width");
    expect(html.match(/<title>/g)).toHaveLength(1);
    const jsonLd = html.match(/<script type="application\/ld\+json" data-product-seo>(.*)<\/script>/)![1];
    expect(JSON.parse(jsonLd).name).toBe('Acme Air "Go" <13>');
  });

  it("rewrites the site index.html for a fixed app page", () => {
    const html = renderRouteHtml(readFileSync("index.html", "utf8"), ROUTE_META.shop, SITE);
    expect(html).toContain("<title>Shop all products | Haz Store</title>");
    expect(html).toContain('<meta property="og:title" content="Shop all products | Haz Store" />');
    expect(html).toContain('<meta property="og:url" content="https://example.github.io/shop/shop" />');
    expect(html).toMatch(/name="description"\s+content="Browse every Haz Store product\./);
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html).not.toContain("canonical");
  });

  it("gives every fixed app page its own path and title", () => {
    const routes = Object.values(ROUTE_META);
    expect(new Set(routes.map((route) => route.path)).size).toBe(routes.length);
    expect(new Set(routes.map((route) => route.title)).size).toBe(routes.length);
    for (const route of routes) {
      expect(route.path).toMatch(/^\/[a-z]+$/);
    }
  });
});
