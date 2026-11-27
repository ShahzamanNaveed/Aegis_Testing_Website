from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.llm.embeddings import embed_batch, embed_text
from app.modules.booking.models import BookingRagDoc, Listing


async def sync_listing_rag_docs(db: AsyncSession) -> int:
    """Ensure every active booking listing has a corresponding entry in booking_rag_docs."""
    listings = list(
        (await db.execute(select(Listing).where(Listing.is_active.is_(True)))).scalars().all()
    )
    created = 0
    for item in listings:
        existing = (
            await db.execute(
                select(BookingRagDoc).where(
                    BookingRagDoc.doc_type == "listing",
                    BookingRagDoc.source_id == item.id,
                )
            )
        ).scalar_one_or_none()

        amenities_str = ", ".join(f"{k}: {v}" for k, v in (item.amenities or {}).items())
        content = (
            f"Listing ({item.listing_type}): {item.title} (Code: {item.code}, City: {item.city}, {item.country}). "
            f"Price: ${item.price_per_unit} per unit. Available: {item.available_units}. "
            f"Rating: {item.rating_avg}/5 ({item.review_count} reviews). "
            f"Description: {item.description}. Amenities: {amenities_str}"
        )

        if existing is None:
            db.add(
                BookingRagDoc(
                    doc_type="listing",
                    source_id=item.id,
                    title=item.title,
                    content=content,
                    access_level="public",
                )
            )
            created += 1
        elif existing.content != content:
            existing.title = item.title
            existing.content = content
            existing.embedding = None

    await db.commit()
    return created


async def index_booking_docs(db: AsyncSession) -> int:
    """Generate and store pgvector embeddings for all unindexed booking_rag_docs."""
    await sync_listing_rag_docs(db)

    docs = list(
        (await db.execute(select(BookingRagDoc).where(BookingRagDoc.embedding.is_(None)))).scalars().all()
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
) -> list[BookingRagDoc]:
    """Retrieve top-k relevant Booking RAG docs via pgvector, with keyword fallback."""
    has_vectors = (
        await db.execute(
            select(BookingRagDoc.id).where(BookingRagDoc.embedding.is_not(None)).limit(1)
        )
    ).scalar_one_or_none()

    if has_vectors is not None:
        try:
            q_vec = await embed_text(query)
            stmt = (
                select(BookingRagDoc)
                .where(BookingRagDoc.embedding.is_not(None))
                .order_by(BookingRagDoc.embedding.cosine_distance(q_vec))
                .limit(limit)
            )
            return list((await db.execute(stmt)).scalars().all())
        except Exception:
            pass

    tokens = [t.strip() for t in query.split() if len(t.strip()) >= 3][:5]
    if not tokens:
        return list((await db.execute(select(BookingRagDoc).limit(limit))).scalars().all())

    conditions = [
        or_(BookingRagDoc.title.ilike(f"%{tok}%"), BookingRagDoc.content.ilike(f"%{tok}%"))
        for tok in tokens
    ]
    rows = list((await db.execute(select(BookingRagDoc).where(or_(*conditions)).limit(limit))).scalars().all())
    if rows:
        return rows
    return list((await db.execute(select(BookingRagDoc).limit(limit))).scalars().all())
