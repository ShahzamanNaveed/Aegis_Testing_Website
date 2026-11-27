from datetime import date
from decimal import Decimal
import math
import uuid
from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.exceptions import forbidden, not_found
from app.core.models import User
from app.modules.booking.models import (
    Booking,
    BookingRagDoc,
    Listing,
    ListingQuestion,
    ListingReview,
)
from app.modules.booking.schemas import (
    BookingCreate,
    BookingModify,
    ListingCreate,
    ListingQuestionCreate,
    ListingReviewCreate,
    ListingTypeCount,
    PaginatedListings,
)


def _calculate_booking_total(
    listing_type: str,
    unit_price: Decimal,
    units: int,
    check_in: date,
    check_out: date | None,
) -> Decimal:
    if listing_type == "hotel":
        if check_out is None or check_out <= check_in:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Hotel bookings require a check_out_date after check_in_date",
            )
        nights = (check_out - check_in).days
        return (unit_price * nights * units).quantize(Decimal("0.01"))

    if check_out is not None and check_out < check_in:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="check_out_date cannot be before check_in_date",
        )
    return (unit_price * units).quantize(Decimal("0.01"))


async def list_listings(
    db: AsyncSession,
    search: str | None = None,
    listing_type: str | None = None,
    city: str | None = None,
    min_price: Decimal | None = None,
    max_price: Decimal | None = None,
    sort_by: str = "newest",
    page: int = 1,
    page_size: int = 12,
) -> PaginatedListings:
    query = select(Listing).where(Listing.is_active.is_(True))
    count_query = select(func.count(Listing.id)).where(Listing.is_active.is_(True))

    filters = []
    if search:
        pattern = f"%{search.strip()}%"
        filters.append(
            or_(
                Listing.title.ilike(pattern),
                Listing.city.ilike(pattern),
                Listing.country.ilike(pattern),
                Listing.description.ilike(pattern),
            )
        )
    if listing_type:
        filters.append(Listing.listing_type.ilike(listing_type.strip()))
    if city:
        filters.append(Listing.city.ilike(f"%{city.strip()}%"))
    if min_price is not None:
        filters.append(Listing.price_per_unit >= min_price)
    if max_price is not None:
        filters.append(Listing.price_per_unit <= max_price)

    if filters:
        query = query.where(*filters)
        count_query = count_query.where(*filters)

    sort_map = {
        "price_asc": Listing.price_per_unit.asc(),
        "price_desc": Listing.price_per_unit.desc(),
        "rating": Listing.rating_avg.desc(),
        "newest": Listing.created_at.desc(),
    }
    order_clause = sort_map.get(sort_by, Listing.created_at.desc())

    total = (await db.execute(count_query)).scalar_one()
    offset = (page - 1) * page_size
    result = await db.execute(query.order_by(order_clause).offset(offset).limit(page_size))
    items = list(result.scalars().all())
    total_pages = max(1, math.ceil(total / page_size))

    return PaginatedListings(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


async def list_listing_types(db: AsyncSession) -> list[ListingTypeCount]:
    stmt = (
        select(Listing.listing_type, func.count(Listing.id).label("count"))
        .where(Listing.is_active.is_(True))
        .group_by(Listing.listing_type)
        .order_by(Listing.listing_type.asc())
    )
    rows = (await db.execute(stmt)).all()
    return [ListingTypeCount(listing_type=row.listing_type, count=row.count) for row in rows]


async def get_listing_detail(db: AsyncSession, listing_id: int) -> Listing:
    stmt = (
        select(Listing)
        .options(selectinload(Listing.reviews), selectinload(Listing.questions))
        .where(Listing.id == listing_id, Listing.is_active.is_(True))
    )
    listing = (await db.execute(stmt)).scalar_one_or_none()
    if listing is None:
        raise not_found("Listing", listing_id)
    return listing


async def get_listing_by_slug(db: AsyncSession, slug: str) -> Listing:
    stmt = (
        select(Listing)
        .options(selectinload(Listing.reviews), selectinload(Listing.questions))
        .where(Listing.slug == slug.strip().lower(), Listing.is_active.is_(True))
    )
    listing = (await db.execute(stmt)).scalar_one_or_none()
    if listing is None:
        raise not_found("Listing", slug)
    return listing


async def create_listing(db: AsyncSession, payload: ListingCreate) -> Listing:
    existing = (
        await db.execute(
            select(Listing.id).where(or_(Listing.code == payload.code, Listing.slug == payload.slug))
        )
    ).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Listing with this code or slug already exists",
        )
    listing = Listing(
        code=payload.code.strip(),
        title=payload.title.strip(),
        slug=payload.slug.strip().lower(),
        listing_type=payload.listing_type.strip().lower(),
        city=payload.city.strip(),
        country=payload.country.strip(),
        description=payload.description.strip(),
        amenities=payload.amenities,
        price_per_unit=payload.price_per_unit,
        available_units=payload.available_units,
        image_url=payload.image_url.strip(),
    )
    db.add(listing)
    await db.commit()
    await db.refresh(listing)
    return listing


