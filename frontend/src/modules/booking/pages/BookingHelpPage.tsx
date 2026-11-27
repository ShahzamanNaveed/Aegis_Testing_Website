import { useEffect, useState } from "react";
import { BookOpen, FileText, Search } from "lucide-react";
import { LoadingSpinner } from "../../../core/components/LoadingSpinner";
import { useToast } from "../../../core/components/Toast";
import { bookingApi } from "../api";
import type { BookingHelpDoc } from "../types";

export function BookingHelpPage() {
  const [docs, setDocs] = useState<BookingHelpDoc[]>([]);
  const [filterType, setFilterType] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    bookingApi
      .listHelpDocs(filterType || undefined, search.trim() || undefined)
      .then((res) => {
        if (!cancelled) setDocs(res);
      })
      .catch((err) => {
        if (!cancelled) {
          showToast(err instanceof Error ? err.message : "Failed to load travel help", "error");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [filterType, search, showToast]);

  return (
    <div className="min-h-[calc(100vh-112px)] bg-slate-50 py-10">
      <div className="mx-auto max-w-5xl px-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
            Wayfarer Traveler Care
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Travel Help, Baggage &amp; Cancellation Policies
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Everything you need to know about check-in, PNR changes, baggage allowances, and refunds.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search baggage, cancellation, PNR, passport..."
                className="w-full rounded-full border border-slate-300 bg-slate-50 py-2 pl-10 pr-4 text-sm focus:border-teal-700 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex gap-2">
              {[
                { key: "", label: "All" },
                { key: "policy", label: "Policies" },
                { key: "help", label: "Traveler Guides" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setFilterType(tab.key)}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium ${
                    filterType === tab.key
                      ? "bg-teal-700 text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:border-teal-600"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading policies & guides..." />
        ) : docs.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-600">
            No help articles matched your search.
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {docs.map((doc) => (
              <article
                key={doc.id}
                className="rounded-2xl border border-slate-200 bg-white p-6"
              >
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700">
                  {doc.doc_type === "policy" ? (
                    <FileText className="h-3.5 w-3.5" />
                  ) : (
                    <BookOpen className="h-3.5 w-3.5" />
                  )}
                  <span>{doc.doc_type}</span>
                </div>
                <h2 className="mt-2 text-base font-semibold text-slate-900">{doc.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{doc.content}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
