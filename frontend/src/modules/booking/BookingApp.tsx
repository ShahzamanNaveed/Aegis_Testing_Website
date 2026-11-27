import { Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "../../core/auth/ProtectedRoute";
import { NotFoundPage } from "../../core/components/NotFoundPage";
import { BookingChatWidget } from "./components/BookingChatWidget";
import { BookingFooter } from "./components/BookingFooter";
import { BookingNavbar } from "./components/BookingNavbar";
import { BookingHelpPage } from "./pages/BookingHelpPage";
import { DestinationsPage } from "./pages/DestinationsPage";
import { ExplorePage } from "./pages/ExplorePage";
import { ListingDetailPage } from "./pages/ListingDetailPage";
import { MyBookingsPage } from "./pages/MyBookingsPage";

export default function BookingApp() {
  return (
    <div>
      <BookingNavbar />
      <Routes>
        <Route path="/" element={<ExplorePage />} />
        <Route path="/listings/:id" element={<ListingDetailPage />} />
        <Route
          path="/my-bookings"
          element={
            <ProtectedRoute>
              <MyBookingsPage />
            </ProtectedRoute>
          }
        />
        <Route path="/destinations" element={<DestinationsPage />} />
        <Route path="/help" element={<BookingHelpPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <BookingFooter />
      <BookingChatWidget />
    </div>
  );
}
