import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Building2, Compass, MapPin, Plane, Star, Ticket } from "lucide-react";
import { LoadingSpinner } from "../../../core/components/LoadingSpinner";
import { useToast } from "../../../core/components/Toast";
import { bookingApi } from "../api";
import type { Listing, ListingTypeCount } from "../types";

const TYPE_META: Record<string, { label: string; unitLabel: string; icon: typeof Building2 }> = {
  hotel: { label: "Hotels & Stays", unitLabel: "night", icon: Building2 },
  flight: { label: "Flights", unitLabel: "seat", icon: Plane },
  event: { label: "Events & Concerts", unitLabel: "ticket", icon: Ticket },
  tour: { label: "Tours & Activities", unitLabel: "guest", icon: Compass },
};

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [listings, setListings] = useState<Listing[]>([]);
  const [types, setTypes] = useState<ListingTypeCount[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const { showToast } = useToast();

  const search = searchParams.get("search") ?? "";
  const listingType = searchParams.get("type") ?? "";
  const priceBand = searchParams.get("price") ?? "";
  const sortBy = (searchParams.get("sort_by") as "newest" | "price_asc" | "price_desc" | "rating") || "newest";
  const page = Number(searchParams.get("page") ?? "1") || 1;

  const priceBounds =
    priceBand === "under100"
      ? { max_price: "100" }
      : priceBand === "100to250"
        ? { min_price: "100", max_price: "250" }
        : priceBand === "over250"
          ? { min_price: "250" }
          : {};

  useEffect(() => {
    bookingApi.listListingTypes().then(setTypes).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    bookingApi
      .listListings({
        search,
        listing_type: listingType,
        ...priceBounds,
        sort_by: sortBy,
        page,
        page_size: 9,
      })
      .then((res) => {
        if (cancelled) return;
        setListings(res.items);
        setTotalPages(res.total_pages);
      })
      .catch((err) => {
        if (!cancelled) {
          showToast(err instanceof Error ? err.message : "Failed to load listings", "error");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [search, listingType, priceBand, sortBy, page, showToast]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.set("page", "1");
    setSearchParams(next);
  };

  return (
    <div className="min-h-[calc(100vh-112px)] bg-slate-50">
      {/* Clean Hospitality Banner */}
      {!search && !listingType && (
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-10 md:py-12">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
              Verified Stays · Direct Flights · Live Events
            </p>
            <h1 className="mt-2 max-w-2xl text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Book your next stay, flight, or experience with instant confirmation.
            </h1>
            <p className="mt-3 max-w-xl text-sm text-slate-600">
              Free cancellation up to 48 hours before check-in on hotels and tours. Zero hidden
              booking fees.
            </p>
          </div>
        </section>
      )}

      <div className="mx-auto max-w-7xl px-4 py-8">
        {/* Category Tabs & Sort */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => updateParam("type", "")}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                listingType === ""
                  ? "bg-teal-700 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-teal-600"
              }`}
            >
              All ({types.reduce((acc, t) => acc + t.count, 0)})
            </button>
            {types.map((t) => {
              const meta = TYPE_META[t.listing_type];
              const Icon = meta?.icon ?? Compass;
              return (
                <button
                  key={t.listing_type}
                  onClick={() => updateParam("type", t.listing_type)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition ${
                    listingType === t.listing_type
                      ? "bg-teal-700 text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:border-teal-600"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{meta?.label ?? t.listing_type}</span>
                  <span className="opacity-75">({t.count})</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {search && (
              <button
                onClick={() => updateParam("search", "")}
                className="text-xs font-medium text-slate-500 underline hover:text-slate-900"
              >
                Clear &ldquo;{search}&rdquo;
              </button>
            )}
            <select
              value={priceBand}
              onChange={(e) => updateParam("price", e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-teal-700 focus:outline-none"
            >
              <option value="">Price: All</option>
              <option value="under100">Under $100</option>
              <option value="100to250">$100 – $250</option>
              <option value="over250">$250+</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => updateParam("sort_by", e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-teal-700 focus:outline-none"
            >
              <option value="newest">Sort: Recommended</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Guest Rating</option>
            </select>
          </div>
        </div>

        {/* Listings Grid */}
        {loading ? (
          <LoadingSpinner label="Searching availability..." />
        ) : listings.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-base font-medium text-slate-800">No listings matched your search.</p>
            <button
              onClick={() => setSearchParams({})}
              className="mt-4 rounded-full border border-slate-300 bg-white px-5 py-2 text-xs font-medium text-slate-800 hover:border-teal-700"
            >
              Show all listings
            </button>
          </div>
        ) : (
          <>
            <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {listings.map((item) => {
                const meta = TYPE_META[item.listing_type] ?? {
                  label: item.listing_type,
                  unitLabel: "unit",
                };
                return (
                  <Link
                    key={item.id}
                    to={`/booking/listings/${item.id}`}
                    className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-teal-600 hover:shadow-md"
                  >
                    <div>
                      <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                        <img
                          src={item.image_url || "https://via.placeholder.com/600x380?text=Listing"}
                          alt={item.title}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                        />
                        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-slate-800 shadow-sm">
                          {item.listing_type}
                        </span>
                      </div>

                      <div className="p-4">
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-teal-700" />
                            {item.city}, {item.country}
                          </span>
                          <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {item.rating_avg}
                            <span className="text-slate-400">({item.review_count})</span>
                          </span>
                        </div>

                        <h2 className="mt-2 line-clamp-2 text-base font-semibold text-slate-900 group-hover:text-teal-800">
                          {item.title}
                        </h2>
                        <p className="mt-1.5 line-clamp-2 text-xs text-slate-500">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
                      <div>
                        <span className="text-lg font-bold tabular-nums text-slate-900">
                          ${item.price_per_unit}
                        </span>
                        <span className="text-xs text-slate-500"> / {meta.unitLabel}</span>
                      </div>
                      <span className="text-xs font-medium text-teal-700">
                        {item.available_units > 0 ? `${item.available_units} available` : "Sold out"}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-2">
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => updateParam("page", String(p))}
                    className={`h-9 w-9 rounded-full text-xs font-medium ${
                      p === page
                        ? "bg-teal-700 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-teal-700"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
