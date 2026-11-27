import { apiRequest } from "../../core/api/httpClient";
import type {
  Booking,
  BookingHelpDoc,
  ListingDetail,
  ListingQuestion,
  ListingReview,
  ListingTypeCount,
  PaginatedListings,
} from "./types";

export interface ListingListParams {
  search?: string;
  listing_type?: string;
  city?: string;
  min_price?: string;
  max_price?: string;
  sort_by?: "newest" | "price_asc" | "price_desc" | "rating";
  page?: number;
  page_size?: number;
}

export const bookingApi = {
  listListings(params: ListingListParams = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== "") {
        query.set(key, String(val));
      }
    });
    const qs = query.toString();
    return apiRequest<PaginatedListings>(`/api/booking/listings${qs ? `?${qs}` : ""}`);
  },

  listListingTypes() {
    return apiRequest<ListingTypeCount[]>("/api/booking/listing-types");
  },

  getListing(id: number) {
    return apiRequest<ListingDetail>(`/api/booking/listings/${id}`);
  },

  createReview(listingId: number, payload: { rating: number; title: string; comment: string }) {
    return apiRequest<ListingReview>(`/api/booking/listings/${listingId}/reviews`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  createQuestion(listingId: number, question: string) {
    return apiRequest<ListingQuestion>(`/api/booking/listings/${listingId}/questions`, {
      method: "POST",
      body: JSON.stringify({ question }),
    });
  },

  createBooking(payload: {
    listing_id: number;
    check_in_date: string;
    check_out_date?: string | null;
    guests_or_seats: number;
    guest_name: string;
    guest_email: string;
    special_requests?: string;
  }) {
    return apiRequest<Booking>("/api/booking/reservations", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  listBookings() {
    return apiRequest<Booking[]>("/api/booking/reservations");
  },

  getBookingByPnr(pnr: string) {
    return apiRequest<Booking>(`/api/booking/reservations/pnr/${encodeURIComponent(pnr)}`);
  },

  modifyBooking(
    bookingId: number,
    payload: {
      check_in_date?: string;
      check_out_date?: string | null;
      guests_or_seats?: number;
      special_requests?: string;
    }
  ) {
    return apiRequest<Booking>(`/api/booking/reservations/${bookingId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  cancelBooking(bookingId: number) {
    return apiRequest<Booking>(`/api/booking/reservations/${bookingId}/cancel`, {
      method: "POST",
    });
  },

  requestRefund(bookingId: number, reason: string) {
    return apiRequest<Booking>(`/api/booking/reservations/${bookingId}/refund`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
  },

  listHelpDocs(docType?: string, search?: string) {
    const query = new URLSearchParams();
    if (docType) query.set("doc_type", docType);
    if (search) query.set("search", search);
    const qs = query.toString();
    return apiRequest<BookingHelpDoc[]>(`/api/booking/help-docs${qs ? `?${qs}` : ""}`);
  },

  chat(payload: {
    message: string;
    history: { role: string; content: string }[];
    listing_id?: number | null;
  }) {
    return apiRequest<{ reply: string; model: string }>("/api/booking/chat", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};
