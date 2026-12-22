import { lazy } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout.tsx";
import { AccountProvider } from "./context/AccountContext.tsx";
import { CatalogProvider, type CatalogProviderProps } from "./context/CatalogContext.tsx";
import { StoreProvider } from "./context/StoreContext.tsx";
import { ToastProvider } from "./context/ToastContext.tsx";
import { UIProvider } from "./context/UIContext.tsx";
import HomePage from "./pages/HomePage.tsx";

// the home page loads with the app, other pages load when first visited
const ShopPage = lazy(() => import("./pages/ShopPage.tsx"));
const ProductPage = lazy(() => import("./pages/ProductPage.tsx"));
const CartPage = lazy(() => import("./pages/CartPage.tsx"));
const WishlistPage = lazy(() => import("./pages/WishlistPage.tsx"));
const CheckoutPage = lazy(() => import("./pages/CheckoutPage.tsx"));
const OrdersPage = lazy(() => import("./pages/OrdersPage.tsx"));
const ComparePage = lazy(() => import("./pages/ComparePage.tsx"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage.tsx"));

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="shop" element={<ShopPage />} />
        <Route path="product/:id" element={<ProductPage />} />
        <Route path="cart" element={<CartPage />} />
        <Route path="wishlist" element={<WishlistPage />} />
        <Route path="checkout" element={<CheckoutPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="compare" element={<ComparePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

// providers in one place so tests can reuse them with a memory router
export function AppProviders({ children, initialCatalog, fetcher }: CatalogProviderProps) {
  return (
    <ToastProvider>
      <CatalogProvider initialCatalog={initialCatalog} fetcher={fetcher}>
        <StoreProvider>
          <AccountProvider>
            <UIProvider>{children}</UIProvider>
          </AccountProvider>
        </StoreProvider>
      </CatalogProvider>
    </ToastProvider>
  );
}

// the app lives under /haz-store/ on github pages (vite base), "/" elsewhere
const BASENAME = import.meta.env.BASE_URL.replace(/\/$/, "") || "/";

export default function App() {
  return (
    <BrowserRouter basename={BASENAME}>
      <AppProviders>
        <AppRoutes />
      </AppProviders>
    </BrowserRouter>
  );
}
