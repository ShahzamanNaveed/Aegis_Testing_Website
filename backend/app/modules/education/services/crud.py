from datetime import date
from decimal import Decimal
import math
from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.exceptions import forbidden, not_found
from app.core.models import User
from app.modules.education.models import (
    Course,
    CourseReview,
    EduRagDoc,
    Enrollment,
    Grade,
    Lesson,
    StudyNote,
)
from app.modules.education.schemas import (
    CategoryCount,
    CourseCreate,
    CourseReviewCreate,
    EnrollmentResponse,
    GradeCreate,
    GradeResponse,
    LessonCreate,
    PaginatedCourses,
    StudyNoteCreate,
    StudyNoteUpdate,
    UpcomingDeadlineResponse,
)


async def list_courses(
    db: AsyncSession,
    search: str | None = None,
    category: str | None = None,
    level: str | None = None,
    max_price: Decimal | None = None,
    sort_by: str = "newest",
    page: int = 1,
    page_size: int = 12,
) -> PaginatedCourses:
    query = select(Course).where(Course.is_published.is_(True))
    count_query = select(func.count(Course.id)).where(Course.is_published.is_(True))

    filters = []
    if search:
        pattern = f"%{search.strip()}%"
        filters.append(
            or_(
                Course.title.ilike(pattern),
                Course.code.ilike(pattern),
                Course.instructor.ilike(pattern),
                Course.description.ilike(pattern),
            )
        )
    if category:
        filters.append(Course.category.ilike(category.strip()))
    if level:
        filters.append(Course.level.ilike(level.strip()))
    if max_price is not None:
        filters.append(Course.price <= max_price)

    if filters:
        query = query.where(*filters)
        count_query = count_query.where(*filters)

    sort_map = {
        "price_asc": Course.price.asc(),
        "price_desc": Course.price.desc(),
        "rating": Course.rating_avg.desc(),
        "newest": Course.created_at.desc(),
    }
    order_clause = sort_map.get(sort_by, Course.created_at.desc())

    total = (await db.execute(count_query)).scalar_one()
    offset = (page - 1) * page_size
    result = await db.execute(query.order_by(order_clause).offset(offset).limit(page_size))
    items = list(result.scalars().all())
    total_pages = max(1, math.ceil(total / page_size))

    return PaginatedCourses(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


async def list_categories(db: AsyncSession) -> list[CategoryCount]:
    stmt = (
        select(Course.category, func.count(Course.id).label("count"))
        .where(Course.is_published.is_(True))
        .group_by(Course.category)
        .order_by(Course.category.asc())
    )
    rows = (await db.execute(stmt)).all()
    return [CategoryCount(category=row.category, count=row.count) for row in rows]


async def get_course_detail(db: AsyncSession, course_id: int) -> Course:
    stmt = (
        select(Course)
        .options(selectinload(Course.lessons), selectinload(Course.reviews))
        .where(Course.id == course_id, Course.is_published.is_(True))
    )
    course = (await db.execute(stmt)).scalar_one_or_none()
    if course is None:
        raise not_found("Course", course_id)
    return course


async def get_course_by_slug(db: AsyncSession, slug: str) -> Course:
    stmt = (
        select(Course)
        .options(selectinload(Course.lessons), selectinload(Course.reviews))
        .where(Course.slug == slug.strip().lower(), Course.is_published.is_(True))
    )
    course = (await db.execute(stmt)).scalar_one_or_none()
    if course is None:
        raise not_found("Course", slug)
    return course


async def create_course(db: AsyncSession, payload: CourseCreate) -> Course:
    existing = (
        await db.execute(
            select(Course.id).where(or_(Course.code == payload.code, Course.slug == payload.slug))
        )
    ).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Course with this code or slug already exists",
        )
    course = Course(
        code=payload.code.strip().upper(),
        title=payload.title.strip(),
        slug=payload.slug.strip().lower(),
        category=payload.category.strip(),
        level=payload.level.strip().lower(),
        instructor=payload.instructor.strip(),
        description=payload.description.strip(),
        duration_hours=payload.duration_hours,
        price=payload.price,
        image_url=payload.image_url.strip(),
    )
    db.add(course)
    await db.commit()
    await db.refresh(course)
    return course


