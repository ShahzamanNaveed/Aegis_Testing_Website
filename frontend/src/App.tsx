import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./core/auth/AuthContext";
import { AuthPages } from "./core/auth/AuthPages";
import { GlobalSwitcherBar } from "./core/components/GlobalSwitcherBar";
import { LoadingSpinner } from "./core/components/LoadingSpinner";
import { NotFoundPage } from "./core/components/NotFoundPage";
import { ToastProvider } from "./core/components/Toast";

const EcommerceApp = lazy(() => import("./modules/ecommerce/EcommerceApp"));
const BookingApp = lazy(() => import("./modules/booking/BookingApp"));
const EducationApp = lazy(() => import("./modules/education/EducationApp"));

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <div className="min-h-screen bg-slate-50 text-slate-900">
            <GlobalSwitcherBar />
            <main>
              <Suspense fallback={<LoadingSpinner label="Loading module..." />}>
                <Routes>
                  <Route path="/" element={<Navigate to="/ecommerce" replace />} />
                  <Route path="/auth" element={<AuthPages />} />
                  <Route path="/ecommerce/*" element={<EcommerceApp />} />
                  <Route path="/booking/*" element={<BookingApp />} />
                  <Route path="/education/*" element={<EducationApp />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </main>
          </div>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
