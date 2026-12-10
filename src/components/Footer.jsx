import { Link } from "react-router-dom";
import { DEPARTMENTS, FREE_SHIPPING_LIMIT, SHIPPING_FEE, departmentUrl } from "../config.js";
import { Logo } from "./Header.jsx";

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
            <p className="footer-statement">Twenty products, each one written up as if we had lived with it for a year.</p>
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
                <Link to="/#story">Our story</Link>
              </li>
            </ul>
          </nav>

          <div className="footer-col">
            <h2>Delivery and returns</h2>
            <ul className="footer-facts">
              <li>
                Free delivery from RM{FREE_SHIPPING_LIMIT}, otherwise a flat RM{SHIPPING_FEE}.
              </li>
              <li>Returns within 14 days of delivery.</li>
              <li>Every product carries a 1-year warranty.</li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>&copy; 2026 Haz Store. A fictional store built by Muhamad Hazim Aqil as a front-end portfolio project.</p>
          <p>Products, specifications, ratings and reviews are sample content. Drawings are original. Prices in Malaysian ringgit (RM).</p>
        </div>
      </div>
    </footer>
  );
}
