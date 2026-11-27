from decimal import Decimal
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import get_current_user, require_admin
from app.core.database import get_db
from app.core.models import User
from app.modules.booking.schemas import (
    BookingCreate,
    BookingHelpDocResponse,
    BookingModify,
    BookingRefundRequest,
    BookingResponse,
    ListingCreate,
    ListingDetailResponse,
    ListingQuestionAnswerUpdate,
    ListingQuestionCreate,
    ListingQuestionResponse,
    ListingResponse,
    ListingReviewCreate,
    ListingReviewResponse,
    ListingTypeCount,
    PaginatedListings,
)
from app.modules.booking.services import crud

router = APIRouter(tags=["booking"])


@router.get("/listings", response_model=PaginatedListings)
async def list_listings(
    search: str | None = Query(default=None),
    listing_type: str | None = Query(default=None, pattern="^(hotel|flight|event|tour)$"),
    city: str | None = Query(default=None),
    min_price: Decimal | None = Query(default=None, ge=0),
    max_price: Decimal | None = Query(default=None, ge=0),
    sort_by: str = Query(default="newest", pattern="^(newest|price_asc|price_desc|rating)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    return await crud.list_listings(
        db=db,
        search=search,
        listing_type=listing_type,
        city=city,
        min_price=min_price,
        max_price=max_price,
        sort_by=sort_by,
        page=page,
        page_size=page_size,
    )


@router.get("/listing-types", response_model=list[ListingTypeCount])
async def list_listing_types(db: AsyncSession = Depends(get_db)):
    return await crud.list_listing_types(db)


@router.get("/listings/slug/{slug}", response_model=ListingDetailResponse)
async def get_listing_by_slug(slug: str, db: AsyncSession = Depends(get_db)):
    return await crud.get_listing_by_slug(db, slug)


@router.get("/listings/{listing_id}", response_model=ListingDetailResponse)
async def get_listing_detail(listing_id: int, db: AsyncSession = Depends(get_db)):
    return await crud.get_listing_detail(db, listing_id)


@router.post("/listings", response_model=ListingResponse, status_code=status.HTTP_201_CREATED)
async def create_listing(
    payload: ListingCreate,
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    return await crud.create_listing(db, payload)


@router.post(
    "/listings/{listing_id}/reviews",
    response_model=ListingReviewResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_review(
    listing_id: int,
    payload: ListingReviewCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.create_review(db, listing_id, current_user, payload)


@router.post(
    "/listings/{listing_id}/questions",
    response_model=ListingQuestionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_question(
    listing_id: int,
    payload: ListingQuestionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.create_question(db, listing_id, current_user, payload)


@router.patch("/questions/{question_id}/answer", response_model=ListingQuestionResponse)
async def answer_question(
    question_id: int,
    payload: ListingQuestionAnswerUpdate,
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    return await crud.answer_question(db, question_id, payload.answer)


@router.post("/reservations", response_model=BookingResponse, status_code=status.HTTP_201_CREATED)
async def create_booking(
    payload: BookingCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.create_booking(db, current_user, payload)


@router.get("/reservations", response_model=list[BookingResponse])
async def list_bookings(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.list_user_bookings(db, current_user)


@router.get("/reservations/pnr/{pnr}", response_model=BookingResponse)
async def get_booking_by_pnr(
    pnr: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.get_user_booking_by_pnr(db, current_user, pnr)


@router.get("/reservations/{booking_id}", response_model=BookingResponse)
async def get_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.get_user_booking(db, current_user, booking_id)


@router.patch("/reservations/{booking_id}", response_model=BookingResponse)
async def modify_booking(
    booking_id: int,
    payload: BookingModify,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.modify_booking(db, current_user, booking_id, payload)


@router.post("/reservations/{booking_id}/cancel", response_model=BookingResponse)
async def cancel_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.cancel_booking(db, current_user, booking_id)


@router.post("/reservations/{booking_id}/refund", response_model=BookingResponse)
async def request_refund(
    booking_id: int,
    payload: BookingRefundRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.request_booking_refund(db, current_user, booking_id, payload.reason)


@router.get("/help-docs", response_model=list[BookingHelpDocResponse])
async def list_help_docs(
    doc_type: str | None = Query(default=None),
    search: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
):
    return await crud.list_help_docs(db, doc_type, search)
