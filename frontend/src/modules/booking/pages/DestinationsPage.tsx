import { Link } from "react-router-dom";
import { ArrowRight, MapPin } from "lucide-react";

const DESTINATIONS = [
  {
    city: "Dubai",
    country: "UAE",
    tagline: "Beachfront resorts, direct regional flights, and sunset desert safaris.",
    image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=700",
  },
  {
    city: "London",
    country: "UK",
    tagline: "Historic Kensington stays, West End concerts, and transatlantic hubs.",
    image: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=700",
  },
  {
    city: "Tokyo",
    country: "Japan",
    tagline: "Minimalist Shibuya hotels, Haneda connections, and Tsukiji food walks.",
    image: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=700",
  },
  {
    city: "Istanbul",
    country: "Turkey",
    tagline: "Bosphorus rooftop stays and guided Old Town street food tours.",
    image: "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?w=700",
  },
  {
    city: "Paris",
    country: "France",
    tagline: "Montmartre balcony suites and skip-the-line Louvre museum tours.",
    image: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=700",
  },
  {
    city: "New York",
    country: "USA",
    tagline: "Midtown workspace hotels, JFK non-stops, and intimate jazz nights.",
    image: "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=700",
  },
];

export function DestinationsPage() {
  return (
    <div className="min-h-[calc(100vh-112px)] bg-slate-50 py-10">
      <div className="mx-auto max-w-7xl px-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
          Curated City Guides
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          Explore Top Destinations
        </h1>
        <p className="mt-2 max-w-xl text-sm text-slate-600">
          Select any city to view available hotels, flights, live events, and guided local tours.
        </p>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {DESTINATIONS.map((dest) => (
            <Link
              key={dest.city}
              to={`/booking?search=${encodeURIComponent(dest.city)}`}
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-teal-600 hover:shadow-md"
            >
              <div className="aspect-[16/10] overflow-hidden bg-slate-100">
                <img
                  src={dest.image}
                  alt={dest.city}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
                    <MapPin className="h-3.5 w-3.5" />
                    {dest.country}
                  </span>
                  <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-teal-700" />
                </div>
                <h2 className="mt-1.5 text-lg font-bold text-slate-900">{dest.city}</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{dest.tagline}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
