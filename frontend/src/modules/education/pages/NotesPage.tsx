import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FileText, Globe, Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { useAuth } from "../../../core/auth/AuthContext";
import { LoadingSpinner } from "../../../core/components/LoadingSpinner";
import { useToast } from "../../../core/components/Toast";
import { educationApi } from "../api";
import type { Course, StudyNote } from "../types";

export function NotesPage() {
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [filterCourseId, setFilterCourseId] = useState<string>("");
  const [loading, setLoading] = useState(true);

  // Create form
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [courseId, setCourseId] = useState<string>("");
  const [isPublic, setIsPublic] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Edit state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editPublic, setEditPublic] = useState(true);

  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [notesRes, coursesRes] = await Promise.all([
        educationApi.listNotes(filterCourseId ? Number(filterCourseId) : undefined),
        educationApi.listCourses({ page_size: 50 }),
      ]);
      setNotes(notesRes);
      setCourses(coursesRes.items);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load study notes", "error");
    } finally {
      setLoading(false);
    }
  }, [filterCourseId, showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate("/auth", { state: { from: "/education/notes" } });
      return;
    }
    setSubmitting(true);
    try {
      await educationApi.createNote({
        course_id: courseId ? Number(courseId) : null,
        title,
        content,
        is_public: isPublic,
      });
      setTitle("");
      setContent("");
      setCourseId("");
      showToast("Study note saved");
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save note", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (noteId: number) => {
    try {
      await educationApi.updateNote(noteId, {
        title: editTitle,
        content: editContent,
        is_public: editPublic,
      });
      setEditingId(null);
      showToast("Note updated");
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update note", "error");
    }
  };

  const handleDelete = async (noteId: number) => {
    try {
      await educationApi.deleteNote(noteId);
      showToast("Note deleted");
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to delete note", "error");
    }
  };

  if (loading) return <LoadingSpinner label="Loading study notes..." />;

  return (
    <div className="min-h-[calc(100vh-112px)] bg-[#F8FAFC] py-10">
      <div className="mx-auto max-w-6xl px-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Study Notes Library</h1>
        <p className="mt-1 text-sm text-slate-500">
          Create personal study guides or share notes with classmates.
        </p>

        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          {/* Create Note Form */}
          <div className="lg:col-span-5">
            <form
              onSubmit={handleCreate}
              className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <Plus className="h-4 w-4 text-blue-800" />
                <h2 className="text-base font-semibold text-slate-900">New Study Note</h2>
              </div>

              {!user && (
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
                  <Link
                    to="/auth"
                    state={{ from: "/education/notes" }}
                    className="font-semibold underline"
                  >
                    Sign in
                  </Link>{" "}
                  to create and manage your personal study notes.
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Title
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Python Big-O Cheat Sheet"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-800 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Course (Optional)
                </label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-800 focus:outline-none"
                >
                  <option value="">General Note</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Content
                </label>
                <textarea
                  required
                  minLength={10}
                  rows={5}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write your notes, formulas, or key takeaways..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-800 focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="rounded border-slate-300 text-blue-800 focus:ring-blue-800"
                />
                <span>Share publicly with other students</span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-blue-800 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-50"
              >
                {submitting ? "Saving..." : "Save Study Note"}
              </button>
            </form>
          </div>

          {/* Notes Feed */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-slate-700">
                Shared &amp; Personal Notes ({notes.length})
              </span>
              <select
                value={filterCourseId}
                onChange={(e) => setFilterCourseId(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-800 focus:outline-none"
              >
                <option value="">All Courses</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.title}
                  </option>
                ))}
              </select>
            </div>

            {notes.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
                <FileText className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-3 text-sm text-slate-600">No study notes available yet.</p>
              </div>
            ) : (
              notes.map((note) => {
                const isOwner = user?.id === note.user_id;
                const course = courses.find((c) => c.id === note.course_id);
                return (
                  <div
                    key={note.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    {editingId === note.id ? (
                      <div className="space-y-3">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold"
                        />
                        <textarea
                          rows={4}
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                        <label className="flex items-center gap-2 text-xs text-slate-700">
                          <input
                            type="checkbox"
                            checked={editPublic}
                            onChange={(e) => setEditPublic(e.target.checked)}
                          />
                          Public note
                        </label>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleSaveEdit(note.id)}
                            className="rounded-lg bg-blue-800 px-4 py-1.5 text-xs font-medium text-white"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              {course && (
                                <span className="rounded bg-blue-50 px-2 py-0.5 font-mono font-semibold text-blue-800">
                                  {course.code}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 text-slate-500">
                                {note.is_public ? (
                                  <>
                                    <Globe className="h-3 w-3 text-emerald-600" /> Public
                                  </>
                                ) : (
                                  <>
                                    <Lock className="h-3 w-3 text-slate-400" /> Private
                                  </>
                                )}
                              </span>
                            </div>
                            <h3 className="mt-1.5 text-base font-bold text-slate-900">
                              {note.title}
                            </h3>
                          </div>

                          {isOwner && (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => {
                                  setEditingId(note.id);
                                  setEditTitle(note.title);
                                  setEditContent(note.content);
                                  setEditPublic(note.is_public);
                                }}
                                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                title="Edit note"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => handleDelete(note.id)}
                                className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                title="Delete note"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>

                        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                          {note.content}
                        </p>
                        <p className="mt-3 text-xs text-slate-400">
                          By {note.author_name} · {new Date(note.created_at).toLocaleDateString()}
                        </p>
                      </>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
