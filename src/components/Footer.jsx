import { Link } from "react-router-dom";
import { FREE_SHIPPING_LIMIT, SHIPPING_FEE } from "../config.js";
import { Icon } from "./Icon.jsx";
import { Logo } from "./Header.jsx";

// store promises shown on every page, all of them true for the demo store
const SERVICES = [
  { icon: "truck", title: "Free delivery", text: "On orders RM" + FREE_SHIPPING_LIMIT + " and above" },
  { icon: "return", title: "14-day returns", text: "Changed your mind? Send it back" },
  { icon: "shield", title: "1-year warranty", text: "On everything we sell" },
  { icon: "card", title: "Demo checkout", text: "No payment is ever taken" },
];

const DEPARTMENTS = [
  { to: "/shop", label: "Shop all" },
  { to: "/shop?category=Headphones", label: "Audio" },
  { to: "/shop?category=Laptops", label: "Computing" },
  { to: "/shop?category=Smartphones,Smartwatches", label: "Phones & watches" },
  { to: "/shop?category=Keyboards,Mice,Accessories", label: "Desk" },
];

export function Footer() {
  return (
    <footer className="footer">
      <ul className="footer-service container" aria-label="Store promises">
        {SERVICES.map((item) => (
          <li key={item.title}>
            <Icon name={item.icon} />
            <span>
              <strong>{item.title}</strong>
              {item.text}
            </span>
          </li>
        ))}
      </ul>

      <div className="container">
        <div className="footer-top">
          <p className="footer-statement">
            Fewer things, <em>chosen better.</em>
          </p>
          <Link to="/shop" className="btn btn-invert">
            Shop the collection <Icon name="arrow" />
          </Link>
        </div>

        <div className="footer-grid">
          <div className="footer-brand">
            <Logo className="logo logo-footer" />
            <p>A small, edited range of laptops, phones, audio and desk essentials, priced in ringgit and explained plainly.</p>
          </div>

          <nav className="footer-col" aria-labelledby="footerShop">
            <h2 id="footerShop">Shop</h2>
            <ul>
              {DEPARTMENTS.map((link) => (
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
          <p className="footer-meta">Prices in Malaysian ringgit (RM). Demo shop: no real orders, payments or deliveries.</p>
        </div>
      </div>
    </footer>
  );
}
