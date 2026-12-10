import { Link } from "react-router-dom";
import { CatalogGate } from "../components/CatalogGate.jsx";
import { ProductGrid } from "../components/ProductGrid.jsx";
import { DEALS_LIMIT, FEATURED_LIMIT } from "../config.js";
import { useCatalog } from "../context/CatalogContext.jsx";
import { usePageTitle } from "../hooks/usePageMeta.js";
import { useRecentlyViewed } from "../hooks/useRecentlyViewed.js";
import { getDeals, getFeatured } from "../utils/catalog.js";
import { Departments } from "./home/Departments.jsx";
import { DeskEditorial } from "./home/DeskEditorial.jsx";
import { Hero } from "./home/Hero.jsx";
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

      <section className="section section-alt" id="featured" aria-labelledby="featuredTitle">
        <div className="container">
          <SectionHeader
            title="Editor's picks"
            id="featuredTitle"
            subtitle="The products with the clearest verdicts, one from almost every corner of the store."
            action={
              <Link to="/shop" className="btn-link">
                Shop all products
              </Link>
            }
          />
          <CatalogGate skeletons={4}>
            <ProductGrid products={getFeatured(products, FEATURED_LIMIT).slice(0, 4)} emptyIcon="star" emptyMessage="No picks yet." />
          </CatalogGate>
        </div>
      </section>

      {ready && <DeskEditorial products={products} />}

      <section className="section section-alt" id="deals" aria-labelledby="dealsTitle">
        <div className="container">
          <SectionHeader
            title="Current offers"
            id="dealsTitle"
            subtitle="The biggest discounts right now. The price on the card is the price you pay."
          />
          <CatalogGate skeletons={4}>
            <ProductGrid products={getDeals(products, DEALS_LIMIT)} emptyIcon="star" emptyMessage="No offers right now." />
          </CatalogGate>
        </div>
      </section>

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
