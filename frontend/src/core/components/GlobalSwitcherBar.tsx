import { Link, useLocation } from "react-router-dom";
import { ShoppingBag, Plane, GraduationCap, LogIn, LogOut, User as UserIcon } from "lucide-react";
import { useAuth } from "../auth/AuthContext";

const VERTICALS = [
  { key: "ecommerce", label: "E-Commerce", to: "/ecommerce", icon: ShoppingBag },
  { key: "booking", label: "Booking", to: "/booking", icon: Plane },
  { key: "education", label: "Education", to: "/education", icon: GraduationCap },
] as const;

export function GlobalSwitcherBar() {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950 text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex items-center gap-6">
          <Link to="/ecommerce" className="flex items-center gap-2 font-bold tracking-tight text-white">
            <span className="rounded bg-indigo-500 px-2 py-0.5 text-xs font-extrabold uppercase">
              Aegis
            </span>
            <span className="text-sm sm:text-base">Multi-Vertical Hub</span>
          </Link>

          <nav className="flex items-center gap-1 rounded-lg bg-slate-900 p-1">
            {VERTICALS.map(({ key, label, to, icon: Icon }) => {
              const active = pathname.startsWith(to);
              return (
                <Link
                  key={key}
                  to={to}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs sm:text-sm font-medium transition ${
                    active
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-300">
                <UserIcon className="h-3.5 w-3.5 text-indigo-400" />
                <span>{user.name}</span>
              </div>
              <button
                onClick={logout}
                className="flex items-center gap-1.5 rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              state={{ from: pathname }}
              className="flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-100"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
