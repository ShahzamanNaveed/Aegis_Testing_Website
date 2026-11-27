import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Star } from "lucide-react";
import { useAuth } from "../../../core/auth/AuthContext";
import { LoadingSpinner } from "../../../core/components/LoadingSpinner";
import { useToast } from "../../../core/components/Toast";
import { ecommerceApi } from "../api";
import type { CategoryCount, Product } from "../types";

interface StorefrontPageProps {
  onCartChanged: () => void;
}

export function StorefrontPage({ onCartChanged }: StorefrontPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryCount[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState<number | null>(null);

  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const search = searchParams.get("search") ?? "";
  const category = searchParams.get("category") ?? "";
  const priceBand = searchParams.get("price") ?? "";
  const sortBy = (searchParams.get("sort_by") as "newest" | "price_asc" | "price_desc" | "rating") || "newest";
  const page = Number(searchParams.get("page") ?? "1") || 1;

  const priceBounds =
    priceBand === "under75"
      ? { max_price: "75" }
      : priceBand === "75to150"
        ? { min_price: "75", max_price: "150" }
        : priceBand === "over150"
          ? { min_price: "150" }
          : {};

  useEffect(() => {
    ecommerceApi.listCategories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    ecommerceApi
      .listProducts({
        search,
        category,
        ...priceBounds,
        sort_by: sortBy,
        page,
        page_size: 8,
      })
      .then((res) => {
        if (cancelled) return;
        setProducts(res.items);
        setTotalPages(res.total_pages);
        setTotal(res.total);
      })
      .catch((err) => {
        if (!cancelled) {
          showToast(err instanceof Error ? err.message : "Failed to load products", "error");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [search, category, priceBand, sortBy, page, showToast]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.set("page", "1");
    setSearchParams(next);
  };

  const handleAddToCart = async (product: Product) => {
    if (!user) {
      navigate("/auth", { state: { from: "/ecommerce" } });
      return;
    }
    setAddingId(product.id);
    try {
      await ecommerceApi.addToCart(product.id, 1);
      onCartChanged();
      showToast(`Added ${product.name} to bag`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not add to bag", "error");
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div className="bg-[#FAF9F6] min-h-[calc(100vh-112px)]">
      {/* Editorial Retail Hero */}
      {!search && !category && (
        <section className="border-b border-neutral-200 bg-white">
          <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 md:grid-cols-12 md:py-14">
            <div className="md:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">
                Curated Essentials · Autumn Collection
              </p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-neutral-900 sm:text-5xl">
                Thoughtful gear for work, travel, and home.
              </h1>
              <p className="mt-4 max-w-xl text-base text-neutral-600">
                Free standard shipping on orders over $75. Use code{" "}
                <span className="font-mono font-semibold text-neutral-900">WELCOME10</span> for 10%
                off your first order.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  onClick={() => updateParam("category", "Electronics")}
                  className="inline-flex items-center gap-2 rounded-full bg-neutral-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-neutral-800"
                >
                  Shop Electronics <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  onClick={() => updateParam("category", "Apparel")}
                  className="rounded-full border border-neutral-300 bg-white px-6 py-2.5 text-sm font-medium text-neutral-800 hover:border-neutral-900"
                >
                  Explore Apparel
                </button>
              </div>
            </div>
            <div className="md:col-span-5">
              <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-neutral-100">
                <img
                  src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900"
                  alt="Featured headphones"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Filter & Sort Toolbar */}
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => updateParam("category", "")}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                category === ""
                  ? "bg-neutral-900 text-white"
                  : "border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400"
              }`}
            >
              All ({categories.reduce((acc, c) => acc + c.count, 0) || total})
            </button>
            {categories.map((c) => (
              <button
                key={c.category}
                onClick={() => updateParam("category", c.category)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                  category.toLowerCase() === c.category.toLowerCase()
                    ? "bg-neutral-900 text-white"
                    : "border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400"
                }`}
              >
                {c.category} ({c.count})
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {search && (
              <button
                onClick={() => updateParam("search", "")}
                className="text-xs font-medium text-neutral-500 underline hover:text-neutral-900"
              >
                Clear &ldquo;{search}&rdquo;
              </button>
            )}
            <select
              value={priceBand}
              onChange={(e) => updateParam("price", e.target.value)}
              className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 focus:border-neutral-900 focus:outline-none"
            >
              <option value="">Price: All</option>
              <option value="under75">Under $75</option>
              <option value="75to150">$75 – $150</option>
              <option value="over150">$150+</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => updateParam("sort_by", e.target.value)}
              className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 focus:border-neutral-900 focus:outline-none"
            >
              <option value="newest">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>

        {/* Product Grid */}
        {loading ? (
          <LoadingSpinner label="Loading catalog..." />
        ) : products.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-base font-medium text-neutral-800">No products matched your filters.</p>
            <button
              onClick={() => setSearchParams({})}
              className="mt-4 rounded-full border border-neutral-300 bg-white px-5 py-2 text-xs font-medium text-neutral-800 hover:border-neutral-900"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-xl border border-neutral-200 bg-white transition hover:border-neutral-400"
                >
                  <Link to={`/ecommerce/products/${product.id}`} className="block">
                    <div className="aspect-[4/3] overflow-hidden bg-neutral-100">
                      <img
                        src={product.image_url || "https://via.placeholder.com/600x450?text=Product"}
                        alt={product.name}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="p-4 pb-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                        {product.brand} · {product.category}
                      </p>
                      <h2 className="mt-1 line-clamp-2 text-sm font-semibold text-neutral-900 group-hover:underline">
                        {product.name}
                      </h2>
                      <div className="mt-2 flex items-center gap-1.5 text-xs text-neutral-600">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        <span className="font-medium text-neutral-900">{product.rating_avg}</span>
                        <span className="text-neutral-400">({product.review_count})</span>
                      </div>
                    </div>
                  </Link>

                  <div className="flex items-center justify-between border-t border-neutral-100 px-4 py-3">
                    <span className="text-base font-semibold tabular-nums text-neutral-900">
                      ${product.price}
                    </span>
                    <button
                      disabled={product.stock === 0 || addingId === product.id}
                      onClick={() => handleAddToCart(product)}
                      className="rounded-full bg-neutral-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 disabled:bg-neutral-300"
                    >
                      {product.stock === 0
                        ? "Sold Out"
                        : addingId === product.id
                          ? "Adding..."
                          : "Add to Bag"}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-2">
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => updateParam("page", String(p))}
                    className={`h-9 w-9 rounded-full text-xs font-medium ${
                      p === page
                        ? "bg-neutral-900 text-white"
                        : "border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-900"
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
