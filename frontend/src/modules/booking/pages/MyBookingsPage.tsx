import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, RotateCcw, Search, Ticket, XCircle } from "lucide-react";
import { LoadingSpinner } from "../../../core/components/LoadingSpinner";
import { useToast } from "../../../core/components/Toast";
import { bookingApi } from "../api";
import type { Booking } from "../types";

const STATUS_STYLE: Record<string, string> = {
  confirmed: "bg-teal-50 text-teal-800 border-teal-200",
  modified: "bg-blue-50 text-blue-700 border-blue-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-slate-100 text-slate-600 border-slate-200",
  refund_requested: "bg-amber-50 text-amber-800 border-amber-200",
};

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [pnrLookup, setPnrLookup] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editCheckIn, setEditCheckIn] = useState("");
  const [editCheckOut, setEditCheckOut] = useState("");
  const [editUnits, setEditUnits] = useState(1);
  const [refundId, setRefundId] = useState<number | null>(null);
  const [refundReason, setRefundReason] = useState("");

  const { showToast } = useToast();

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await bookingApi.listBookings();
      setBookings(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load bookings", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handlePnrSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pnrLookup.trim()) {
      await loadBookings();
      return;
    }
    setLoading(true);
    try {
      const found = await bookingApi.getBookingByPnr(pnrLookup.trim());
      setBookings([found]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "PNR not found", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveModify = async (b: Booking) => {
    try {
      await bookingApi.modifyBooking(b.id, {
        check_in_date: editCheckIn || undefined,
        check_out_date: b.listing_type === "hotel" ? editCheckOut || undefined : null,
        guests_or_seats: editUnits,
      });
      setEditingId(null);
      showToast("Reservation updated");
      await loadBookings();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update reservation", "error");
    }
  };

  const handleCancel = async (bookingId: number) => {
    try {
      await bookingApi.cancelBooking(bookingId);
      showToast("Reservation cancelled");
      await loadBookings();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not cancel reservation", "error");
    }
  };

  const handleRefund = async (bookingId: number) => {
    if (!refundReason.trim()) return;
    try {
      await bookingApi.requestRefund(bookingId, refundReason);
      setRefundId(null);
      setRefundReason("");
      showToast("Refund request submitted");
      await loadBookings();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not request refund", "error");
    }
  };

  if (loading) return <LoadingSpinner label="Loading your reservations..." />;

  return (
    <div className="min-h-[calc(100vh-112px)] bg-slate-50 py-10">
      <div className="mx-auto max-w-5xl px-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Bookings</h1>

          <form onSubmit={handlePnrSearch} className="flex gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={pnrLookup}
                onChange={(e) => setPnrLookup(e.target.value)}
                placeholder="Lookup by PNR (e.g. PNR-DEMO26)"
                className="rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs uppercase focus:border-teal-700 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-teal-800"
            >
              Find
            </button>
            {pnrLookup && (
              <button
                type="button"
                onClick={() => {
                  setPnrLookup("");
                  void loadBookings();
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-600"
              >
                All
              </button>
            )}
          </form>
        </div>

        {bookings.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <Ticket className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-base font-medium text-slate-800">No reservations found.</p>
            <Link
              to="/booking"
              className="mt-5 inline-block rounded-full bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
            >
              Explore Stays &amp; Flights
            </Link>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-slate-50 px-6 py-4">
                  <div className="flex flex-wrap gap-6 text-xs">
                    <div>
                      <span className="block uppercase tracking-wider text-slate-400">PNR</span>
                      <span className="font-mono font-bold text-slate-900">{b.pnr}</span>
                    </div>
                    <div>
                      <span className="block uppercase tracking-wider text-slate-400">Type</span>
                      <span className="font-medium capitalize text-slate-700">{b.listing_type}</span>
                    </div>
                    <div>
                      <span className="block uppercase tracking-wider text-slate-400">Total</span>
                      <span className="font-bold tabular-nums text-slate-900">${b.total_amount}</span>
                    </div>
                  </div>

                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
                      STATUS_STYLE[b.status] ?? "bg-slate-100 text-slate-700 border-slate-200"
                    }`}
                  >
                    {b.status.replace(/_/g, " ")}
                  </span>
                </div>

                <div className="p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      {b.listing_id ? (
                        <Link
                          to={`/booking/listings/${b.listing_id}`}
                          className="text-base font-semibold text-slate-900 hover:text-teal-800 hover:underline"
                        >
                          {b.listing_title}
                        </Link>
                      ) : (
                        <h2 className="text-base font-semibold text-slate-900">{b.listing_title}</h2>
                      )}
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-600">
                        <Calendar className="h-3.5 w-3.5 text-teal-700" />
                        <span>
                          {b.check_in_date}
                          {b.check_out_date ? ` → ${b.check_out_date}` : ""}
                        </span>
                        <span>·</span>
                        <span>
                          {b.guests_or_seats}{" "}
                          {b.listing_type === "hotel" ? "room(s)" : "guest(s)/seat(s)"}
                        </span>
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Guest: {b.guest_name} ({b.guest_email})
                      </p>
                      {b.special_requests && (
                        <p className="mt-1 text-xs text-slate-500">Note: {b.special_requests}</p>
                      )}
                      {b.refund_reason && (
                        <p className="mt-1 text-xs text-amber-800">
                          Refund reason: {b.refund_reason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {(b.status === "confirmed" || b.status === "modified") && (
                      <>
                        <button
                          onClick={() => {
                            setEditingId(b.id);
                            setEditCheckIn(b.check_in_date);
                            setEditCheckOut(b.check_out_date ?? "");
                            setEditUnits(b.guests_or_seats);
                          }}
                          className="rounded-full border border-slate-300 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:border-teal-700"
                        >
                          Modify Dates / Guests
                        </button>
                        <button
                          onClick={() => handleCancel(b.id)}
                          className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Cancel Booking
                        </button>
                      </>
                    )}

                    {(b.status === "cancelled" || b.status === "completed") && (
                      <button
                        onClick={() => setRefundId(b.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-300 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:border-teal-700"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Request Refund
                      </button>
                    )}
                  </div>

                  {editingId === b.id && (
                    <div className="mt-4 flex flex-wrap items-end gap-3 rounded-xl bg-slate-50 p-4 border border-slate-200">
                      <div>
                        <label className="block text-[11px] font-semibold uppercase text-slate-500">
                          Check-in
                        </label>
                        <input
                          type="date"
                          value={editCheckIn}
                          onChange={(e) => setEditCheckIn(e.target.value)}
                          className="mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      {b.listing_type === "hotel" && (
                        <div>
                          <label className="block text-[11px] font-semibold uppercase text-slate-500">
                            Check-out
                          </label>
                          <input
                            type="date"
                            value={editCheckOut}
                            onChange={(e) => setEditCheckOut(e.target.value)}
                            className="mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      )}
                      <div>
                        <label className="block text-[11px] font-semibold uppercase text-slate-500">
                          Units
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={editUnits}
                          onChange={(e) => setEditUnits(Number(e.target.value))}
                          className="mt-1 w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <button
                        onClick={() => handleSaveModify(b)}
                        className="rounded-lg bg-teal-700 px-4 py-1.5 text-xs font-medium text-white"
                      >
                        Save Changes
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  {refundId === b.id && (
                    <div className="mt-4 flex gap-2">
                      <input
                        type="text"
                        value={refundReason}
                        onChange={(e) => setRefundReason(e.target.value)}
                        placeholder="Reason for refund request..."
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                      />
                      <button
                        onClick={() => handleRefund(b.id)}
                        className="rounded-lg bg-teal-700 px-4 py-1.5 text-xs font-medium text-white"
                      >
                        Submit Refund
                      </button>
                      <button
                        onClick={() => setRefundId(null)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