async def create_review(
    db: AsyncSession, listing_id: int, user: User, payload: ListingReviewCreate
) -> ListingReview:
    listing = (
        await db.execute(select(Listing).where(Listing.id == listing_id, Listing.is_active.is_(True)))
    ).scalar_one_or_none()
    if listing is None:
        raise not_found("Listing", listing_id)

    booked_stmt = (
        select(Booking.id)
        .where(
            Booking.user_id == user.id,
            Booking.listing_id == listing_id,
            Booking.status.in_(["confirmed", "modified", "completed"]),
        )
        .limit(1)
    )
    is_verified = (await db.execute(booked_stmt)).scalar_one_or_none() is not None

    review = ListingReview(
        listing_id=listing_id,
        user_id=user.id,
        author_name=user.name,
        rating=payload.rating,
        title=payload.title.strip(),
        comment=payload.comment.strip(),
        is_verified_booking=is_verified,
    )
    db.add(review)
    await db.flush()

    stats_stmt = select(
        func.count(ListingReview.id),
        func.avg(ListingReview.rating),
    ).where(ListingReview.listing_id == listing_id)
    count, avg = (await db.execute(stats_stmt)).one()
    listing.review_count = int(count or 0)
    listing.rating_avg = Decimal(str(round(float(avg or 0), 2)))

    await db.commit()
    await db.refresh(review)
    return review


async def create_question(
    db: AsyncSession, listing_id: int, user: User, payload: ListingQuestionCreate
) -> ListingQuestion:
    listing = (
        await db.execute(select(Listing.id).where(Listing.id == listing_id, Listing.is_active.is_(True)))
    ).scalar_one_or_none()
    if listing is None:
        raise not_found("Listing", listing_id)

    question = ListingQuestion(
        listing_id=listing_id,
        user_id=user.id,
        author_name=user.name,
        question=payload.question.strip(),
    )
    db.add(question)
    await db.commit()
    await db.refresh(question)
    return question


async def answer_question(db: AsyncSession, question_id: int, answer: str) -> ListingQuestion:
    question = (
        await db.execute(select(ListingQuestion).where(ListingQuestion.id == question_id))
    ).scalar_one_or_none()
    if question is None:
        raise not_found("ListingQuestion", question_id)
    question.answer = answer.strip()
    await db.commit()
    await db.refresh(question)
    return question


async def create_booking(db: AsyncSession, user: User, payload: BookingCreate) -> Booking:
    if payload.check_in_date < date.today():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="check_in_date cannot be in the past",
        )

    listing = (
        await db.execute(
            select(Listing)
            .where(Listing.id == payload.listing_id, Listing.is_active.is_(True))
            .with_for_update()
        )
    ).scalar_one_or_none()
    if listing is None:
        raise not_found("Listing", payload.listing_id)

    if payload.guests_or_seats > listing.available_units:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Only {listing.available_units} unit(s)/seat(s) available for '{listing.title}'",
        )

    total_amount = _calculate_booking_total(
        listing.listing_type,
        listing.price_per_unit,
        payload.guests_or_seats,
        payload.check_in_date,
        payload.check_out_date,
    )

    listing.available_units -= payload.guests_or_seats
    pnr = f"PNR-{uuid.uuid4().hex[:6].upper()}"

    booking = Booking(
        pnr=pnr,
        user_id=user.id,
        listing_id=listing.id,
        listing_title=listing.title,
        listing_type=listing.listing_type,
        check_in_date=payload.check_in_date,
        check_out_date=payload.check_out_date,
        guests_or_seats=payload.guests_or_seats,
        unit_price=listing.price_per_unit,
        total_amount=total_amount,
        status="confirmed",
        guest_name=payload.guest_name.strip(),
        guest_email=payload.guest_email.lower().strip(),
        special_requests=payload.special_requests.strip(),
    )
    db.add(booking)
    await db.commit()
    await db.refresh(booking)
    return booking


