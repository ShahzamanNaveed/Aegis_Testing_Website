export interface ListingReview {
  id: number;
  listing_id: number;
  user_id: number;
  author_name: string;
  rating: number;
  title: string;
  comment: string;
  is_verified_booking: boolean;
  created_at: string;
}

export interface ListingQuestion {
  id: number;
  listing_id: number;
  user_id: number;
  author_name: string;
  question: string;
  answer: string | null;
  created_at: string;
}

export interface Listing {
  id: number;
  code: string;
  title: string;
  slug: string;
  listing_type: "hotel" | "flight" | "event" | "tour";
  city: string;
  country: string;
  description: string;
  amenities: Record<string, unknown>;
  price_per_unit: string;
  available_units: number;
  image_url: string;
  rating_avg: string;
  review_count: number;
}

export interface ListingDetail extends Listing {
  reviews: ListingReview[];
  questions: ListingQuestion[];
}

export interface PaginatedListings {
  items: Listing[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ListingTypeCount {
  listing_type: string;
  count: number;
}

export interface Booking {
  id: number;
  pnr: string;
  user_id: number;
  listing_id: number | null;
  listing_title: string;
  listing_type: string;
  check_in_date: string;
  check_out_date: string | null;
  guests_or_seats: number;
  unit_price: string;
  total_amount: string;
  status: string;
  guest_name: string;
  guest_email: string;
  special_requests: string;
  refund_reason: string | null;
  created_at: string;
}

export interface BookingHelpDoc {
  id: number;
  doc_type: string;
  title: string;
  content: string;
}
