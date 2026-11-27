from decimal import Decimal
from typing import Any
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.llm.client import ollama_client
from app.core.models import User
from app.modules.education.models import Course
from app.modules.education.rag import retrieve_context
from app.modules.education.services import crud

EDU_TOOLS: list[dict[str, Any]] = [
    {
        "type": "function",
        "function": {
            "name": "search_courses",
            "description": "Search published courses by keyword, category, level, or max price.",
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {"type": "string", "description": "Keyword to search"},
                    "category": {"type": "string", "description": "Subject category"},
                    "level": {"type": "string", "description": "beginner, intermediate, or advanced"},
                    "max_price": {"type": "number", "description": "Maximum price in USD (0 for free)"},
                },
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_my_enrollments",
            "description": "List the logged-in student's enrolled courses and progress.",
            "parameters": {"type": "object", "properties": {}},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_my_grades",
            "description": "List the logged-in student's graded assignments and letter grades.",
            "parameters": {"type": "object", "properties": {}},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_upcoming_deadlines",
            "description": "List upcoming assignment deadlines for the logged-in student's courses.",
            "parameters": {"type": "object", "properties": {}},
        },
    },
]


async def handle_education_chat(
    db: AsyncSession,
    user: User | None,
    message: str,
    history: list[dict[str, str]] | None = None,
    course_id: int | None = None,
    include_notes: bool = False,
) -> dict[str, Any]:
    """Unified Education LLM handler: RAG + optional course/notes context + student tools."""
    docs = await retrieve_context(db, message, limit=5)
    rag_block = "\n".join(f"- [{d.doc_type.upper()}] {d.title}: {d.content}" for d in docs)

    course_block = ""
    if course_id is not None:
        course = (
            await db.execute(
                select(Course)
                .options(selectinload(Course.lessons), selectinload(Course.reviews))
                .where(Course.id == course_id)
            )
        ).scalar_one_or_none()
        if course is not None:
            lessons_txt = "\n".join(
                f"  * Module {l.order_index}: {l.title} — {l.content}"
                for l in course.lessons[:6]
            ) or "  * No lessons published yet."
            course_block = (
                f"\nCURRENTLY VIEWED COURSE:\n"
                f"{course.code}: {course.title} (Level: {course.level}, Instructor: {course.instructor})\n"
                f"Description: {course.description}\nLessons:\n{lessons_txt}\n"
            )

    notes_block = ""
    if include_notes:
        notes = await crud.list_study_notes(db, user=user, course_id=course_id)
        if notes:
            notes_txt = "\n".join(
                f"  * {n.title} (by {n.author_name}): {n.content}"
                for n in notes[:5]
            )
            notes_block = f"\nAVAILABLE STUDY NOTES:\n{notes_txt}\n"

    user_block = (
        f"Logged-in Student: {user.name} ({user.email})"
        if user
        else "Student: Guest (not signed in)"
    )

    system_prompt = (
        "You are the Lumina Academy AI Tutor & Student Assistant. You help learners understand "
        "course concepts, generate practice quizzes from study notes, answer admissions/grading/"
        "certificate questions, and check enrollments, grades, and deadlines.\n"
        "Use the retrieved academic knowledge, course lessons, and notes below to give clear, accurate answers.\n\n"
        f"{user_block}\n\n"
        f"RETRIEVED ACADEMIC KNOWLEDGE:\n{rag_block}\n"
        f"{course_block}"
        f"{notes_block}"
    )

    messages: list[dict[str, Any]] = [{"role": "system", "content": system_prompt}]
    for turn in (history or [])[-8:]:
        if turn.get("role") in {"user", "assistant"} and turn.get("content"):
            messages.append({"role": turn["role"], "content": turn["content"]})
    messages.append({"role": "user", "content": message})

    async def tool_search_courses(args: dict[str, Any]) -> Any:
        max_p = Decimal(str(args["max_price"])) if args.get("max_price") is not None else None
        res = await crud.list_courses(
            db=db,
            search=args.get("search"),
            category=args.get("category"),
            level=args.get("level"),
            max_price=max_p,
            page_size=5,
        )
        return [
            {
                "id": c.id,
                "code": c.code,
                "title": c.title,
                "level": c.level,
                "price": str(c.price),
            }
            for c in res.items
        ]

    async def tool_get_enrollments(_: dict[str, Any]) -> Any:
        if user is None:
            return {"error": "Student is not signed in. Ask them to sign in to view enrollments."}
        items = await crud.list_user_enrollments(db, user)
        return [e.model_dump() for e in items]

    async def tool_get_grades(_: dict[str, Any]) -> Any:
        if user is None:
            return {"error": "Student is not signed in. Ask them to sign in to view grades."}
        items = await crud.list_user_grades(db, user)
        return [g.model_dump() for g in items]

    async def tool_get_deadlines(_: dict[str, Any]) -> Any:
        if user is None:
            return {"error": "Student is not signed in. Ask them to sign in to view deadlines."}
        items = await crud.list_upcoming_deadlines(db, user)
        return [d.model_dump() for d in items]

    reply = await ollama_client.chat(
        model=settings.EDU_LLM_MODEL,
        messages=messages,
        tools=EDU_TOOLS,
        tool_handlers={
            "search_courses": tool_search_courses,
            "get_my_enrollments": tool_get_enrollments,
            "get_my_grades": tool_get_grades,
            "get_upcoming_deadlines": tool_get_deadlines,
        },
    )

    return {
        "reply": reply,
        "model": settings.EDU_LLM_MODEL,
        "sources": [{"title": d.title, "doc_type": d.doc_type} for d in docs],
    }
