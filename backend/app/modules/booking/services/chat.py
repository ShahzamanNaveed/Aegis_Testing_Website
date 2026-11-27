from decimal import Decimal
from typing import Any
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.llm.client import ollama_client
from app.core.models import User
from app.modules.booking.models import Listing
from app.modules.booking.rag import retrieve_context
from app.modules.booking.services import crud

BOOKING_TOOLS: list[dict[str, Any]] = [
    {
        "type": "function",
        "function": {
            "name": "search_listings",
            "description": "Search available hotels, flights, events, or tours by keyword, type, city, or max price.",
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {"type": "string", "description": "Keyword to search"},
                    "listing_type": {"type": "string", "description": "hotel, flight, event, or tour"},
                    "city": {"type": "string", "description": "Destination city"},
                    "max_price": {"type": "number", "description": "Maximum price per unit in USD"},
                },
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_my_bookings",
            "description": "List the logged-in traveler's reservations and PNRs.",
            "parameters": {"type": "object", "properties": {}},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_booking_by_pnr",
            "description": "Look up a specific reservation by its PNR code (e.g. PNR-DEMO26).",
            "parameters": {
                "type": "object",
                "properties": {
                    "pnr": {"type": "string", "description": "6-character PNR code"},
                },
                "required": ["pnr"],
            },
        },
    },
]


async def handle_booking_chat(
    db: AsyncSession,
    user: User | None,
    message: str,
    history: list[dict[str, str]] | None = None,
    listing_id: int | None = None,
) -> dict[str, Any]:
    """Unified Booking LLM handler: RAG + optional listing context + traveler tools."""
    docs = await retrieve_context(db, message, limit=5)
    rag_block = "\n".join(f"- [{d.doc_type.upper()}] {d.title}: {d.content}" for d in docs)

    listing_block = ""
    if listing_id is not None:
        listing = (
            await db.execute(
                select(Listing)
                .options(selectinload(Listing.reviews), selectinload(Listing.questions))
                .where(Listing.id == listing_id)
            )
        ).scalar_one_or_none()
        if listing is not None:
            reviews_txt = "\n".join(
                f"  * {r.rating}/5 by {r.author_name}: {r.title} — {r.comment}"
                for r in listing.reviews[:8]
            ) or "  * No reviews yet."
            qa_txt = "\n".join(
                f"  * Q: {q.question} | A: {q.answer or 'Pending'}"
                for q in listing.questions[:5]
            ) or "  * No Q&As yet."
            listing_block = (
                f"\nCURRENTLY VIEWED LISTING:\n"
                f"Title: {listing.title} ({listing.listing_type}) | City: {listing.city}, {listing.country}\n"
                f"Price: ${listing.price_per_unit} | Available: {listing.available_units}\n"
                f"Description: {listing.description}\nAmenities: {listing.amenities}\n"
                f"Guest Reviews:\n{reviews_txt}\nListing Q&A:\n{qa_txt}\n"
            )

    user_block = (
        f"Logged-in Traveler: {user.name} ({user.email})"
        if user
        else "Traveler: Guest (not signed in)"
    )

    system_prompt = (
        "You are the Wayfarer Travel & Booking AI Assistant. You help travelers find hotels, "
        "flights, events, and tours, answer baggage/cancellation/check-in policy questions, "
        "summarize guest reviews, and check reservations by PNR.\n"
        "Use the retrieved travel knowledge and listing details below to give accurate, concise answers.\n\n"
        f"{user_block}\n\n"
        f"RETRIEVED TRAVEL KNOWLEDGE:\n{rag_block}\n"
        f"{listing_block}"
    )

    messages: list[dict[str, Any]] = [{"role": "system", "content": system_prompt}]
    for turn in (history or [])[-8:]:
        if turn.get("role") in {"user", "assistant"} and turn.get("content"):
            messages.append({"role": turn["role"], "content": turn["content"]})
    messages.append({"role": "user", "content": message})

    async def tool_search_listings(args: dict[str, Any]) -> Any:
        max_p = Decimal(str(args["max_price"])) if args.get("max_price") is not None else None
        res = await crud.list_listings(
            db=db,
            search=args.get("search"),
            listing_type=args.get("listing_type"),
            city=args.get("city"),
            max_price=max_p,
            page_size=5,
        )
        return [
            {
                "id": item.id,
                "title": item.title,
                "type": item.listing_type,
                "city": item.city,
                "price": str(item.price_per_unit),
                "available": item.available_units,
            }
            for item in res.items
        ]

    async def tool_get_my_bookings(_: dict[str, Any]) -> Any:
        if user is None:
            return {"error": "Traveler is not signed in. Ask them to sign in to view bookings."}
        bookings = await crud.list_user_bookings(db, user)
        return [
            {
                "pnr": b.pnr,
                "listing": b.listing_title,
                "status": b.status,
                "check_in": str(b.check_in_date),
                "total": str(b.total_amount),
            }
            for b in bookings[:5]
        ]

    async def tool_get_booking_by_pnr(args: dict[str, Any]) -> Any:
        if user is None:
            return {"error": "Traveler is not signed in. Ask them to sign in to look up a PNR."}
        b = await crud.get_user_booking_by_pnr(db, user, str(args.get("pnr", "")))
        return {
            "pnr": b.pnr,
            "listing": b.listing_title,
            "status": b.status,
            "check_in": str(b.check_in_date),
            "check_out": str(b.check_out_date) if b.check_out_date else None,
            "guests_or_seats": b.guests_or_seats,
            "total": str(b.total_amount),
        }

    reply = await ollama_client.chat(
        model=settings.BOOKING_LLM_MODEL,
        messages=messages,
        tools=BOOKING_TOOLS,
        tool_handlers={
            "search_listings": tool_search_listings,
            "get_my_bookings": tool_get_my_bookings,
            "get_booking_by_pnr": tool_get_booking_by_pnr,
        },
    )

    return {
        "reply": reply,
        "model": settings.BOOKING_LLM_MODEL,
        "sources": [{"title": d.title, "doc_type": d.doc_type} for d in docs],
    }
