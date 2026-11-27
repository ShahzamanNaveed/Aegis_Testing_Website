import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Award, BookOpen, Calendar, CheckCircle2, XCircle } from "lucide-react";
import { LoadingSpinner } from "../../../core/components/LoadingSpinner";
import { useToast } from "../../../core/components/Toast";
import { educationApi } from "../api";
import type { Enrollment, Grade, UpcomingDeadline } from "../types";

export function StudentPortalPage() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [deadlines, setDeadlines] = useState<UpcomingDeadline[]>([]);
  const [loading, setLoading] = useState(true);

  const { showToast } = useToast();

  const loadPortal = useCallback(async () => {
    setLoading(true);
    try {
      const [enr, grd, ddl] = await Promise.all([
        educationApi.listEnrollments(),
        educationApi.listGrades(),
        educationApi.listDeadlines(),
      ]);
      setEnrollments(enr);
      setGrades(grd);
      setDeadlines(ddl);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load student portal", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadPortal();
  }, [loadPortal]);

  const handleProgressBump = async (e: Enrollment, nextProgress: number) => {
    try {
      await educationApi.updateProgress(e.id, nextProgress);
      showToast(nextProgress === 100 ? `Completed ${e.course_code}!` : "Progress updated");
      await loadPortal();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update progress", "error");
    }
  };

  const handleDrop = async (enrollmentId: number) => {
    try {
      await educationApi.dropEnrollment(enrollmentId);
      showToast("Course dropped");
      await loadPortal();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to drop course", "error");
    }
  };

  if (loading) return <LoadingSpinner label="Loading Student Portal..." />;

  return (
    <div className="min-h-[calc(100vh-112px)] bg-[#F8FAFC] py-10">
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Student Portal</h1>
          <Link to="/education" className="text-sm font-medium text-blue-800 hover:underline">
            Browse Course Catalog
          </Link>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          {/* Enrolled Courses + Gradebook */}
          <div className="space-y-8 lg:col-span-8">
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-blue-800" />
                <h2 className="text-lg font-semibold text-slate-900">
                  My Courses ({enrollments.length})
                </h2>
              </div>

              {enrollments.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  You are not enrolled in any courses yet.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {enrollments.map((e) => (
                    <div
                      key={e.id}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-xs font-semibold text-blue-800">
                            {e.course_code}
                          </span>
                          <Link
                            to={`/education/courses/${e.course_id}`}
                            className="block text-base font-semibold text-slate-900 hover:text-blue-900 hover:underline"
                          >
                            {e.course_title}
                          </Link>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            e.status === "completed"
                              ? "bg-emerald-50 text-emerald-700"
                              : e.status === "dropped"
                                ? "bg-slate-100 text-slate-500"
                                : "bg-blue-50 text-blue-800"
                          }`}
                        >
                          {e.status === "completed" && <CheckCircle2 className="h-3 w-3" />}
                          {e.status}
                        </span>
                      </div>

                      <div className="mt-3">
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span>Progress</span>
                          <span className="font-semibold tabular-nums text-slate-900">
                            {e.progress_percent}%
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-blue-800 transition-all"
                            style={{ width: `${e.progress_percent}%` }}
                          />
                        </div>
                      </div>

                      {e.status !== "dropped" && (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex gap-2">
                            {e.progress_percent < 100 && (
                              <button
                                onClick={() =>
                                  handleProgressBump(e, Math.min(100, e.progress_percent + 25))
                                }
                                className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:border-blue-800"
                              >
                                +25% Progress
                              </button>
                            )}
                          </div>
                          <button
                            onClick={() => handleDrop(e.id)}
                            className="inline-flex items-center gap-1 text-xs text-rose-600 hover:underline"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Drop Course
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Gradebook */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-blue-800" />
                <h2 className="text-lg font-semibold text-slate-900">Gradebook</h2>
              </div>

              {grades.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">No graded assignments yet.</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-400">
                        <th className="pb-2.5 font-semibold">Course</th>
                        <th className="pb-2.5 font-semibold">Assignment</th>
                        <th className="pb-2.5 font-semibold">Score</th>
                        <th className="pb-2.5 font-semibold">Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {grades.map((g) => (
                        <tr key={g.id}>
                          <td className="py-3 font-mono text-xs font-semibold text-blue-800">
                            {g.course_code}
                          </td>
                          <td className="py-3">
                            <p className="font-medium text-slate-900">{g.assignment_title}</p>
                            {g.feedback && (
                              <p className="text-xs text-slate-500">{g.feedback}</p>
                            )}
                          </td>
                          <td className="py-3 tabular-nums text-slate-700">
                            {g.score} / {g.max_score}
                          </td>
                          <td className="py-3">
                            <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-800">
                              {g.letter_grade}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          {/* Upcoming Deadlines */}
          <div className="lg:col-span-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-blue-800" />
                <h2 className="text-lg font-semibold text-slate-900">Upcoming Deadlines</h2>
              </div>

              {deadlines.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">No upcoming assignment deadlines.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {deadlines.map((d) => (
                    <Link
                      key={d.lesson_id}
                      to={`/education/courses/${d.course_id}`}
                      className="block rounded-xl border border-slate-200 bg-slate-50 p-3.5 transition hover:border-blue-700"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-semibold text-blue-800">
                          {d.course_code}
                        </span>
                        <span className="font-medium text-amber-800">Due {d.due_date}</span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-slate-900">{d.lesson_title}</p>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
