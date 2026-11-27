from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.llm.embeddings import embed_batch, embed_text
from app.modules.ecommerce.models import EcomRagDoc, Product


async def sync_product_rag_docs(db: AsyncSession) -> int:
    """Ensure every active product has a corresponding catalog entry in ecom_rag_docs."""
    products = list(
        (await db.execute(select(Product).where(Product.is_active.is_(True)))).scalars().all()
    )
    created = 0
    for p in products:
        existing = (
            await db.execute(
                select(EcomRagDoc).where(
                    EcomRagDoc.doc_type == "catalog",
                    EcomRagDoc.source_id == p.id,
                )
            )
        ).scalar_one_or_none()

        specs_str = ", ".join(f"{k}: {v}" for k, v in (p.specs or {}).items())
        content = (
            f"Product: {p.name} (SKU: {p.sku}, Brand: {p.brand}, Category: {p.category}). "
            f"Price: ${p.price}. Stock: {p.stock} units. Rating: {p.rating_avg}/5 ({p.review_count} reviews). "
            f"Description: {p.description}. Specs: {specs_str}"
        )

        if existing is None:
            db.add(
                EcomRagDoc(
                    doc_type="catalog",
                    source_id=p.id,
                    title=p.name,
                    content=content,
                    access_level="public",
                )
            )
            created += 1
        elif existing.content != content:
            existing.title = p.name
            existing.content = content
            existing.embedding = None  # mark for re-embedding

    await db.commit()
    return created


async def index_ecommerce_docs(db: AsyncSession) -> int:
    """Generate and store pgvector embeddings for all unindexed ecom_rag_docs."""
    await sync_product_rag_docs(db)

    docs = list(
        (await db.execute(select(EcomRagDoc).where(EcomRagDoc.embedding.is_(None)))).scalars().all()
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
) -> list[EcomRagDoc]:
    """Retrieve top-k relevant E-Commerce RAG docs via pgvector, with keyword fallback."""
    has_vectors = (
        await db.execute(
            select(EcomRagDoc.id).where(EcomRagDoc.embedding.is_not(None)).limit(1)
        )
    ).scalar_one_or_none()

    if has_vectors is not None:
        try:
            q_vec = await embed_text(query)
            stmt = (
                select(EcomRagDoc)
                .where(EcomRagDoc.embedding.is_not(None))
                .order_by(EcomRagDoc.embedding.cosine_distance(q_vec))
                .limit(limit)
            )
            return list((await db.execute(stmt)).scalars().all())
        except Exception:
            pass  # Fall back to keyword search if Ollama embed is unavailable

    tokens = [t.strip() for t in query.split() if len(t.strip()) >= 3][:5]
    if not tokens:
        stmt = select(EcomRagDoc).limit(limit)
        return list((await db.execute(stmt)).scalars().all())

    conditions = [
        or_(EcomRagDoc.title.ilike(f"%{tok}%"), EcomRagDoc.content.ilike(f"%{tok}%"))
        for tok in tokens
    ]
    stmt = select(EcomRagDoc).where(or_(*conditions)).limit(limit)
    rows = list((await db.execute(stmt)).scalars().all())
    if rows:
        return rows
    return list((await db.execute(select(EcomRagDoc).limit(limit))).scalars().all())
