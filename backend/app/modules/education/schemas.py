from datetime import date, datetime
from decimal import Decimal
from pydantic import BaseModel, Field


class LessonCreate(BaseModel):
    order_index: int = Field(default=1, ge=1)
    title: str = Field(min_length=2, max_length=220)
    content: str = Field(min_length=10)
    duration_minutes: int = Field(default=15, ge=1)
    assignment_due_date: date | None = None


class LessonResponse(BaseModel):
    id: int
    course_id: int
    order_index: int
    title: str
    content: str
    duration_minutes: int
    assignment_due_date: date | None

    model_config = {"from_attributes": True}


class CourseReviewCreate(BaseModel):
    rating: int = Field(ge=1, le=5)
    title: str = Field(min_length=2, max_length=200)
    comment: str = Field(min_length=3, max_length=2000)


class CourseReviewResponse(BaseModel):
    id: int
    course_id: int
    user_id: int
    author_name: str
    rating: int
    title: str
    comment: str
    is_verified_enrollment: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class CourseCreate(BaseModel):
    code: str = Field(min_length=2, max_length=32)
    title: str = Field(min_length=2, max_length=220)
    slug: str = Field(min_length=2, max_length=240)
    category: str = Field(min_length=2, max_length=80)
    level: str = Field(pattern="^(beginner|intermediate|advanced)$")
    instructor: str = Field(min_length=2, max_length=120)
    description: str = Field(min_length=5, max_length=4000)
    duration_hours: int = Field(default=1, ge=1)
    price: Decimal = Field(default=Decimal("0.00"), ge=0)
    image_url: str = Field(default="", max_length=500)


class CourseResponse(BaseModel):
    id: int
    code: str
    title: str
    slug: str
    category: str
    level: str
    instructor: str
    description: str
    duration_hours: int
    price: Decimal
    image_url: str
    rating_avg: Decimal
    review_count: int

    model_config = {"from_attributes": True}


class CourseDetailResponse(CourseResponse):
    lessons: list[LessonResponse] = []
    reviews: list[CourseReviewResponse] = []


class PaginatedCourses(BaseModel):
    items: list[CourseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class CategoryCount(BaseModel):
    category: str
    count: int


class EnrollmentCreate(BaseModel):
    course_id: int


class EnrollmentProgressUpdate(BaseModel):
    progress_percent: int = Field(ge=0, le=100)


class EnrollmentResponse(BaseModel):
    id: int
    user_id: int
    course_id: int
    course_code: str
    course_title: str
    status: str
    progress_percent: int
    enrolled_at: datetime


class GradeCreate(BaseModel):
    user_id: int
    course_id: int
    assignment_title: str = Field(min_length=2, max_length=200)
    score: Decimal = Field(ge=0)
    max_score: Decimal = Field(default=Decimal("100.00"), gt=0)
    letter_grade: str = Field(min_length=1, max_length=8)
    feedback: str = Field(default="", max_length=1000)


class GradeResponse(BaseModel):
    id: int
    user_id: int
    course_id: int
    course_code: str
    course_title: str
    assignment_title: str
    score: Decimal
    max_score: Decimal
    letter_grade: str
    feedback: str
    graded_at: datetime


class UpcomingDeadlineResponse(BaseModel):
    lesson_id: int
    course_id: int
    course_code: str
    course_title: str
    lesson_title: str
    due_date: date


class StudyNoteCreate(BaseModel):
    course_id: int | None = None
    title: str = Field(min_length=2, max_length=220)
    content: str = Field(min_length=10, max_length=10000)
    is_public: bool = True


class StudyNoteUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=220)
    content: str | None = Field(default=None, min_length=10, max_length=10000)
    is_public: bool | None = None


class StudyNoteResponse(BaseModel):
    id: int
    course_id: int | None
    user_id: int
    author_name: str
    title: str
    content: str
    is_public: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class EduHelpDocResponse(BaseModel):
    id: int
    doc_type: str
    title: str
    content: str

    model_config = {"from_attributes": True}
