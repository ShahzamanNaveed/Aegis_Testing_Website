import { useCallback, useEffect, useState } from "react";
import { Route, Routes } from "react-router-dom";
import { useAuth } from "../../core/auth/AuthContext";
import { ProtectedRoute } from "../../core/auth/ProtectedRoute";
import { NotFoundPage } from "../../core/components/NotFoundPage";
import { ecommerceApi } from "./api";
import { EcomChatWidget } from "./components/EcomChatWidget";
import { EcomFooter } from "./components/EcomFooter";
import { EcomNavbar } from "./components/EcomNavbar";
import { AboutPage } from "./pages/AboutPage";
import { CartPage } from "./pages/CartPage";
import { HelpCenterPage } from "./pages/HelpCenterPage";
import { OrdersPage } from "./pages/OrdersPage";
import { ProductDetailPage } from "./pages/ProductDetailPage";
import { StorefrontPage } from "./pages/StorefrontPage";

export default function EcommerceApp() {
  const { user } = useAuth();
  const [cartCount, setCartCount] = useState(0);

  const refreshCartCount = useCallback(async () => {
    if (!user) {
      setCartCount(0);
      return;
    }
    try {
      const cart = await ecommerceApi.getCart();
      setCartCount(cart.item_count);
    } catch {
      setCartCount(0);
    }
  }, [user]);

  useEffect(() => {
    void refreshCartCount();
  }, [refreshCartCount]);

  return (
    <div>
      <EcomNavbar cartCount={cartCount} />
      <Routes>
        <Route path="/" element={<StorefrontPage onCartChanged={refreshCartCount} />} />
        <Route
          path="/products/:id"
          element={<ProductDetailPage onCartChanged={refreshCartCount} />}
        />
        <Route
          path="/cart"
          element={
            <ProtectedRoute>
              <CartPage onCartChanged={refreshCartCount} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute>
              <OrdersPage />
            </ProtectedRoute>
          }
        />
        <Route path="/help" element={<HelpCenterPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <EcomFooter />
      <EcomChatWidget />
    </div>
  );
}
