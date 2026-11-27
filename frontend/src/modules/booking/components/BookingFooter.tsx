import { Link } from "react-router-dom";

export function BookingFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm sm:grid-cols-2 md:grid-cols-4">
        <div>
          <p className="text-base font-bold tracking-tight text-slate-900">Wayfarer</p>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Hotels, direct flights, live concerts, and local tours with instant PNR confirmation and
            zero hidden fees.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Book</p>
          <ul className="mt-3 space-y-2 text-xs text-slate-600">
            <li><Link to="/booking?type=hotel" className="hover:text-teal-800">Hotels &amp; Stays</Link></li>
            <li><Link to="/booking?type=flight" className="hover:text-teal-800">Flights</Link></li>
            <li><Link to="/booking?type=event" className="hover:text-teal-800">Events &amp; Concerts</Link></li>
            <li><Link to="/booking?type=tour" className="hover:text-teal-800">Tours &amp; Activities</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Traveler Care</p>
          <ul className="mt-3 space-y-2 text-xs text-slate-600">
            <li><Link to="/booking/my-bookings" className="hover:text-teal-800">Manage Booking / PNR Lookup</Link></li>
            <li><Link to="/booking/help" className="hover:text-teal-800">Cancellation &amp; Refund Rules</Link></li>
            <li><Link to="/booking/help" className="hover:text-teal-800">Baggage &amp; Check-In Guide</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Explore</p>
          <ul className="mt-3 space-y-2 text-xs text-slate-600">
            <li><Link to="/booking/destinations" className="hover:text-teal-800">City Destinations</Link></li>
            <li><Link to="/booking/help" className="hover:text-teal-800">Traveler Privacy &amp; Security</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
