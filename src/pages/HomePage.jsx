import { useDeferredValue } from "react";
import { CatalogGate } from "../components/CatalogGate.jsx";
import { ProductGrid } from "../components/ProductGrid.jsx";
import { NEW_IN_LIMIT } from "../config.js";
import { useCatalog } from "../context/CatalogContext.jsx";
import { usePageTitle } from "../hooks/usePageMeta.js";
import { useRecentlyViewed } from "../hooks/useRecentlyViewed.js";
import { getNewest } from "../utils/catalog.js";
import { CloseUp } from "./home/CloseUp.jsx";
import { Collections } from "./home/Collections.jsx";
import { DepartmentIndex } from "./home/DepartmentIndex.jsx";
import { PriceNote } from "./home/PriceNote.jsx";
import { SectionHeader } from "./home/SectionHeader.jsx";
import { Window } from "./home/Window.jsx";
import { Link } from "react-router-dom";

export default function HomePage() {
  usePageTitle("");
  const { status, products } = useCatalog();
  const { items: recent } = useRecentlyViewed();
  const ready = status === "ready";
  // the window goes on screen first, then react builds everything below it in small steps,
  // so a slow phone answers a tap in between
  const below = useDeferredValue(status, "loading");

  return (
    <>
      <Window products={ready ? products : []} loading={status === "loading"} />

      {/* waits for the window above, which is taller once its product is in, so nothing gets pushed down */}
      {below !== "loading" && (
        <section className="section departments" id="categories" aria-labelledby="categoriesTitle">
          <div className="container">
            <SectionHeader
              title="Four departments"
              id="categoriesTitle"
              subtitle="Twenty products on four walls. Pick one to see everything on it."
            />
            <CatalogGate skeletons={4}>
              <DepartmentIndex products={products} />
            </CatalogGate>
          </div>
        </section>
      )}

      {below === "ready" && (
        <section className="section section-alt new-in" id="new" aria-labelledby="newTitle">
          <div className="container">
            <SectionHeader
              title="New in"
              id="newTitle"
              subtitle="The latest additions to the shop, newest first."
              action={
                <Link to="/shop?sort=newest" className="btn-link">
                  See everything by date
                </Link>
              }
            />
            <ProductGrid products={getNewest(products, NEW_IN_LIMIT)} className="newin-grid" leadSizes="(max-width: 1024px) 76vw, 540px" />
          </div>
        </section>
      )}

      {below === "ready" && <CloseUp products={products} />}

      {below === "ready" && <Collections products={products} />}

      {below === "ready" && <PriceNote products={products} />}

      {below === "ready" && recent.length > 0 && (
        <section className="section section-tight recent" id="recent" aria-labelledby="recentTitle">
          <div className="container">
            <SectionHeader title="Recently viewed" id="recentTitle" subtitle="Kept on this device only." />
            <ProductGrid products={recent.slice(0, 4)} emptyIcon="eye" emptyMessage="You haven't viewed any products yet." />
          </div>
        </section>
      )}
    </>
  );
}
