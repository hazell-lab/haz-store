import { CatalogGate } from "../components/CatalogGate.jsx";
import { ProductGrid } from "../components/ProductGrid.jsx";
import { DEALS_LIMIT, FEATURED_LIMIT } from "../config.js";
import { useCatalog } from "../context/CatalogContext.jsx";
import { usePageTitle } from "../hooks/usePageMeta.js";
import { useRecentlyViewed } from "../hooks/useRecentlyViewed.js";
import { getDeals, getFeatured } from "../utils/catalog.js";
import { Departments } from "./home/Departments.jsx";
import { DeskEditorial } from "./home/DeskEditorial.jsx";
import { EditorsPicks } from "./home/EditorsPicks.jsx";
import { Hero } from "./home/Hero.jsx";
import { OffersBand } from "./home/OffersBand.jsx";
import { SectionHeader } from "./home/SectionHeader.jsx";
import { Story } from "./home/Story.jsx";

export default function HomePage() {
  usePageTitle("");
  const { status, products } = useCatalog();
  const { items: recent } = useRecentlyViewed();
  const ready = status === "ready";

  return (
    <>
      <Hero products={ready ? products : []} loading={status === "loading"} />

      <section className="section departments" id="categories" aria-labelledby="categoriesTitle">
        <div className="container">
          <SectionHeader
            title="Four departments"
            id="categoriesTitle"
            subtitle="The same four you see in the menu, from the laptop on the desk to the cable that charges it."
          />
          <CatalogGate skeletons={4}>
            <Departments products={products} />
          </CatalogGate>
        </div>
      </section>

      {ready && <EditorsPicks products={getFeatured(products, FEATURED_LIMIT).slice(0, 4)} />}

      {ready && <DeskEditorial products={products} />}

      {ready && <OffersBand products={getDeals(products, DEALS_LIMIT)} />}

      <Story />

      {ready && recent.length > 0 && (
        <section className="section section-tight recent" id="recent" aria-labelledby="recentTitle">
          <div className="container">
            <SectionHeader title="Recently viewed" id="recentTitle" subtitle="Saved on this device only." />
            <ProductGrid products={recent.slice(0, 4)} emptyIcon="eye" emptyMessage="You haven't viewed any products yet." />
          </div>
        </section>
      )}
    </>
  );
}
