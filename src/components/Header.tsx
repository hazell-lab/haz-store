import { useEffect, useRef, useState } from "react";
import { Link, type Location, NavLink, useLocation } from "react-router-dom";
import { useUI } from "../context/UIContext.tsx";
import { useCart } from "../hooks/useCart.ts";
import { useTheme } from "../hooks/useTheme.ts";
import { useWishlist } from "../hooks/useWishlist.ts";
import { Icon } from "./Icon.tsx";
import { SearchBar } from "./SearchBar.tsx";
import { hasServer } from "../services/shopServer.ts";
import { DEPARTMENTS, departmentUrl } from "../config.ts";

export function Logo({ className = "logo" }: { className?: string }) {
  return (
    // the visible words are the link name, so speech users can say what they see
    <Link to="/" className={className}>
      <span className="logo-word">Haz</span> <span className="logo-sub">Store</span>
    </Link>
  );
}

function ThemeIcons() {
  return (
    <>
      <Icon name="moon" className="icon-theme-light" />
      <Icon name="sun" className="icon-theme-dark" />
    </>
  );
}

interface HeaderLink {
  to: string;
  label: string;
  page?: boolean;
}

// the shop is its own page, departments open it filtered to their categories
const NAV_LINKS: HeaderLink[] = [
  { to: "/shop", label: "Shop all", page: true },
  ...DEPARTMENTS.map((department) => ({ to: departmentUrl(department), label: department.name })),
];

