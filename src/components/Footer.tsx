import { Link } from "react-router-dom";
import { DEPARTMENTS, FREE_SHIPPING_LIMIT, SHIPPING_FEE, departmentUrl } from "../config.ts";
import { Logo } from "./Header.tsx";
import { InstallApp } from "./InstallApp.tsx";

const SHOP_LINKS = [
  { to: "/shop", label: "Shop all" },
  ...DEPARTMENTS.map((department) => ({ to: departmentUrl(department), label: department.name })),
];

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Logo className="logo logo-footer" />
            <p className="footer-statement">Twenty products we would buy ourselves, shown in their makers&rsquo; own photographs.</p>
          </div>

          <nav className="footer-col" aria-labelledby="footerShop">
            <h2 id="footerShop">Shop</h2>
            <ul>
              {SHOP_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav className="footer-col" aria-labelledby="footerAccount">
            <h2 id="footerAccount">Your store</h2>
            <ul>
              <li>
                <Link to="/cart">Bag</Link>
              </li>
              <li>
                <Link to="/wishlist">Wishlist</Link>
              </li>
              <li>
                <Link to="/compare">Compare</Link>
              </li>
              <li>
                <Link to="/orders">Demo orders</Link>
              </li>
              <li>
                <Link to="/#prices">How prices are checked</Link>
              </li>
              <InstallApp />
            </ul>
          </nav>

          <div className="footer-col">
            <h2>Delivery and returns</h2>
            <ul className="footer-facts">
              <li>
                Free delivery from RM{FREE_SHIPPING_LIMIT}, otherwise a flat RM{SHIPPING_FEE}.
              </li>
              <li>Returns within 14 days of delivery.</li>
              <li>Warranty as offered by each brand in Malaysia.</li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>
            &copy; 2026 Haz Store. A demo store built by Muhamad Hazim Aqil as a front-end portfolio project. Nothing is sold or shipped.
          </p>
          <p>
            Product names, photographs and trademarks belong to their makers. Prices in Malaysian ringgit (RM), checked against each
            brand&rsquo;s Malaysian store in December 2026; stock levels are made up for the demo.
          </p>
        </div>
      </div>
      {/* the name over the door, set as wide as the shop */}
      <p className="footer-sign" aria-hidden="true">
        Haz Store
      </p>
    </footer>
  );
}
