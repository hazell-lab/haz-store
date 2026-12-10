import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../../components/Icon.jsx";
import {
  SpotlightStage,
  SpotlightStagePlaceholder,
  SpotlightTabs,
  SpotlightTabsPlaceholder,
  useSpotlight,
} from "../../components/Spotlight.jsx";
import { SPOTLIGHT_LIMIT } from "../../config.js";
import { pickSpotlight } from "../../utils/catalog.js";

// asymmetric hero: the statement and an index of three products on the left,
// the selected product large on the right
export function Hero({ products, loading }) {
  const spotlightProducts = useMemo(() => pickSpotlight(products, SPOTLIGHT_LIMIT), [products]);
  const spotlight = useSpotlight(spotlightProducts);

  return (
    <section className="hero" id="home" aria-labelledby="heroTitle">
      <div className="container hero-inner">
        <div className="hero-text">
          <p className="kicker reveal">The winter edit, 2026</p>
          <h1 className="hero-title reveal" id="heroTitle">
            Technology, <em>edited.</em>
          </h1>
          <p className="hero-lead reveal">
            Twenty pieces of everyday technology, chosen for how they feel to use years from now. Laptops, phones, audio and the small
            things on your desk.
          </p>
          <div className="hero-buttons reveal">
            <Link to="/shop" className="btn btn-primary btn-large">
              Shop the collection <Icon name="arrow" />
            </Link>
            <Link to="/#deals" className="btn-link">
              This season&rsquo;s offers
            </Link>
          </div>
          <div className="hero-index reveal">
            <p className="hero-index-label">In the spotlight</p>
            {spotlightProducts.length > 0 && <SpotlightTabs spotlight={spotlight} />}
            {loading && <SpotlightTabsPlaceholder count={SPOTLIGHT_LIMIT} />}
          </div>
        </div>
        {spotlightProducts.length > 0 && <SpotlightStage spotlight={spotlight} />}
        {loading && <SpotlightStagePlaceholder />}
      </div>
    </section>
  );
}