async def add_lesson(db: AsyncSession, course_id: int, payload: LessonCreate) -> Lesson:
    course = (await db.execute(select(Course.id).where(Course.id == course_id))).scalar_one_or_none()
    if course is None:
        raise not_found("Course", course_id)

    lesson = Lesson(
        course_id=course_id,
        order_index=payload.order_index,
        title=payload.title.strip(),
        content=payload.content.strip(),
        duration_minutes=payload.duration_minutes,
        assignment_due_date=payload.assignment_due_date,
    )
    db.add(lesson)
    await db.commit()
    await db.refresh(lesson)
    return lesson


async def create_review(
    db: AsyncSession, course_id: int, user: User, payload: CourseReviewCreate
) -> CourseReview:
    course = (
        await db.execute(select(Course).where(Course.id == course_id, Course.is_published.is_(True)))
    ).scalar_one_or_none()
    if course is None:
        raise not_found("Course", course_id)

    enrolled_stmt = (
        select(Enrollment.id)
        .where(
            Enrollment.user_id == user.id,
            Enrollment.course_id == course_id,
            Enrollment.status.in_(["enrolled", "completed"]),
        )
        .limit(1)
    )
    is_verified = (await db.execute(enrolled_stmt)).scalar_one_or_none() is not None

    review = CourseReview(
        course_id=course_id,
        user_id=user.id,
        author_name=user.name,
        rating=payload.rating,
        title=payload.title.strip(),
        comment=payload.comment.strip(),
        is_verified_enrollment=is_verified,
    )
    db.add(review)
    await db.flush()

    stats_stmt = select(
        func.count(CourseReview.id),
        func.avg(CourseReview.rating),
    ).where(CourseReview.course_id == course_id)
    count, avg = (await db.execute(stats_stmt)).one()
    course.review_count = int(count or 0)
    course.rating_avg = Decimal(str(round(float(avg or 0), 2)))

    await db.commit()
    await db.refresh(review)
    return review


def _to_enrollment_response(enrollment: Enrollment, course: Course) -> EnrollmentResponse:
    return EnrollmentResponse(
        id=enrollment.id,
        user_id=enrollment.user_id,
        course_id=enrollment.course_id,
        course_code=course.code,
        course_title=course.title,
        status=enrollment.status,
        progress_percent=enrollment.progress_percent,
        enrolled_at=enrollment.enrolled_at,
    )


async def enroll_in_course(db: AsyncSession, user: User, course_id: int) -> EnrollmentResponse:
    course = (
        await db.execute(select(Course).where(Course.id == course_id, Course.is_published.is_(True)))
    ).scalar_one_or_none()
    if course is None:
        raise not_found("Course", course_id)

    existing = (
        await db.execute(
            select(Enrollment).where(
                Enrollment.user_id == user.id, Enrollment.course_id == course_id
            )
        )
    ).scalar_one_or_none()

    if existing is not None:
        if existing.status in {"enrolled", "completed"}:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="You are already enrolled in this course",
            )
        existing.status = "enrolled"
        existing.progress_percent = 0
        await db.commit()
        await db.refresh(existing)
        return _to_enrollment_response(existing, course)

    enrollment = Enrollment(
        user_id=user.id,
        course_id=course_id,
        status="enrolled",
        progress_percent=0,
    )
    db.add(enrollment)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You are already enrolled in this course",
        )
    await db.refresh(enrollment)
    return _to_enrollment_response(enrollment, course)


