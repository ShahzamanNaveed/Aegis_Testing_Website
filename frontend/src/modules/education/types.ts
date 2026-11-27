export interface Lesson {
  id: number;
  course_id: number;
  order_index: number;
  title: string;
  content: string;
  duration_minutes: number;
  assignment_due_date: string | null;
}

export interface CourseReview {
  id: number;
  course_id: number;
  user_id: number;
  author_name: string;
  rating: number;
  title: string;
  comment: string;
  is_verified_enrollment: boolean;
  created_at: string;
}

export interface Course {
  id: number;
  code: string;
  title: string;
  slug: string;
  category: string;
  level: "beginner" | "intermediate" | "advanced";
  instructor: string;
  description: string;
  duration_hours: number;
  price: string;
  image_url: string;
  rating_avg: string;
  review_count: number;
}

export interface CourseDetail extends Course {
  lessons: Lesson[];
  reviews: CourseReview[];
}

export interface PaginatedCourses {
  items: Course[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CategoryCount {
  category: string;
  count: number;
}

export interface Enrollment {
  id: number;
  user_id: number;
  course_id: number;
  course_code: string;
  course_title: string;
  status: string;
  progress_percent: number;
  enrolled_at: string;
}

export interface Grade {
  id: number;
  user_id: number;
  course_id: number;
  course_code: string;
  course_title: string;
  assignment_title: string;
  score: string;
  max_score: string;
  letter_grade: string;
  feedback: string;
  graded_at: string;
}

export interface UpcomingDeadline {
  lesson_id: number;
  course_id: number;
  course_code: string;
  course_title: string;
  lesson_title: string;
  due_date: string;
}

export interface StudyNote {
  id: number;
  course_id: number | null;
  user_id: number;
  author_name: string;
  title: string;
  content: string;
  is_public: boolean;
  created_at: string;
}

export interface EduHelpDoc {
  id: number;
  doc_type: string;
  title: string;
  content: string;
}
