import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { HelpCircle, Package, Search, ShoppingBag } from "lucide-react";

interface EcomNavbarProps {
  cartCount: number;
}

export function EcomNavbar({ cartCount }: EcomNavbarProps) {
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
    navigate(trimmed ? `/ecommerce?search=${encodeURIComponent(trimmed)}` : "/ecommerce");
  };

  return (
    <div className="border-b border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5">
        <Link to="/ecommerce" className="flex items-baseline gap-2">
          <span className="text-lg font-semibold tracking-tight text-neutral-900">
            VERVE
          </span>
          <span className="text-xs font-medium uppercase tracking-widest text-neutral-400">
            Goods
          </span>
        </Link>

        <form onSubmit={handleSearch} className="order-3 w-full sm:order-2 sm:max-w-md sm:flex-1">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-neutral-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search headphones, jackets, espresso..."
              className="w-full rounded-full border border-neutral-200 bg-neutral-50 py-2 pl-10 pr-4 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:bg-white focus:outline-none"
            />
          </div>
        </form>

        <div className="order-2 flex items-center gap-5 sm:order-3">
          <Link
            to="/ecommerce/help"
            className="hidden md:flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-neutral-900"
          >
            <HelpCircle className="h-4 w-4" />
            <span>Help</span>
          </Link>

          <Link
            to="/ecommerce/orders"
            className="flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-neutral-900"
          >
            <Package className="h-4 w-4" />
            <span>Orders</span>
          </Link>

          <Link
            to="/ecommerce/cart"
            className="relative flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-sm font-medium text-neutral-900 hover:border-neutral-900"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Bag</span>
            {cartCount > 0 && (
              <span className="ml-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-neutral-900 px-1.5 text-[11px] font-semibold text-white">
                {cartCount}
              </span>
            )}
          </Link>
        </div>
      </div>
    </div>
  );
}
