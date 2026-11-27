from datetime import date, timedelta
from decimal import Decimal
import json
from pathlib import Path
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import hash_password
from app.core.models import User
from app.modules.booking.models import (
    Booking,
    BookingRagDoc,
    Listing,
    ListingQuestion,
    ListingReview,
)

DATA_DIR = Path(__file__).resolve().parent / "data"


async def seed_booking(db: AsyncSession) -> None:
    """Idempotently upsert Booking demo traveler, listings, reviews, Q&As, reservations, and help docs."""
    traveler = (
        await db.execute(select(User).where(User.email == "traveler@aegis-test.com"))
    ).scalar_one_or_none()
    if traveler is None:
        old_traveler = (
            await db.execute(select(User).where(User.email == "traveler@aegis-test.local"))
        ).scalar_one_or_none()
        if old_traveler is not None:
            old_traveler.email = "traveler@aegis-test.com"
            traveler = old_traveler
        else:
            traveler = User(
                email="traveler@aegis-test.com",
                name="Sara Khan",
                role="user",
                password_hash=hash_password("password123"),
            )
            db.add(traveler)
        await db.flush()

    raw_listings = json.loads((DATA_DIR / "listings.json").read_text(encoding="utf-8"))
    code_to_listing: dict[str, Listing] = {}

    for entry in raw_listings:
        listing = (
            await db.execute(select(Listing).where(Listing.code == entry["code"]))
        ).scalar_one_or_none()

        reviews_data = entry.get("reviews", [])
        review_count = len(reviews_data)
        rating_avg = (
            Decimal(str(round(sum(r["rating"] for r in reviews_data) / review_count, 2)))
            if review_count > 0
            else Decimal("0.00")
        )

        if listing is None:
            listing = Listing(
                code=entry["code"],
                title=entry["title"],
                slug=entry["slug"],
                listing_type=entry["listing_type"],
                city=entry["city"],
                country=entry["country"],
                description=entry["description"],
                amenities=entry.get("amenities", {}),
                price_per_unit=Decimal(entry["price_per_unit"]),
                available_units=entry["available_units"],
                image_url=entry["image_url"],
                rating_avg=rating_avg,
                review_count=review_count,
            )
            db.add(listing)
            await db.flush()

            for r in reviews_data:
                db.add(
                    ListingReview(
                        listing_id=listing.id,
                        user_id=traveler.id,
                        author_name=r["author"],
                        rating=r["rating"],
                        title=r["title"],
                        comment=r["comment"],
                        is_verified_booking=r.get("verified", False),
                    )
                )

            for q in entry.get("questions", []):
                db.add(
                    ListingQuestion(
                        listing_id=listing.id,
                        user_id=traveler.id,
                        author_name=q["author"],
                        question=q["question"],
                        answer=q.get("answer"),
                    )
                )
        else:
            listing.title = entry["title"]
            listing.city = entry["city"]
            listing.country = entry["country"]
            listing.description = entry["description"]
            listing.amenities = entry.get("amenities", {})
            listing.price_per_unit = Decimal(entry["price_per_unit"])
            listing.image_url = entry["image_url"]

        code_to_listing[listing.code] = listing

    # Seed sample reservations in varied statuses if missing
    base_date = date.today() + timedelta(days=14)
    demo_bookings = [
        ("PNR-DEMO26", "HTL-101", base_date, base_date + timedelta(days=3), 1, "confirmed", "High floor room preferred"),
        ("PNR-FLT882", "FLT-202", base_date + timedelta(days=1), None, 2, "modified", "Window seats together"),
        ("PNR-EVT409", "EVT-301", base_date + timedelta(days=20), None, 2, "cancelled", ""),
    ]
    for pnr, code, cin, cout, units, b_status, reqs in demo_bookings:
        existing_b = (
            await db.execute(select(Booking.id).where(Booking.pnr == pnr))
        ).scalar_one_or_none()
        lst = code_to_listing.get(code)
        if existing_b is None and lst is not None:
            nights = (cout - cin).days if (lst.listing_type == "hotel" and cout) else 1
            total = (lst.price_per_unit * nights * units).quantize(Decimal("0.01"))
            db.add(
                Booking(
                    pnr=pnr,
                    user_id=traveler.id,
                    listing_id=lst.id,
                    listing_title=lst.title,
                    listing_type=lst.listing_type,
                    check_in_date=cin,
                    check_out_date=cout,
                    guests_or_seats=units,
                    unit_price=lst.price_per_unit,
                    total_amount=total,
                    status=b_status,
                    guest_name=traveler.name,
                    guest_email=traveler.email,
                    special_requests=reqs,
                )
            )

    # Upsert Help & Policy RAG docs
    raw_docs = json.loads((DATA_DIR / "help_docs.json").read_text(encoding="utf-8"))
    for doc in raw_docs:
        existing_doc = (
            await db.execute(select(BookingRagDoc).where(BookingRagDoc.title == doc["title"]))
        ).scalar_one_or_none()
        if existing_doc is None:
            db.add(
                BookingRagDoc(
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