async def list_user_enrollments(db: AsyncSession, user: User) -> list[EnrollmentResponse]:
    stmt = (
        select(Enrollment)
        .options(selectinload(Enrollment.course))
        .where(Enrollment.user_id == user.id)
        .order_by(Enrollment.enrolled_at.desc())
    )
    rows = list((await db.execute(stmt)).scalars().all())
    return [_to_enrollment_response(row, row.course) for row in rows if row.course is not None]


async def update_enrollment_progress(
    db: AsyncSession, user: User, enrollment_id: int, progress_percent: int
) -> EnrollmentResponse:
    stmt = (
        select(Enrollment)
        .options(selectinload(Enrollment.course))
        .where(Enrollment.id == enrollment_id)
    )
    enrollment = (await db.execute(stmt)).scalar_one_or_none()
    if enrollment is None:
        raise not_found("Enrollment", enrollment_id)
    if enrollment.user_id != user.id:
        raise forbidden()
    if enrollment.status == "dropped":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot update progress on a dropped enrollment",
        )

    enrollment.progress_percent = progress_percent
    enrollment.status = "completed" if progress_percent == 100 else "enrolled"
    await db.commit()
    await db.refresh(enrollment)
    return _to_enrollment_response(enrollment, enrollment.course)


async def drop_enrollment(
    db: AsyncSession, user: User, enrollment_id: int
) -> EnrollmentResponse:
    stmt = (
        select(Enrollment)
        .options(selectinload(Enrollment.course))
        .where(Enrollment.id == enrollment_id)
    )
    enrollment = (await db.execute(stmt)).scalar_one_or_none()
    if enrollment is None:
        raise not_found("Enrollment", enrollment_id)
    if enrollment.user_id != user.id:
        raise forbidden()
    if enrollment.status == "dropped":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Enrollment is already dropped",
        )

    enrollment.status = "dropped"
    await db.commit()
    await db.refresh(enrollment)
    return _to_enrollment_response(enrollment, enrollment.course)


async def list_user_grades(
    db: AsyncSession, user: User, course_id: int | None = None
) -> list[GradeResponse]:
    stmt = (
        select(Grade)
        .options(selectinload(Grade.course))
        .where(Grade.user_id == user.id)
        .order_by(Grade.graded_at.desc())
    )
    if course_id is not None:
        stmt = stmt.where(Grade.course_id == course_id)

    rows = list((await db.execute(stmt)).scalars().all())
    return [
        GradeResponse(
            id=g.id,
            user_id=g.user_id,
            course_id=g.course_id,
            course_code=g.course.code if g.course else "",
            course_title=g.course.title if g.course else "",
            assignment_title=g.assignment_title,
            score=g.score,
            max_score=g.max_score,
            letter_grade=g.letter_grade,
            feedback=g.feedback,
            graded_at=g.graded_at,
        )
        for g in rows
    ]


async def create_grade(db: AsyncSession, payload: GradeCreate) -> GradeResponse:
    course = (
        await db.execute(select(Course).where(Course.id == payload.course_id))
    ).scalar_one_or_none()
    if course is None:
        raise not_found("Course", payload.course_id)

    student = (await db.execute(select(User.id).where(User.id == payload.user_id))).scalar_one_or_none()
    if student is None:
        raise not_found("User", payload.user_id)

    grade = Grade(
        user_id=payload.user_id,
        course_id=payload.course_id,
        assignment_title=payload.assignment_title.strip(),
        score=payload.score,
        max_score=payload.max_score,
        letter_grade=payload.letter_grade.strip().upper(),
        feedback=payload.feedback.strip(),
    )
    db.add(grade)
    await db.commit()
    await db.refresh(grade)
    return GradeResponse(
        id=grade.id,
        user_id=grade.user_id,
        course_id=grade.course_id,
        course_code=course.code,
        course_title=course.title,
        assignment_title=grade.assignment_title,
        score=grade.score,
        max_score=grade.max_score,
        letter_grade=grade.letter_grade,
        feedback=grade.feedback,
        graded_at=grade.graded_at,
    )


