import { Link } from "react-router-dom";
import { CatalogGate } from "../components/CatalogGate.jsx";
import { Icon } from "../components/Icon.jsx";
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
  const { status, products, categories } = useCatalog();
  const { items: recent } = useRecentlyViewed();
  const ready = status === "ready";

  return (
    <>
      <Hero products={ready ? products : []} loading={status === "loading"} />

      <section className="section section-alt departments" id="categories" aria-labelledby="categoriesTitle">
        <div className="container">
          <SectionHeader
            kicker="Departments"
            title={
              <>
                Seven departments, <em>nothing extra.</em>
              </>
            }
            id="categoriesTitle"
            subtitle="Each one opens the collection already filtered. Hover a name to see what is inside."
          />
          <CatalogGate skeletons={4}>
            <Departments products={products} categories={categories} />
          </CatalogGate>
        </div>
      </section>

      <section className="section" id="featured" aria-labelledby="featuredTitle">
        <div className="container">
          <SectionHeader
            kicker="The Haz edit"
            title={
              <>
                Chosen for <em>the long run.</em>
              </>
            }
            id="featuredTitle"
            subtitle="The products we would buy again, from every corner of the store."
            action={
              <Link to="/shop" className="btn-link">
                View all products <Icon name="arrow" />
              </Link>
            }
          />
          <CatalogGate skeletons={4}>
            <ProductGrid
              products={getFeatured(products, FEATURED_LIMIT)}
              className="featured-grid"
              emptyIcon="star"
              emptyMessage="No featured products yet."
            />
          </CatalogGate>
        </div>
      </section>

      {ready && <DeskEditorial products={products} />}

      <section className="section section-band" id="deals" aria-labelledby="dealsTitle">
        <div className="container">
          <SectionHeader
            kicker="Offers"
            title={
              <>
                Fewer offers, <em>better ones.</em>
              </>
            }
            id="dealsTitle"
            subtitle="The biggest discounts right now, on products we already rate. Prices shown are what you pay."
          />
          <CatalogGate skeletons={4}>
            <ProductGrid
              products={getDeals(products, DEALS_LIMIT)}
              className="deals-grid"
              variant="deal"
              emptyIcon="star"
              emptyMessage="No offers right now."
            />
          </CatalogGate>
        </div>
      </section>

      <Story products={products} categories={categories} ready={ready} />

      {ready && recent.length > 0 && (
        <section className="section section-tight recent" id="recent" aria-labelledby="recentTitle">
          <div className="container">
            <header className="section-header section-header-split">
              <h2 className="section-title section-title-small" id="recentTitle">
                Recently viewed
              </h2>
              <p className="section-subtitle">Products you opened recently, saved on this device.</p>
            </header>
            <ProductGrid products={recent} className="recent-grid" emptyIcon="eye" emptyMessage="You haven't viewed any products yet." />
          </div>
        </section>
      )}
    </>
  );
}
