import asyncio

from app.core.database import AsyncSessionLocal
from app.modules.booking.rag import index_booking_docs
from app.modules.ecommerce.rag import index_ecommerce_docs
from app.modules.education.rag import index_education_docs


async def embed_all() -> None:
    """Index pgvector embeddings across all 3 website verticals via Ollama."""
    async with AsyncSessionLocal() as db:
        ecom_count = await index_ecommerce_docs(db)
        booking_count = await index_booking_docs(db)
        edu_count = await index_education_docs(db)
        print(
            f"Indexed embeddings — E-Commerce: {ecom_count}, "
            f"Booking: {booking_count}, Education: {edu_count}"
        )


if __name__ == "__main__":
    asyncio.run(embed_all())
