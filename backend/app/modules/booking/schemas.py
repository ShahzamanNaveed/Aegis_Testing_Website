from datetime import date, datetime
from decimal import Decimal
from pydantic import BaseModel, EmailStr, Field


class ListingReviewCreate(BaseModel):
    rating: int = Field(ge=1, le=5)
    title: str = Field(min_length=2, max_length=200)
    comment: str = Field(min_length=3, max_length=2000)


class ListingReviewResponse(BaseModel):
    id: int
    listing_id: int
    user_id: int
    author_name: str
    rating: int
    title: str
    comment: str
    is_verified_booking: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class ListingQuestionCreate(BaseModel):
    question: str = Field(min_length=3, max_length=1000)


class ListingQuestionAnswerUpdate(BaseModel):
    answer: str = Field(min_length=2, max_length=2000)


class ListingQuestionResponse(BaseModel):
    id: int
    listing_id: int
    user_id: int
    author_name: str
    question: str
    answer: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class ListingCreate(BaseModel):
    code: str = Field(min_length=2, max_length=64)
    title: str = Field(min_length=2, max_length=220)
    slug: str = Field(min_length=2, max_length=240)
    listing_type: str = Field(pattern="^(hotel|flight|event|tour)$")
    city: str = Field(min_length=2, max_length=100)
    country: str = Field(min_length=2, max_length=100)
    description: str = Field(min_length=5, max_length=4000)
    amenities: dict = Field(default_factory=dict)
    price_per_unit: Decimal = Field(gt=0)
    available_units: int = Field(ge=0)
    image_url: str = Field(default="", max_length=500)


class ListingResponse(BaseModel):
    id: int
    code: str
    title: str
    slug: str
    listing_type: str
    city: str
    country: str
    description: str
    amenities: dict
    price_per_unit: Decimal
    available_units: int
    image_url: str
    rating_avg: Decimal
    review_count: int

    model_config = {"from_attributes": True}


class ListingDetailResponse(ListingResponse):
    reviews: list[ListingReviewResponse] = []
    questions: list[ListingQuestionResponse] = []


class PaginatedListings(BaseModel):
    items: list[ListingResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ListingTypeCount(BaseModel):
    listing_type: str
    count: int


class BookingCreate(BaseModel):
    listing_id: int
    check_in_date: date
    check_out_date: date | None = None
    guests_or_seats: int = Field(default=1, ge=1, le=20)
    guest_name: str = Field(min_length=2, max_length=120)
    guest_email: EmailStr
    special_requests: str = Field(default="", max_length=500)


class BookingModify(BaseModel):
    check_in_date: date | None = None
    check_out_date: date | None = None
    guests_or_seats: int | None = Field(default=None, ge=1, le=20)
    special_requests: str | None = Field(default=None, max_length=500)


class BookingRefundRequest(BaseModel):
    reason: str = Field(min_length=3, max_length=500)


class BookingResponse(BaseModel):
    id: int
    pnr: str
    user_id: int
    listing_id: int | None
    listing_title: str
    listing_type: str
    check_in_date: date
    check_out_date: date | None
    guests_or_seats: int
    unit_price: Decimal
    total_amount: Decimal
    status: str
    guest_name: str
    guest_email: str
    special_requests: str
    refund_reason: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class BookingHelpDocResponse(BaseModel):
    id: int
    doc_type: str
    title: str
    content: str

    model_config = {"from_attributes": True}
