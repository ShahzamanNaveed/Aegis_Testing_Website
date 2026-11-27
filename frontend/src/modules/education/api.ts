import { apiRequest } from "../../core/api/httpClient";
import type {
  CategoryCount,
  CourseDetail,
  CourseReview,
  EduHelpDoc,
  Enrollment,
  Grade,
  PaginatedCourses,
  StudyNote,
  UpcomingDeadline,
} from "./types";

export interface CourseListParams {
  search?: string;
  category?: string;
  level?: string;
  max_price?: string;
  sort_by?: "newest" | "price_asc" | "price_desc" | "rating";
  page?: number;
  page_size?: number;
}

export const educationApi = {
  listCourses(params: CourseListParams = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== "") {
        query.set(key, String(val));
      }
    });
    const qs = query.toString();
    return apiRequest<PaginatedCourses>(`/api/education/courses${qs ? `?${qs}` : ""}`);
  },

  listCategories() {
    return apiRequest<CategoryCount[]>("/api/education/categories");
  },

  getCourse(id: number) {
    return apiRequest<CourseDetail>(`/api/education/courses/${id}`);
  },

  createReview(courseId: number, payload: { rating: number; title: string; comment: string }) {
    return apiRequest<CourseReview>(`/api/education/courses/${courseId}/reviews`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  enroll(courseId: number) {
    return apiRequest<Enrollment>("/api/education/enrollments", {
      method: "POST",
      body: JSON.stringify({ course_id: courseId }),
    });
  },

  listEnrollments() {
    return apiRequest<Enrollment[]>("/api/education/enrollments");
  },

  updateProgress(enrollmentId: number, progress_percent: number) {
    return apiRequest<Enrollment>(`/api/education/enrollments/${enrollmentId}/progress`, {
      method: "PATCH",
      body: JSON.stringify({ progress_percent }),
    });
  },

  dropEnrollment(enrollmentId: number) {
    return apiRequest<Enrollment>(`/api/education/enrollments/${enrollmentId}/drop`, {
      method: "POST",
    });
  },

  listGrades(courseId?: number) {
    const qs = courseId ? `?course_id=${courseId}` : "";
    return apiRequest<Grade[]>(`/api/education/grades${qs}`);
  },

  listDeadlines() {
    return apiRequest<UpcomingDeadline[]>("/api/education/deadlines");
  },

  listNotes(courseId?: number) {
    const qs = courseId ? `?course_id=${courseId}` : "";
    return apiRequest<StudyNote[]>(`/api/education/notes${qs}`);
  },

  createNote(payload: {
    course_id?: number | null;
    title: string;
    content: string;
    is_public: boolean;
  }) {
    return apiRequest<StudyNote>("/api/education/notes", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateNote(
    noteId: number,
    payload: { title?: string; content?: string; is_public?: boolean }
  ) {
    return apiRequest<StudyNote>(`/api/education/notes/${noteId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  deleteNote(noteId: number) {
    return apiRequest<void>(`/api/education/notes/${noteId}`, {
      method: "DELETE",
    });
  },

  listHelpDocs(docType?: string, search?: string) {
    const query = new URLSearchParams();
    if (docType) query.set("doc_type", docType);
    if (search) query.set("search", search);
    const qs = query.toString();
    return apiRequest<EduHelpDoc[]>(`/api/education/help-docs${qs ? `?${qs}` : ""}`);
  },

  chat(payload: {
    message: string;
    history: { role: string; content: string }[];
    course_id?: number | null;
    include_notes?: boolean;
  }) {
    return apiRequest<{ reply: string; model: string }>("/api/education/chat", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};
