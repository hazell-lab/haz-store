import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  SpotlightStage,
  SpotlightStagePlaceholder,
  SpotlightTabs,
  SpotlightTabsPlaceholder,
  useSpotlight,
} from "../../components/Spotlight.jsx";
import { SPOTLIGHT_LIMIT } from "../../config.js";
import { pickSpotlight } from "../../utils/catalog.js";

// the test bench: one surface that holds the statement, the product on test and its file.
// the drawing takes most of the bench, the words sit on the same surface instead of in a column beside it
export function Hero({ products, loading }) {
  const spotlightProducts = useMemo(() => pickSpotlight(products, SPOTLIGHT_LIMIT), [products]);
  const spotlight = useSpotlight(spotlightProducts);

  return (
    <section className="hero" id="home" aria-labelledby="heroTitle">
      <div className="container">
        <div className="hero-bench">
          <div className="hero-text">
            <h1 className="hero-title" id="heroTitle">
              Technology, edited.
            </h1>
            <p className="hero-lead">
              Twenty everyday products, each with a plain verdict and notes on what matters after a year of use, not just the first week.
            </p>
            <div className="hero-buttons">
              <Link to="/shop" className="btn btn-primary btn-large">
                Shop all products
              </Link>
              <Link to="/#story" className="btn-link">
                How the long test works
              </Link>
            </div>
          </div>

          {spotlightProducts.length > 0 && <SpotlightStage spotlight={spotlight} />}
          {loading && <SpotlightStagePlaceholder />}

          <div className="hero-index">
            <p className="hero-index-label" id="benchLabel">
              On the bench
            </p>
            {spotlightProducts.length > 0 && <SpotlightTabs spotlight={spotlight} />}
            {loading && <SpotlightTabsPlaceholder count={SPOTLIGHT_LIMIT} />}
          </div>
        </div>
      </div>
    </section>
  );
}
