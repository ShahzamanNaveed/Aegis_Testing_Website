import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Clock, Star, User as UserIcon } from "lucide-react";
import { LoadingSpinner } from "../../../core/components/LoadingSpinner";
import { useToast } from "../../../core/components/Toast";
import { educationApi } from "../api";
import type { CategoryCount, Course } from "../types";

const LEVEL_BADGE: Record<string, string> = {
  beginner: "bg-emerald-50 text-emerald-700 border-emerald-200",
  intermediate: "bg-blue-50 text-blue-800 border-blue-200",
  advanced: "bg-purple-50 text-purple-800 border-purple-200",
};

export function CourseCatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<CategoryCount[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const { showToast } = useToast();

  const search = searchParams.get("search") ?? "";
  const category = searchParams.get("category") ?? "";
  const level = searchParams.get("level") ?? "";
  const priceFilter = searchParams.get("price") ?? "";
  const sortBy = (searchParams.get("sort_by") as "newest" | "price_asc" | "price_desc" | "rating") || "newest";
  const page = Number(searchParams.get("page") ?? "1") || 1;

  useEffect(() => {
    educationApi.listCategories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    educationApi
      .listCourses({
        search,
        category,
        level,
        max_price: priceFilter === "free" ? "0" : undefined,
        sort_by: sortBy,
        page,
        page_size: 9,
      })
      .then((res) => {
        if (cancelled) return;
        setCourses(res.items);
        setTotalPages(res.total_pages);
      })
      .catch((err) => {
        if (!cancelled) {
          showToast(err instanceof Error ? err.message : "Failed to load courses", "error");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [search, category, level, priceFilter, sortBy, page, showToast]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.set("page", "1");
    setSearchParams(next);
  };

  return (
    <div className="min-h-[calc(100vh-112px)] bg-[#F8FAFC]">
      {/* Academic Banner */}
      {!search && !category && !level && (
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-10 md:py-12">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-800">
              University-Grade Curriculum · Self-Paced &amp; Certificate Tracks
            </p>
            <h1 className="mt-2 max-w-2xl text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Build real engineering and security skills with structured courses.
            </h1>
            <p className="mt-3 max-w-xl text-sm text-slate-600">
              Enroll for free in foundational tracks, track assignment deadlines, and collaborate
              through shared study notes.
            </p>
          </div>
        </section>
      )}

      <div className="mx-auto max-w-7xl px-4 py-8">
        {/* Category & Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => updateParam("category", "")}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                category === ""
                  ? "bg-blue-800 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-blue-700"
              }`}
            >
              All Subjects ({categories.reduce((acc, c) => acc + c.count, 0)})
            </button>
            {categories.map((c) => (
              <button
                key={c.category}
                onClick={() => updateParam("category", c.category)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                  category.toLowerCase() === c.category.toLowerCase()
                    ? "bg-blue-800 text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:border-blue-700"
                }`}
              >
                {c.category} ({c.count})
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {search && (
              <button
                onClick={() => updateParam("search", "")}
                className="text-xs font-medium text-slate-500 underline hover:text-slate-900"
              >
                Clear &ldquo;{search}&rdquo;
              </button>
            )}
            <select
              value={level}
              onChange={(e) => updateParam("level", e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-800 focus:outline-none"
            >
              <option value="">Level: All</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
            <select
              value={priceFilter}
              onChange={(e) => updateParam("price", e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-800 focus:outline-none"
            >
              <option value="">Price: All</option>
              <option value="free">Free Courses</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => updateParam("sort_by", e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-800 focus:outline-none"
            >
              <option value="newest">Sort: Featured</option>
              <option value="rating">Top Rated</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Course Grid */}
        {loading ? (
          <LoadingSpinner label="Loading courses..." />
        ) : courses.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-base font-medium text-slate-800">No courses matched your filters.</p>
            <button
              onClick={() => setSearchParams({})}
              className="mt-4 rounded-full border border-slate-300 bg-white px-5 py-2 text-xs font-medium text-slate-800 hover:border-blue-800"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <>
            <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((course) => {
                const isFree = Number(course.price) === 0;
                return (
                  <Link
                    key={course.id}
                    to={`/education/courses/${course.id}`}
                    className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-blue-700 hover:shadow-md"
                  >
                    <div>
                      <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
                        <img
                          src={course.image_url || "https://via.placeholder.com/600x340?text=Course"}
                          alt={course.title}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                        />
                        <span className="absolute left-3 top-3 rounded-md bg-slate-900/85 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                          {course.code}
                        </span>
                      </div>

                      <div className="p-5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-800">
                            {course.category}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                              LEVEL_BADGE[course.level] ?? "bg-slate-50 text-slate-700 border-slate-200"
                            }`}
                          >
                            {course.level}
                          </span>
                        </div>

                        <h2 className="mt-2 line-clamp-2 text-base font-bold text-slate-900 group-hover:text-blue-900">
                          {course.title}
                        </h2>
                        <p className="mt-1.5 line-clamp-2 text-xs text-slate-500">
                          {course.description}
                        </p>

                        <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <UserIcon className="h-3.5 w-3.5" />
                            {course.instructor}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {course.duration_hours}h
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-800">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {course.rating_avg}{" "}
                        <span className="font-normal text-slate-400">({course.review_count})</span>
                      </span>
                      <span className="text-sm font-bold tabular-nums text-slate-900">
                        {isFree ? "Free" : `$${course.price}`}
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
                        ? "bg-blue-800 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-blue-800"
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
