import { Suspense, useEffect, useRef } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useCatalog } from "../context/CatalogContext.tsx";
import { useToast } from "../context/ToastContext.tsx";
import { useUI } from "../context/UIContext.tsx";
import { useOnline } from "../hooks/useOnline.ts";
import { CartDrawer } from "./CartDrawer.tsx";
import { Footer } from "./Footer.tsx";
import { Header } from "./Header.tsx";
import { IconSprite } from "./Icon.tsx";
import { LoadingState } from "./States.tsx";
import { Toasts } from "./Toasts.tsx";

// scroll to the top (or to #section) after each navigation, and move focus for screen readers
function useRouteFocus() {
  const location = useLocation();
  const { status } = useCatalog();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    const isFirst = lastPath.current === null;
    const pathChanged = lastPath.current !== location.pathname;
    lastPath.current = location.pathname;

    if (location.hash) {
      // wait until the section exists: the home page builds its lower sections a moment after the window.
      // about two seconds at most, a link to a section that is not there does nothing
      let frame = 0;
      let left = 120;
      const look = () => {
        const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (target) {
          target.scrollIntoView({ behavior: isFirst ? "auto" : "smooth" });
        } else if (left > 0) {
          left -= 1;
          frame = requestAnimationFrame(look);
        }
      };
      frame = requestAnimationFrame(look);
      return () => cancelAnimationFrame(frame);
    }

    // filter changes only touch the query string, so focus stays where it is
    if (!pathChanged) {
      return undefined;
    }
    window.scrollTo(0, 0);
    if (isFirst) {
      return undefined;
    }
    // focus the page heading so keyboard and screen reader users start at the new content
    const frame = requestAnimationFrame(() => {
      const heading = document.querySelector<HTMLElement>("main h1");
      if (heading) {
        heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [location.pathname, location.hash, status]);
}

// say so when the connection drops or comes back, wherever on the page you are
function useConnectionMessage(online: boolean) {
  const { showToast } = useToast();
  const last = useRef(online);

  useEffect(() => {
    if (last.current !== online) {
      last.current = online;
      showToast(online ? "You are back online" : "You are offline. You can keep browsing.");
    }
  }, [online, showToast]);
}

export function Layout() {
  const location = useLocation();
  const { panel, closePanel } = useUI();

  const online = useOnline();

  useRouteFocus();
  useConnectionMessage(online);

  // a page change closes any open panel
  useEffect(() => {
    closePanel();
  }, [location.pathname, closePanel]);

  return (
    <>
      <IconSprite />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="announce" role="region" aria-label="Store announcements">
        {/* the one store-wide note: real products, a store that only pretends to sell them */}
        <p className="container announce-inner">
          {online ? (
            <span>
              Demo store<span className="announce-long">: real products at Malaysian list prices, but nothing is charged or shipped</span>
            </span>
          ) : (
            <span>
              You are offline<span className="announce-long">: products and prices are from your last visit</span>
            </span>
          )}
          <Link to="/#prices" className="announce-link">
            About prices
          </Link>
        </p>
      </div>
      <Header />
      <main id="main">
        <Suspense
          fallback={
            <div className="container page-pad">
              <LoadingState label="Loading page" />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <div className={"overlay" + (panel ? " show" : "")} onClick={closePanel} aria-hidden="true" />
      <CartDrawer />
      <Toasts />
    </>
  );
}