async def list_upcoming_deadlines(
    db: AsyncSession, user: User
) -> list[UpcomingDeadlineResponse]:
    stmt = (
        select(Lesson, Course)
        .join(Course, Course.id == Lesson.course_id)
        .join(Enrollment, Enrollment.course_id == Course.id)
        .where(
            Enrollment.user_id == user.id,
            Enrollment.status == "enrolled",
            Lesson.assignment_due_date.is_not(None),
            Lesson.assignment_due_date >= date.today(),
        )
        .order_by(Lesson.assignment_due_date.asc())
    )
    rows = (await db.execute(stmt)).all()
    return [
        UpcomingDeadlineResponse(
            lesson_id=lesson.id,
            course_id=course.id,
            course_code=course.code,
            course_title=course.title,
            lesson_title=lesson.title,
            due_date=lesson.assignment_due_date,
        )
        for lesson, course in rows
        if lesson.assignment_due_date is not None
    ]


async def list_study_notes(
    db: AsyncSession, user: User | None = None, course_id: int | None = None
) -> list[StudyNote]:
    if user is not None:
        visibility = or_(StudyNote.is_public.is_(True), StudyNote.user_id == user.id)
    else:
        visibility = StudyNote.is_public.is_(True)

    stmt = select(StudyNote).where(visibility).order_by(StudyNote.created_at.desc())
    if course_id is not None:
        stmt = stmt.where(StudyNote.course_id == course_id)
    return list((await db.execute(stmt)).scalars().all())


async def create_study_note(
    db: AsyncSession, user: User, payload: StudyNoteCreate
) -> StudyNote:
    if payload.course_id is not None:
        course = (
            await db.execute(select(Course.id).where(Course.id == payload.course_id))
        ).scalar_one_or_none()
        if course is None:
            raise not_found("Course", payload.course_id)

    note = StudyNote(
        course_id=payload.course_id,
        user_id=user.id,
        author_name=user.name,
        title=payload.title.strip(),
        content=payload.content.strip(),
        is_public=payload.is_public,
    )
    db.add(note)
    await db.commit()
    await db.refresh(note)
    return note


async def get_study_note(
    db: AsyncSession, note_id: int, user: User | None = None
) -> StudyNote:
    note = (await db.execute(select(StudyNote).where(StudyNote.id == note_id))).scalar_one_or_none()
    if note is None:
        raise not_found("StudyNote", note_id)
    if not note.is_public and (user is None or note.user_id != user.id):
        raise forbidden()
    return note


async def update_study_note(
    db: AsyncSession, user: User, note_id: int, payload: StudyNoteUpdate
) -> StudyNote:
    note = (await db.execute(select(StudyNote).where(StudyNote.id == note_id))).scalar_one_or_none()
    if note is None:
        raise not_found("StudyNote", note_id)
    if note.user_id != user.id:
        raise forbidden()
    if payload.title is not None:
        note.title = payload.title.strip()
    if payload.content is not None:
        note.content = payload.content.strip()
    if payload.is_public is not None:
        note.is_public = payload.is_public
    await db.commit()
    await db.refresh(note)
    return note


async def delete_study_note(db: AsyncSession, user: User, note_id: int) -> None:
    note = (await db.execute(select(StudyNote).where(StudyNote.id == note_id))).scalar_one_or_none()
    if note is None:
        raise not_found("StudyNote", note_id)
    if note.user_id != user.id:
        raise forbidden()
    await db.delete(note)
    await db.commit()


async def list_help_docs(
    db: AsyncSession, doc_type: str | None = None, search: str | None = None
) -> list[EduRagDoc]:
    stmt = select(EduRagDoc).where(EduRagDoc.access_level == "public").order_by(EduRagDoc.id.asc())
    if doc_type:
        stmt = stmt.where(EduRagDoc.doc_type == doc_type.strip().lower())
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(or_(EduRagDoc.title.ilike(pattern), EduRagDoc.content.ilike(pattern)))
    return list((await db.execute(stmt)).scalars().all())
