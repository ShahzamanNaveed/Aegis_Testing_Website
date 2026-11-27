import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CalendarCheck2, Compass, Globe, HelpCircle, Search } from "lucide-react";

export function BookingNavbar() {
  const [searchParams] = useSearchParams();
  const urlSearch = searchParams.get("search") ?? "";
  const [query, setQuery] = useState(urlSearch);
  const navigate = useNavigate();

  useEffect(() => {
    setQuery(urlSearch);
  }, [urlSearch]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/booking?search=${encodeURIComponent(trimmed)}` : "/booking");
  };

  return (
    <div className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5">
        <Link to="/booking" className="flex items-center gap-2">
          <Compass className="h-5 w-5 text-teal-700" />
          <span className="text-lg font-bold tracking-tight text-slate-900">Wayfarer</span>
          <span className="hidden sm:inline text-xs font-medium text-slate-400">
            Stays · Flights · Events
          </span>
        </Link>

        <form onSubmit={handleSearch} className="order-3 w-full sm:order-2 sm:max-w-md sm:flex-1">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Dubai, Seattle, concerts, flights..."
              className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:outline-none"
            />
          </div>
        </form>

        <div className="order-2 flex items-center gap-4 sm:order-3">
          <Link
            to="/booking/destinations"
            className="hidden md:inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-800"
          >
            <Globe className="h-4 w-4" />
            <span>Destinations</span>
          </Link>

          <Link
            to="/booking/help"
            className="hidden md:inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-800"
          >
            <HelpCircle className="h-4 w-4" />
            <span>Help</span>
          </Link>

          <Link
            to="/booking/my-bookings"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-800 hover:border-teal-700 hover:text-teal-800"
          >
            <CalendarCheck2 className="h-4 w-4 text-teal-700" />
            <span>My Bookings</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
