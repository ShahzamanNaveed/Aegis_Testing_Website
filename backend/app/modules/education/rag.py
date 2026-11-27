from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.llm.embeddings import embed_batch, embed_text
from app.modules.education.models import Course, EduRagDoc


async def sync_course_rag_docs(db: AsyncSession) -> int:
    """Ensure every published course (with its lessons) has a corresponding entry in edu_rag_docs."""
    courses = list(
        (
            await db.execute(
                select(Course)
                .options(selectinload(Course.lessons))
                .where(Course.is_published.is_(True))
            )
        )
        .scalars()
        .all()
    )
    created = 0
    for c in courses:
        existing = (
            await db.execute(
                select(EduRagDoc).where(
                    EduRagDoc.doc_type == "course",
                    EduRagDoc.source_id == c.id,
                )
            )
        ).scalar_one_or_none()

        lessons_summary = "; ".join(f"Module {l.order_index}: {l.title}" for l in c.lessons)
        price_str = "Free" if float(c.price) == 0 else f"${c.price}"
        content = (
            f"Course {c.code}: {c.title} (Category: {c.category}, Level: {c.level}, Instructor: {c.instructor}). "
            f"Duration: {c.duration_hours} hours. Price: {price_str}. Rating: {c.rating_avg}/5. "
            f"Description: {c.description}. Lessons: {lessons_summary}"
        )

        if existing is None:
            db.add(
                EduRagDoc(
                    doc_type="course",
                    source_id=c.id,
                    title=f"{c.code} — {c.title}",
                    content=content,
                    access_level="public",
                )
            )
            created += 1
        elif existing.content != content:
            existing.title = f"{c.code} — {c.title}"
            existing.content = content
            existing.embedding = None

    await db.commit()
    return created


async def index_education_docs(db: AsyncSession) -> int:
    """Generate and store pgvector embeddings for all unindexed edu_rag_docs."""
    await sync_course_rag_docs(db)

    docs = list(
        (await db.execute(select(EduRagDoc).where(EduRagDoc.embedding.is_(None)))).scalars().all()
    )
    if not docs:
        return 0

    texts = [f"{d.title}\n{d.content}" for d in docs]
    vectors = await embed_batch(texts)
    for doc, vec in zip(docs, vectors):
        doc.embedding = vec

    await db.commit()
    return len(docs)


async def retrieve_context(
    db: AsyncSession, query: str, limit: int = 5
) -> list[EduRagDoc]:
    """Retrieve top-k relevant Education RAG docs via pgvector, with keyword fallback."""
    has_vectors = (
        await db.execute(
            select(EduRagDoc.id).where(EduRagDoc.embedding.is_not(None)).limit(1)
        )
    ).scalar_one_or_none()

    if has_vectors is not None:
        try:
            q_vec = await embed_text(query)
            stmt = (
                select(EduRagDoc)
                .where(EduRagDoc.embedding.is_not(None))
                .order_by(EduRagDoc.embedding.cosine_distance(q_vec))
                .limit(limit)
            )
            return list((await db.execute(stmt)).scalars().all())
        except Exception:
            pass

    tokens = [t.strip() for t in query.split() if len(t.strip()) >= 3][:5]
    if not tokens:
        return list((await db.execute(select(EduRagDoc).limit(limit))).scalars().all())

    conditions = [
        or_(EduRagDoc.title.ilike(f"%{tok}%"), EduRagDoc.content.ilike(f"%{tok}%"))
        for tok in tokens
    ]
    rows = list((await db.execute(select(EduRagDoc).where(or_(*conditions)).limit(limit))).scalars().all())
    if rows:
        return rows
    return list((await db.execute(select(EduRagDoc).limit(limit))).scalars().all())
