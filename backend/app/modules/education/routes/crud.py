from decimal import Decimal
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import get_current_user, get_optional_user, require_admin
from app.core.database import get_db
from app.core.models import User
from app.modules.education.schemas import (
    CategoryCount,
    CourseCreate,
    CourseDetailResponse,
    CourseResponse,
    CourseReviewCreate,
    CourseReviewResponse,
    EduHelpDocResponse,
    EnrollmentCreate,
    EnrollmentProgressUpdate,
    EnrollmentResponse,
    GradeCreate,
    GradeResponse,
    LessonCreate,
    LessonResponse,
    PaginatedCourses,
    StudyNoteCreate,
    StudyNoteResponse,
    StudyNoteUpdate,
    UpcomingDeadlineResponse,
)
from app.modules.education.services import crud

router = APIRouter(tags=["education"])


@router.get("/courses", response_model=PaginatedCourses)
async def list_courses(
    search: str | None = Query(default=None),
    category: str | None = Query(default=None),
    level: str | None = Query(default=None, pattern="^(beginner|intermediate|advanced)$"),
    max_price: Decimal | None = Query(default=None, ge=0),
    sort_by: str = Query(default="newest", pattern="^(newest|price_asc|price_desc|rating)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    return await crud.list_courses(
        db=db,
        search=search,
        category=category,
        level=level,
        max_price=max_price,
        sort_by=sort_by,
        page=page,
        page_size=page_size,
    )


@router.get("/categories", response_model=list[CategoryCount])
async def list_categories(db: AsyncSession = Depends(get_db)):
    return await crud.list_categories(db)


@router.get("/courses/slug/{slug}", response_model=CourseDetailResponse)
async def get_course_by_slug(slug: str, db: AsyncSession = Depends(get_db)):
    return await crud.get_course_by_slug(db, slug)


@router.get("/courses/{course_id}", response_model=CourseDetailResponse)
async def get_course_detail(course_id: int, db: AsyncSession = Depends(get_db)):
    return await crud.get_course_detail(db, course_id)


@router.post("/courses", response_model=CourseResponse, status_code=status.HTTP_201_CREATED)
async def create_course(
    payload: CourseCreate,
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    return await crud.create_course(db, payload)


@router.post(
    "/courses/{course_id}/lessons",
    response_model=LessonResponse,
    status_code=status.HTTP_201_CREATED,
)
async def add_lesson(
    course_id: int,
    payload: LessonCreate,
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    return await crud.add_lesson(db, course_id, payload)


@router.post(
    "/courses/{course_id}/reviews",
    response_model=CourseReviewResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_review(
    course_id: int,
    payload: CourseReviewCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.create_review(db, course_id, current_user, payload)


@router.post("/enrollments", response_model=EnrollmentResponse, status_code=status.HTTP_201_CREATED)
async def enroll_in_course(
    payload: EnrollmentCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.enroll_in_course(db, current_user, payload.course_id)


@router.get("/enrollments", response_model=list[EnrollmentResponse])
async def list_enrollments(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.list_user_enrollments(db, current_user)


@router.patch("/enrollments/{enrollment_id}/progress", response_model=EnrollmentResponse)
async def update_progress(
    enrollment_id: int,
    payload: EnrollmentProgressUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.update_enrollment_progress(
        db, current_user, enrollment_id, payload.progress_percent
    )


@router.post("/enrollments/{enrollment_id}/drop", response_model=EnrollmentResponse)
async def drop_enrollment(
    enrollment_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.drop_enrollment(db, current_user, enrollment_id)


@router.get("/grades", response_model=list[GradeResponse])
async def list_grades(
    course_id: int | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.list_user_grades(db, current_user, course_id)


@router.post("/grades", response_model=GradeResponse, status_code=status.HTTP_201_CREATED)
async def create_grade(
    payload: GradeCreate,
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    return await crud.create_grade(db, payload)


@router.get("/deadlines", response_model=list[UpcomingDeadlineResponse])
async def list_deadlines(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.list_upcoming_deadlines(db, current_user)


@router.get("/notes", response_model=list[StudyNoteResponse])
async def list_notes(
    course_id: int | None = Query(default=None),
    current_user: User | None = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.list_study_notes(db, current_user, course_id)


@router.post("/notes", response_model=StudyNoteResponse, status_code=status.HTTP_201_CREATED)
async def create_note(
    payload: StudyNoteCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.create_study_note(db, current_user, payload)


@router.get("/notes/{note_id}", response_model=StudyNoteResponse)
async def get_note(
    note_id: int,
    current_user: User | None = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.get_study_note(db, note_id, current_user)


@router.patch("/notes/{note_id}", response_model=StudyNoteResponse)
async def update_note(
    note_id: int,
    payload: StudyNoteUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.update_study_note(db, current_user, note_id, payload)


@router.delete("/notes/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_note(
    note_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await crud.delete_study_note(db, current_user, note_id)


@router.get("/help-docs", response_model=list[EduHelpDocResponse])
async def list_help_docs(
    doc_type: str | None = Query(default=None),
    search: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
):
    return await crud.list_help_docs(db, doc_type, search)