// "shop all" is current on the unfiltered shop, a department when the shop shows exactly its selection
function getCurrent(location: Location, link: HeaderLink) {
  const [path, rest = ""] = link.to.split(/(?=[?#])/);
  if (location.pathname !== path) {
    return undefined;
  }
  if (link.page) {
    return new URLSearchParams(location.search).has("category") ? undefined : "page";
  }
  return decodeURIComponent(location.search + location.hash) === rest ? "location" : undefined;
}

export function Header() {
  const { totals } = useCart();
  const { count: wishlistCount } = useWishlist();
  const { panel, openPanel } = useUI();
  const { theme, toggle: toggleTheme } = useTheme();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [bump, setBump] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const previousCount = useRef(totals.itemCount);

  // close the menu and search after navigating
  // (adjusted during render, so there is no extra render with the old state)
  const navKey = location.pathname + location.search + location.hash;
  const [lastNavKey, setLastNavKey] = useState(navKey);
  if (navKey !== lastNavKey) {
    setLastNavKey(navKey);
    setMenuOpen(false);
    setSearchOpen(false);
  }

  // border under the header once the page scrolls
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 40);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  // small bump on the bag count when something is added
  useEffect(() => {
    if (totals.itemCount > previousCount.current) {
      setBump(false);
      const frame = requestAnimationFrame(() => setBump(true));
      previousCount.current = totals.itemCount;
      return () => cancelAnimationFrame(frame);
    }
    previousCount.current = totals.itemCount;
    return undefined;
  }, [totals.itemCount]);

  // mobile menu: escape, outside click and leaving the mobile layout close it
  useEffect(() => {
    if (!menuOpen) {
      return undefined;
    }
    document.body.classList.add("no-scroll");
    const media = window.matchMedia("(min-width: 1101px)");
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuToggleRef.current?.focus();
      }
    }
    function onClick(event: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function onMedia(event: MediaQueryListEvent) {
      if (event.matches) setMenuOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    media.addEventListener("change", onMedia);
    return () => {
      // only release the scroll lock if no panel needs it
      if (!document.querySelector(".drawer.open, .filter-panel.open")) {
        document.body.classList.remove("no-scroll");
      }
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
      media.removeEventListener("change", onMedia);
    };
  }, [menuOpen]);

  // search panel: escape closes it and gives focus back
  useEffect(() => {
    if (!searchOpen) {
      return undefined;
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSearchOpen(false);
        searchButtonRef.current?.focus();
      }
    }
    function onClick(event: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [searchOpen]);

  function toggleMenu() {
    if (!menuOpen && headerRef.current) {
      // the panel starts right under the header (the announcement bar may still be visible)
      headerRef.current
        .querySelector<HTMLElement>(".nav-links")
        ?.style.setProperty("--nav-top", headerRef.current.getBoundingClientRect().bottom + "px");
    }
    setSearchOpen(false);
    setMenuOpen((open) => !open);
  }

  // the account lives with the orders, there are no accounts without a server
  const ordersLabel = hasServer() ? "Orders and account" : "Demo orders";
  const themeLabel = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";

  return (
    <header className={"header" + (scrolled ? " is-scrolled" : "")} id="header" ref={headerRef}>
      <div className="container nav">
        <button
          type="button"
          ref={menuToggleRef}
          className="icon-btn menu-toggle"
          onClick={toggleMenu}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
          aria-controls="navLinks"
        >
          <Icon name={menuOpen ? "close" : "menu"} />
        </button>

        <Logo />

        <nav className={"nav-links" + (menuOpen ? " open" : "")} id="navLinks" aria-label="Main navigation">
          {NAV_LINKS.map((link) => (
            <Link key={link.to} to={link.to} aria-current={getCurrent(location, link)}>
              {link.label}
            </Link>
          ))}
          <div className="nav-extra">
            <Link className="nav-extra-btn" to="/#prices">
              <Icon name="shield" /> How prices are checked
            </Link>
            <NavLink className="nav-extra-btn" to="/wishlist">
              <Icon name="heart" /> Wishlist{wishlistCount > 0 ? " (" + wishlistCount + ")" : ""}
            </NavLink>
            <NavLink className="nav-extra-btn" to="/orders">
              <Icon name="user" /> {ordersLabel}
            </NavLink>
            <button type="button" className="nav-extra-btn" onClick={toggleTheme}>
              <ThemeIcons />
              <span className="theme-label">{theme === "dark" ? "Light mode" : "Dark mode"}</span>
            </button>
          </div>
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            ref={searchButtonRef}
            className={"icon-btn" + (searchOpen ? " is-active" : "")}
            onClick={() => {
              setMenuOpen(false);
              setSearchOpen((open) => !open);
            }}
            aria-label="Search products"
            aria-expanded={searchOpen}
            aria-controls="siteSearch"
          >
            <Icon name={searchOpen ? "close" : "search"} />
          </button>
          <button type="button" className="icon-btn hide-md" onClick={toggleTheme} aria-label={themeLabel}>
            <ThemeIcons />
          </button>
          <NavLink to="/orders" className="icon-btn hide-md" aria-label={ordersLabel}>
            <Icon name="user" />
          </NavLink>
          <NavLink
            to="/wishlist"
            className="icon-btn wish-btn"
            aria-label={"Wishlist, " + wishlistCount + (wishlistCount === 1 ? " item" : " items")}
          >
            <Icon name="heart" />
            {wishlistCount > 0 && <span className="badge-count">{wishlistCount}</span>}
          </NavLink>
          <button
            type="button"
            className={"bag-btn" + (bump ? " bump" : "")}
            onClick={() => openPanel("cart")}
            aria-label={"Bag, " + totals.itemCount + (totals.itemCount === 1 ? " item" : " items")}
            aria-expanded={panel === "cart"}
            aria-controls="cartDrawer"
            onAnimationEnd={() => setBump(false)}
          >
            <span className="bag-label">Bag</span>
            <Icon name="bag" />
            {/* the space keeps the visible text ("Bag 2") matching the accessible name */}{" "}
            {totals.itemCount > 0 && (
              <span className="badge-count" data-testid="bag-count">
                {totals.itemCount}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="search-panel" id="siteSearch" hidden={!searchOpen}>
        <div className="container">{searchOpen && <SearchBar autoFocus onDone={() => setSearchOpen(false)} />}</div>
      </div>
    </header>
  );
}
