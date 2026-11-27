import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, MapPin, MessageSquare, ShieldCheck, Star } from "lucide-react";
import { useAuth } from "../../../core/auth/AuthContext";
import { LoadingSpinner } from "../../../core/components/LoadingSpinner";
import { useToast } from "../../../core/components/Toast";
import { bookingApi } from "../api";
import type { ListingDetail } from "../types";

function formatDateInput(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split("T")[0];
}

export function ListingDetailPage() {
  const { id } = useParams();
  const listingId = Number(id);
  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  // Booking form state
  const [checkIn, setCheckIn] = useState(formatDateInput(7));
  const [checkOut, setCheckOut] = useState(formatDateInput(10));
  const [units, setUnits] = useState(1);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");
  const [submittingBooking, setSubmittingBooking] = useState(false);

  // Review form
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  // Question form
  const [questionText, setQuestionText] = useState("");
  const [submittingQuestion, setSubmittingQuestion] = useState(false);

  useEffect(() => {
    if (user) {
      setGuestName((prev) => prev || user.name);
      setGuestEmail((prev) => prev || user.email);
    }
  }, [user]);

  const loadListing = useCallback(async () => {
    if (!listingId) return;
    setLoading(true);
    try {
      const data = await bookingApi.getListing(listingId);
      setListing(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Listing not found", "error");
    } finally {
      setLoading(false);
    }
  }, [listingId, showToast]);

  useEffect(() => {
    void loadListing();
  }, [loadListing]);

  const computeEstimatedTotal = (): { nights: number; total: number } => {
    if (!listing) return { nights: 1, total: 0 };
    const unitPrice = Number(listing.price_per_unit);
    if (listing.listing_type === "hotel") {
      const start = new Date(checkIn);
      const end = new Date(checkOut);
      const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      const nights = Math.max(1, diff);
      return { nights, total: unitPrice * nights * units };
    }
    return { nights: 1, total: unitPrice * units };
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listing) return;
    if (!user) {
      navigate("/auth", { state: { from: `/booking/listings/${listing.id}` } });
      return;
    }
    setSubmittingBooking(true);
    try {
      const booking = await bookingApi.createBooking({
        listing_id: listing.id,
        check_in_date: checkIn,
        check_out_date: listing.listing_type === "hotel" ? checkOut : null,
        guests_or_seats: units,
        guest_name: guestName,
        guest_email: guestEmail,
        special_requests: specialRequests,
      });
      showToast(`Confirmed! PNR: ${booking.pnr}`);
      navigate("/booking/my-bookings");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Booking failed", "error");
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listing) return;
    if (!user) {
      navigate("/auth", { state: { from: `/booking/listings/${listing.id}` } });
      return;
    }
    setSubmittingReview(true);
    try {
      await bookingApi.createReview(listing.id, {
        rating,
        title: reviewTitle,
        comment: reviewComment,
      });
      setReviewTitle("");
      setReviewComment("");
      showToast("Review submitted");
      await loadListing();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to submit review", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listing) return;
    if (!user) {
      navigate("/auth", { state: { from: `/booking/listings/${listing.id}` } });
      return;
    }
    setSubmittingQuestion(true);
    try {
      await bookingApi.createQuestion(listing.id, questionText);
      setQuestionText("");
      showToast("Question posted");
      await loadListing();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to post question", "error");
    } finally {
      setSubmittingQuestion(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading listing..." />;
  if (!listing) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-slate-600">Listing not found.</p>
        <Link to="/booking" className="mt-4 inline-block text-sm font-medium underline">
          Back to Explore
        </Link>
      </div>
    );
  }

  const { nights, total } = computeEstimatedTotal();

  return (
    <div className="min-h-[calc(100vh-112px)] bg-slate-50 py-8">
      <div className="mx-auto max-w-6xl px-4">
        <Link
          to="/booking"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Explore
        </Link>

        <div className="mt-5 grid gap-8 lg:grid-cols-12">
          {/* Left Column: Photo, Details, Reviews, Q&A */}
          <div className="space-y-8 lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="aspect-[16/10] bg-slate-100">
                <img
                  src={listing.image_url || "https://via.placeholder.com/800x500"}
                  alt={listing.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-teal-800">
                    {listing.listing_type} · {listing.code}
                  </span>
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-slate-900">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    {listing.rating_avg}{" "}
                    <span className="font-normal text-slate-400">({listing.review_count})</span>
                  </span>
                </div>

                <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                  {listing.title}
                </h1>
                <p className="mt-1 inline-flex items-center gap-1 text-sm text-slate-500">
                  <MapPin className="h-4 w-4 text-teal-700" />
                  {listing.city}, {listing.country}
                </p>

                <p className="mt-4 text-sm leading-relaxed text-slate-600">{listing.description}</p>

                {Object.keys(listing.amenities || {}).length > 0 && (
                  <div className="mt-6 border-t border-slate-100 pt-5">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Included Amenities &amp; Details
                    </h2>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {Object.entries(listing.amenities).map(([k, v]) => (
                        <span
                          key={k}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
                        >
                          <span className="capitalize">{k.replace(/_/g, " ")}</span>
                          {typeof v === "boolean" ? "" : `: ${String(v)}`}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Guest Reviews */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-semibold text-slate-900">
                Guest Reviews ({listing.reviews.length})
              </h2>

              <form
                onSubmit={handleReviewSubmit}
                className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Leave a Review
                  </span>
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>
                        {r} Stars
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  required
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Summary (e.g., Spotless rooms and great location)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                />
                <textarea
                  required
                  rows={2}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share details of your stay or experience..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="rounded-full bg-teal-700 px-4 py-1.5 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-50"
                >
                  {submittingReview ? "Posting..." : "Post Review"}
                </button>
              </form>

              <div className="mt-5 divide-y divide-slate-100">
                {listing.reviews.length === 0 ? (
                  <p className="py-5 text-sm text-slate-500">No reviews yet.</p>
                ) : (
                  listing.reviews.map((rev) => (
                    <div key={rev.id} className="py-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {rev.author_name}
                          </span>
                          {rev.is_verified_booking && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-800">
                              <ShieldCheck className="h-3 w-3" /> Verified Guest
                            </span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {rev.rating}/5
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-slate-900">{rev.title}</p>
                      <p className="mt-1 text-sm text-slate-600">{rev.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Listing Q&A */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-teal-700" />
                <h2 className="text-lg font-semibold text-slate-900">
                  Property &amp; Venue Q&amp;A ({listing.questions.length})
                </h2>
              </div>

              <form onSubmit={handleQuestionSubmit} className="mt-4 flex gap-2">
                <input
                  type="text"
                  required
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="Ask about check-in, shuttle, accessibility..."
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submittingQuestion}
                  className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800"
                >
                  Ask
                </button>
              </form>

              <div className="mt-5 divide-y divide-slate-100">
                {listing.questions.length === 0 ? (
                  <p className="py-5 text-sm text-slate-500">No questions yet.</p>
                ) : (
                  listing.questions.map((q) => (
                    <div key={q.id} className="py-4">
                      <p className="text-sm font-medium text-slate-900">Q: {q.question}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">Asked by {q.author_name}</p>
                      {q.answer ? (
                        <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700" />
                          <span>{q.answer}</span>
                        </div>
                      ) : (
                        <p className="mt-2 text-xs italic text-slate-400">Awaiting host response</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          {/* Right Column: Sticky Reservation Card */}
          <div className="lg:col-span-5">
            <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="text-2xl font-bold tabular-nums text-slate-900">
                    ${listing.price_per_unit}
                  </span>
                  <span className="text-sm text-slate-500">
                    {" "}
                    / {listing.listing_type === "hotel" ? "night" : "person"}
                  </span>
                </div>
                <span className="text-xs font-medium text-teal-700">
                  {listing.available_units} available
                </span>
              </div>

              <form onSubmit={handleBook} className="mt-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {listing.listing_type === "hotel" ? "Check-in" : "Date"}
                    </label>
                    <input
                      type="date"
                      required
                      min={formatDateInput(0)}
                      value={checkIn}
                      onChange={(e) => {
                        const nextIn = e.target.value;
                        setCheckIn(nextIn);
                        if (nextIn >= checkOut) {
                          const d = new Date(nextIn);
                          d.setDate(d.getDate() + 1);
                          setCheckOut(d.toISOString().split("T")[0]);
                        }
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                    />
                  </div>
                  {listing.listing_type === "hotel" && (
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Check-out
                      </label>
                      <input
                        type="date"
                        required
                        min={checkIn}
                        value={checkOut}
                        onChange={(e) => setCheckOut(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {listing.listing_type === "hotel" ? "Rooms" : "Guests / Seats"}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, Math.min(20, listing.available_units))}
                    value={units}
                    onChange={(e) => setUnits(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Guest Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Sara Khan"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Confirmation Email
                  </label>
                  <input
                    type="email"
                    required
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Special Requests
                  </label>
                  <input
                    type="text"
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    placeholder="High floor, aisle seat, dietary note..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-base font-bold text-slate-900">
                  <span>
                    Estimated Total
                    {listing.listing_type === "hotel" ? ` (${nights} nights)` : ""}
                  </span>
                  <span className="tabular-nums">${total.toFixed(2)}</span>
                </div>

                <button
                  type="submit"
                  disabled={listing.available_units === 0 || submittingBooking}
                  className="w-full rounded-xl bg-teal-700 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:bg-slate-300"
                >
                  {listing.available_units === 0
                    ? "Sold Out"
                    : submittingBooking
                      ? "Confirming..."
                      : "Reserve Now"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