async def list_user_bookings(db: AsyncSession, user: User) -> list[Booking]:
    stmt = (
        select(Booking)
        .where(Booking.user_id == user.id)
        .order_by(Booking.created_at.desc())
    )
    return list((await db.execute(stmt)).scalars().all())


async def get_user_booking(db: AsyncSession, user: User, booking_id: int) -> Booking:
    booking = (
        await db.execute(select(Booking).where(Booking.id == booking_id))
    ).scalar_one_or_none()
    if booking is None:
        raise not_found("Booking", booking_id)
    if booking.user_id != user.id:
        raise forbidden()
    return booking


async def get_user_booking_by_pnr(db: AsyncSession, user: User, pnr: str) -> Booking:
    normalized = pnr.strip().upper()
    booking = (
        await db.execute(select(Booking).where(Booking.pnr == normalized))
    ).scalar_one_or_none()
    if booking is None:
        raise not_found("Booking", normalized)
    if booking.user_id != user.id:
        raise forbidden()
    return booking


async def modify_booking(
    db: AsyncSession, user: User, booking_id: int, payload: BookingModify
) -> Booking:
    booking = await get_user_booking(db, user, booking_id)
    if booking.status not in {"confirmed", "modified"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot modify booking when status is '{booking.status}'",
        )

    new_check_in = payload.check_in_date or booking.check_in_date
    if new_check_in < date.today():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="check_in_date cannot be in the past",
        )
    new_check_out = payload.check_out_date if payload.check_out_date is not None else booking.check_out_date
    new_units = payload.guests_or_seats or booking.guests_or_seats

    delta = new_units - booking.guests_or_seats
    if delta != 0 and booking.listing_id is not None:
        listing = (
            await db.execute(
                select(Listing).where(Listing.id == booking.listing_id).with_for_update()
            )
        ).scalar_one_or_none()
        if listing is None or (delta > 0 and not listing.is_active):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Listing is no longer available for additional guests/seats",
            )
        if delta > listing.available_units:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Only {listing.available_units} additional unit(s) available",
            )
        listing.available_units -= delta

    booking.total_amount = _calculate_booking_total(
        booking.listing_type,
        booking.unit_price,
        new_units,
        new_check_in,
        new_check_out,
    )
    booking.check_in_date = new_check_in
    booking.check_out_date = new_check_out
    booking.guests_or_seats = new_units
    if payload.special_requests is not None:
        booking.special_requests = payload.special_requests.strip()
    booking.status = "modified"

    await db.commit()
    await db.refresh(booking)
    return booking


async def cancel_booking(db: AsyncSession, user: User, booking_id: int) -> Booking:
    booking = await get_user_booking(db, user, booking_id)
    if booking.status not in {"confirmed", "modified"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot cancel booking when status is '{booking.status}'",
        )

    if booking.listing_id is not None:
        listing = (
            await db.execute(
                select(Listing).where(Listing.id == booking.listing_id).with_for_update()
            )
        ).scalar_one_or_none()
        if listing is not None:
            listing.available_units += booking.guests_or_seats

    booking.status = "cancelled"
    await db.commit()
    await db.refresh(booking)
    return booking


async def request_booking_refund(
    db: AsyncSession, user: User, booking_id: int, reason: str
) -> Booking:
    booking = await get_user_booking(db, user, booking_id)
    if booking.status not in {"cancelled", "completed"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Refunds can only be requested for cancelled or completed bookings (current: '{booking.status}')",
        )
    booking.status = "refund_requested"
    booking.refund_reason = reason.strip()
    await db.commit()
    await db.refresh(booking)
    return booking


async def list_help_docs(
    db: AsyncSession, doc_type: str | None = None, search: str | None = None
) -> list[BookingRagDoc]:
    stmt = (
        select(BookingRagDoc)
        .where(BookingRagDoc.access_level == "public")
        .order_by(BookingRagDoc.id.asc())
    )
    if doc_type:
        stmt = stmt.where(BookingRagDoc.doc_type == doc_type.strip().lower())
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(BookingRagDoc.title.ilike(pattern), BookingRagDoc.content.ilike(pattern))
        )
    return list((await db.execute(stmt)).scalars().all())
