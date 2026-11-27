import { Link } from "react-router-dom";

export function EduFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm sm:grid-cols-2 md:grid-cols-4">
        <div>
          <p className="text-base font-bold tracking-tight text-slate-900">Lumina Academy</p>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Structured engineering, data science, and security courses with hands-on lessons and
            shared study notes.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Subjects</p>
          <ul className="mt-3 space-y-2 text-xs text-slate-600">
            <li><Link to="/education?category=Computer+Science" className="hover:text-blue-800">Computer Science</Link></li>
            <li><Link to="/education?category=Data+Science" className="hover:text-blue-800">Data Science</Link></li>
            <li><Link to="/education?category=Web+Development" className="hover:text-blue-800">Web Development</Link></li>
            <li><Link to="/education?category=Cybersecurity" className="hover:text-blue-800">Cybersecurity</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Students</p>
          <ul className="mt-3 space-y-2 text-xs text-slate-600">
            <li><Link to="/education/portal" className="hover:text-blue-800">Student Portal &amp; Grades</Link></li>
            <li><Link to="/education/notes" className="hover:text-blue-800">Study Notes Library</Link></li>
            <li><Link to="/education/help" className="hover:text-blue-800">Certificates &amp; Grading</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Academy</p>
          <ul className="mt-3 space-y-2 text-xs text-slate-600">
            <li><Link to="/education/instructors" className="hover:text-blue-800">Faculty &amp; Instructors</Link></li>
            <li><Link to="/education/help" className="hover:text-blue-800">Admissions &amp; Scholarships</Link></li>
            <li><Link to="/education/help" className="hover:text-blue-800">Academic Integrity &amp; FERPA</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
