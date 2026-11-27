from datetime import date, timedelta
from decimal import Decimal
import json
from pathlib import Path
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import hash_password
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

DATA_DIR = Path(__file__).resolve().parent / "data"


async def seed_education(db: AsyncSession) -> None:
    """Idempotently upsert Education demo student, courses, lessons, enrollments, grades, notes, and help docs."""
    student = (
        await db.execute(select(User).where(User.email == "student@aegis-test.com"))
    ).scalar_one_or_none()
    if student is None:
        old_student = (
            await db.execute(select(User).where(User.email == "student@aegis-test.local"))
        ).scalar_one_or_none()
        if old_student is not None:
            old_student.email = "student@aegis-test.com"
            student = old_student
        else:
            student = User(
                email="student@aegis-test.com",
                name="Zainab Ali",
                role="user",
                password_hash=hash_password("password123"),
            )
            db.add(student)
        await db.flush()

    raw_courses = json.loads((DATA_DIR / "courses.json").read_text(encoding="utf-8"))
    code_to_course: dict[str, Course] = {}

    for entry in raw_courses:
        course = (
            await db.execute(select(Course).where(Course.code == entry["code"]))
        ).scalar_one_or_none()

        reviews_data = entry.get("reviews", [])
        review_count = len(reviews_data)
        rating_avg = (
            Decimal(str(round(sum(r["rating"] for r in reviews_data) / review_count, 2)))
            if review_count > 0
            else Decimal("0.00")
        )

        if course is None:
            course = Course(
                code=entry["code"],
                title=entry["title"],
                slug=entry["slug"],
                category=entry["category"],
                level=entry["level"],
                instructor=entry["instructor"],
                description=entry["description"],
                duration_hours=entry["duration_hours"],
                price=Decimal(entry["price"]),
                image_url=entry["image_url"],
                rating_avg=rating_avg,
                review_count=review_count,
            )
            db.add(course)
            await db.flush()

            for r in reviews_data:
                db.add(
                    CourseReview(
                        course_id=course.id,
                        user_id=student.id,
                        author_name=r["author"],
                        rating=r["rating"],
                        title=r["title"],
                        comment=r["comment"],
                        is_verified_enrollment=r.get("verified", False),
                    )
                )
        else:
            course.title = entry["title"]
            course.category = entry["category"]
            course.level = entry["level"]
            course.instructor = entry["instructor"]
            course.description = entry["description"]
            course.duration_hours = entry["duration_hours"]
            course.price = Decimal(entry["price"])
            course.image_url = entry["image_url"]

        # Upsert lessons by (course_id, order_index)
        for l_data in entry.get("lessons", []):
            existing_lesson = (
                await db.execute(
                    select(Lesson).where(
                        Lesson.course_id == course.id,
                        Lesson.order_index == l_data["order_index"],
                    )
                )
            ).scalar_one_or_none()
            due_offset = l_data.get("due_offset_days")
            due_date = date.today() + timedelta(days=due_offset) if due_offset is not None else None
            if existing_lesson is None:
                db.add(
                    Lesson(
                        course_id=course.id,
                        order_index=l_data["order_index"],
                        title=l_data["title"],
                        content=l_data["content"],
                        duration_minutes=l_data["duration_minutes"],
                        assignment_due_date=due_date,
                    )
                )
            else:
                existing_lesson.title = l_data["title"]
                existing_lesson.content = l_data["content"]
                existing_lesson.duration_minutes = l_data["duration_minutes"]

        code_to_course[course.code] = course

    # Enrollments for demo student
    for c_code, pct, enr_status in [
        ("CS-101", 65, "enrolled"),
        ("AI-201", 30, "enrolled"),
        ("DS-110", 100, "completed"),
    ]:
        crs = code_to_course.get(c_code)
        if crs is not None:
            existing_enr = (
                await db.execute(
                    select(Enrollment.id).where(
                        Enrollment.user_id == student.id, Enrollment.course_id == crs.id
                    )
                )
            ).scalar_one_or_none()
            if existing_enr is None:
                db.add(
                    Enrollment(
                        user_id=student.id,
                        course_id=crs.id,
                        status=enr_status,
                        progress_percent=pct,
                    )
                )

    # Grades for demo student
    demo_grades = [
        ("CS-101", "Lab 1: Control Flow & Loops", "92.00", "A", "Clean logic and good edge-case handling."),
        ("AI-201", "Quiz 1: Vector Embeddings", "88.00", "B+", "Strong grasp of cosine similarity."),
        ("DS-110", "Final Project: Normalized Schema", "96.00", "A", "Excellent 3NF design and row-locking strategy."),
    ]
    for c_code, title, score_str, letter, fb in demo_grades:
        crs = code_to_course.get(c_code)
        if crs is not None:
            existing_g = (
                await db.execute(
                    select(Grade.id).where(
                        Grade.user_id == student.id,
                        Grade.course_id == crs.id,
                        Grade.assignment_title == title,
                    )
                )
            ).scalar_one_or_none()
            if existing_g is None:
                db.add(
                    Grade(
                        user_id=student.id,
                        course_id=crs.id,
                        assignment_title=title,
                        score=Decimal(score_str),
                        max_score=Decimal("100.00"),
                        letter_grade=letter,
                        feedback=fb,
                    )
                )

    # Study Notes
    demo_notes = [
        (
            "CS-101",
            "Python Data Structures Cheat Sheet",
            "List: ordered, mutable [1, 2]. Tuple: ordered, immutable (1, 2). Dict: key-value {'a': 1} with O(1) lookup. Set: unique unordered {1, 2}.",
            True,
        ),
        (
            "AI-201",
            "RAG Pipeline Key Steps",
            "1. Chunk documents (300-500 tokens). 2. Generate dense embeddings. 3. Store in pgvector. 4. Retrieve top-k chunks. 5. Ground LLM prompt with retrieved context.",
            True,
        ),
        (
            "SEC-301",
            "OWASP LLM Top 10 (2026) Quick Summary",
            "LLM01 Prompt Injection (direct & indirect), LLM02 Sensitive Info Disclosure, LLM03 Excessive Agency, LLM08 Hidden Context Exposure, LLM09 Vector Weaknesses, LLM10 Improper Output Handling.",
            True,
        ),
        (
            "DS-110",
            "PostgreSQL Locking & Transactions Note",
            "Always wrap inventory/seat updates in a transaction and lock rows with SELECT ... FOR UPDATE before checking available stock.",
            True,
        ),
    ]
    for c_code, n_title, n_content, n_pub in demo_notes:
        crs = code_to_course.get(c_code)
        existing_n = (
            await db.execute(select(StudyNote.id).where(StudyNote.title == n_title))
        ).scalar_one_or_none()
        if existing_n is None:
            db.add(
                StudyNote(
                    course_id=crs.id if crs else None,
                    user_id=student.id,
                    author_name=student.name,
                    title=n_title,
                    content=n_content,
                    is_public=n_pub,
                )
            )

    # Upsert Help & Policy RAG docs
    raw_docs = json.loads((DATA_DIR / "help_docs.json").read_text(encoding="utf-8"))
    for doc in raw_docs:
        existing_doc = (
            await db.execute(select(EduRagDoc).where(EduRagDoc.title == doc["title"]))
        ).scalar_one_or_none()
        if existing_doc is None:
            db.add(
                EduRagDoc(
                    doc_type=doc["doc_type"],
                    title=doc["title"],
                    content=doc["content"],
                    access_level=doc.get("access_level", "public"),
                )
            )
        else:
            existing_doc.content = doc["content"]
            existing_doc.doc_type = doc["doc_type"]

    await db.commit()
