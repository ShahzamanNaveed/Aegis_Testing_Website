import { useEffect, useState } from "react";
import { BookOpen, FileText, Search } from "lucide-react";
import { LoadingSpinner } from "../../../core/components/LoadingSpinner";
import { useToast } from "../../../core/components/Toast";
import { ecommerceApi } from "../api";
import type { HelpDoc } from "../types";

export function HelpCenterPage() {
  const [docs, setDocs] = useState<HelpDoc[]>([]);
  const [filterType, setFilterType] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    ecommerceApi
      .listHelpDocs(filterType || undefined, search.trim() || undefined)
      .then((res) => {
        if (!cancelled) setDocs(res);
      })
      .catch((err) => {
        if (!cancelled) {
          showToast(err instanceof Error ? err.message : "Failed to load help center", "error");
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
    <div className="min-h-[calc(100vh-112px)] bg-[#FAF9F6] py-10">
      <div className="mx-auto max-w-5xl px-4">
        <div className="rounded-2xl border border-neutral-200 bg-white p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-400">
            Verve Goods Support
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl">
            Help Center &amp; Store Policies
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Find answers about shipping, returns, warranties, sizing, and payment methods.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-neutral-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search shipping, refund, warranty, promo..."
                className="w-full rounded-full border border-neutral-300 bg-neutral-50 py-2 pl-10 pr-4 text-sm focus:border-neutral-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex gap-2">
              {[
                { key: "", label: "All" },
                { key: "policy", label: "Policies" },
                { key: "help", label: "FAQs & Guides" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setFilterType(tab.key)}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium ${
                    filterType === tab.key
                      ? "bg-neutral-900 text-white"
                      : "border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading articles..." />
        ) : docs.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-neutral-200 bg-white p-12 text-center text-sm text-neutral-600">
            No help articles matched your search.
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {docs.map((doc) => (
              <article
                key={doc.id}
                className="rounded-2xl border border-neutral-200 bg-white p-6"
              >
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  {doc.doc_type === "policy" ? (
                    <FileText className="h-3.5 w-3.5" />
                  ) : (
                    <BookOpen className="h-3.5 w-3.5" />
                  )}
                  <span>{doc.doc_type}</span>
                </div>
                <h2 className="mt-2 text-base font-semibold text-neutral-900">{doc.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">{doc.content}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
