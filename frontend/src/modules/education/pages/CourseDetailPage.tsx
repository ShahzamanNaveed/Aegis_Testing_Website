import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, BookOpen, Calendar, CheckCircle2, Clock, ShieldCheck, Star } from "lucide-react";
import { useAuth } from "../../../core/auth/AuthContext";
import { LoadingSpinner } from "../../../core/components/LoadingSpinner";
import { useToast } from "../../../core/components/Toast";
import { educationApi } from "../api";
import type { CourseDetail, Enrollment } from "../types";

export function CourseDetailPage() {
  const { id } = useParams();
  const courseId = Number(id);
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);

  // Review form
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const loadCourse = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    try {
      const data = await educationApi.getCourse(courseId);
      setCourse(data);
      setActiveLessonId(data.lessons[0]?.id ?? null);
      if (user) {
        try {
          const enrollments = await educationApi.listEnrollments();
          const match = enrollments.find(
            (e) => e.course_id === courseId && e.status !== "dropped"
          );
          setEnrollment(match ?? null);
        } catch {
          setEnrollment(null);
        }
      } else {
        setEnrollment(null);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Course not found", "error");
    } finally {
      setLoading(false);
    }
  }, [courseId, user, showToast]);

  useEffect(() => {
    void loadCourse();
  }, [loadCourse]);

  const handleEnroll = async () => {
    if (!course) return;
    if (!user) {
      navigate("/auth", { state: { from: `/education/courses/${course.id}` } });
      return;
    }
    setEnrolling(true);
    try {
      const res = await educationApi.enroll(course.id);
      setEnrollment(res);
      showToast(`Enrolled in ${course.code}: ${course.title}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Enrollment failed", "error");
    } finally {
      setEnrolling(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!course) return;
    if (!user) {
      navigate("/auth", { state: { from: `/education/courses/${course.id}` } });
      return;
    }
    setSubmittingReview(true);
    try {
      await educationApi.createReview(course.id, {
        rating,
        title: reviewTitle,
        comment: reviewComment,
      });
      setReviewTitle("");
      setReviewComment("");
      showToast("Review submitted");
      await loadCourse();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to submit review", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading course syllabus..." />;
  if (!course) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-slate-600">Course not found.</p>
        <Link to="/education" className="mt-4 inline-block text-sm font-medium underline">
          Back to Catalog
        </Link>
      </div>
    );
  }

  const isFree = Number(course.price) === 0;
  const activeLesson = course.lessons.find((l) => l.id === activeLessonId) ?? course.lessons[0];

  return (
    <div className="min-h-[calc(100vh-112px)] bg-[#F8FAFC] py-8">
      <div className="mx-auto max-w-6xl px-4">
        <Link
          to="/education"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Course Catalog
        </Link>

        <div className="mt-5 grid gap-8 lg:grid-cols-12">
          {/* Left: Overview, Syllabus/Lesson Reader, Reviews */}
          <div className="space-y-8 lg:col-span-8">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="aspect-[21/9] bg-slate-100">
                <img
                  src={course.image_url || "https://via.placeholder.com/900x380"}
                  alt={course.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-6">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded bg-slate-900 px-2 py-0.5 font-mono font-semibold text-white">
                    {course.code}
                  </span>
                  <span className="font-semibold uppercase tracking-wider text-blue-800">
                    {course.category}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="capitalize text-slate-600">{course.level}</span>
                </div>

                <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {course.title}
                </h1>
                <p className="mt-2 text-sm text-slate-500">
                  Instructor: <span className="font-medium text-slate-800">{course.instructor}</span>
                </p>
                <p className="mt-4 text-sm leading-relaxed text-slate-600">{course.description}</p>
              </div>
            </div>

            {/* Syllabus & Lesson Reader */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-blue-800" />
                <h2 className="text-lg font-semibold text-slate-900">
                  Course Syllabus &amp; Lessons ({course.lessons.length})
                </h2>
              </div>

              {course.lessons.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">Lessons are being prepared.</p>
              ) : (
                <div className="mt-4 grid gap-4 md:grid-cols-12">
                  <div className="space-y-2 md:col-span-5">
                    {course.lessons.map((lesson) => {
                      const active = activeLesson?.id === lesson.id;
                      return (
                        <button
                          key={lesson.id}
                          onClick={() => setActiveLessonId(lesson.id)}
                          className={`w-full rounded-xl border p-3 text-left transition ${
                            active
                              ? "border-blue-800 bg-blue-50/70"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            Module {lesson.order_index} · {lesson.duration_minutes} min
                          </p>
                          <p className="mt-0.5 text-sm font-semibold text-slate-900">
                            {lesson.title}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {activeLesson && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 md:col-span-7">
                      <span className="text-xs font-semibold uppercase tracking-wider text-blue-800">
                        Module {activeLesson.order_index}
                      </span>
                      <h3 className="mt-1 text-base font-bold text-slate-900">
                        {activeLesson.title}
                      </h3>
                      <p className="mt-3 text-sm leading-relaxed text-slate-700">
                        {activeLesson.content}
                      </p>
                      {activeLesson.assignment_due_date && (
                        <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">
                          <Calendar className="h-3.5 w-3.5" />
                          Assignment due: {activeLesson.assignment_due_date}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Student Reviews */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-semibold text-slate-900">
                Student Reviews ({course.reviews.length})
              </h2>

              <form
                onSubmit={handleReviewSubmit}
                className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Rate this Course
                  </span>
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>
                        {r} Stars
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  required
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Headline (e.g., Clear explanations and practical labs)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-800 focus:outline-none"
                />
                <textarea
                  required
                  rows={2}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share what you learned..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-800 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="rounded-full bg-blue-800 px-4 py-1.5 text-xs font-medium text-white hover:bg-blue-900 disabled:opacity-50"
                >
                  {submittingReview ? "Posting..." : "Post Review"}
                </button>
              </form>

              <div className="mt-5 divide-y divide-slate-100">
                {course.reviews.length === 0 ? (
                  <p className="py-5 text-sm text-slate-500">No reviews yet.</p>
                ) : (
                  course.reviews.map((rev) => (
                    <div key={rev.id} className="py-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {rev.author_name}
                          </span>
                          {rev.is_verified_enrollment && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-800">
                              <ShieldCheck className="h-3 w-3" /> Enrolled Student
                            </span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {rev.rating}/5
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-slate-900">{rev.title}</p>
                      <p className="mt-1 text-sm text-slate-600">{rev.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          {/* Right: Sticky Enrollment Card */}
          <div className="lg:col-span-4">
            <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
                <span className="text-2xl font-bold tabular-nums text-slate-900">
                  {isFree ? "Free" : `$${course.price}`}
                </span>
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-slate-800">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  {course.rating_avg} ({course.review_count})
                </span>
              </div>

              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between text-slate-600">
                  <dt className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-slate-400" /> Duration
                  </dt>
                  <dd className="font-medium text-slate-900">{course.duration_hours} hours</dd>
                </div>
                <div className="flex justify-between text-slate-600">
                  <dt className="inline-flex items-center gap-1.5">
                    <BookOpen className="h-4 w-4 text-slate-400" /> Lessons
                  </dt>
                  <dd className="font-medium text-slate-900">{course.lessons.length}</dd>
                </div>
              </dl>

              <div className="mt-6">
                {enrollment ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-800 border border-emerald-200">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>
                        Enrolled ({enrollment.progress_percent}% complete)
                      </span>
                    </div>
                    <Link
                      to="/education/portal"
                      className="block w-full rounded-xl bg-blue-800 py-3 text-center text-sm font-semibold text-white hover:bg-blue-900"
                    >
                      Open Student Portal
                    </Link>
                  </div>
                ) : (
                  <button
                    onClick={handleEnroll}
                    disabled={enrolling}
                    className="w-full rounded-xl bg-blue-800 py-3 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-50"
                  >
                    {enrolling ? "Enrolling..." : isFree ? "Enroll for Free" : `Enroll Now · $${course.price}`}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
