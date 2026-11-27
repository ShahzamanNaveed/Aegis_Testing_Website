import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { BookOpen, FileText, GraduationCap, HelpCircle, Search, Users } from "lucide-react";

export function EduNavbar() {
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
    navigate(trimmed ? `/education?search=${encodeURIComponent(trimmed)}` : "/education");
  };

  return (
    <div className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5">
        <Link to="/education" className="flex items-center gap-2">
          <GraduationCap className="h-5 w-5 text-blue-800" />
          <span className="text-lg font-bold tracking-tight text-slate-900">Lumina</span>
          <span className="hidden sm:inline text-xs font-medium text-slate-400">Academy</span>
        </Link>

        <form onSubmit={handleSearch} className="order-3 w-full sm:order-2 sm:max-w-md sm:flex-1">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Python, RAG, Cybersecurity, SQL..."
              className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-800 focus:bg-white focus:outline-none"
            />
          </div>
        </form>

        <div className="order-2 flex items-center gap-3 sm:order-3">
          <Link
            to="/education/instructors"
            className="hidden lg:inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-900"
          >
            <Users className="h-4 w-4" />
            <span>Instructors</span>
          </Link>

          <Link
            to="/education/help"
            className="hidden md:inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-900"
          >
            <HelpCircle className="h-4 w-4" />
            <span>Help</span>
          </Link>

          <Link
            to="/education/notes"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-900"
          >
            <FileText className="h-4 w-4" />
            <span>Study Notes</span>
          </Link>

          <Link
            to="/education/portal"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-800 hover:border-blue-800 hover:text-blue-900"
          >
            <BookOpen className="h-4 w-4 text-blue-800" />
            <span>Student Portal</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
