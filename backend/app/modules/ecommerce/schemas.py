from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, Field


class ReviewCreate(BaseModel):
    rating: int = Field(ge=1, le=5)
    title: str = Field(min_length=2, max_length=200)
    comment: str = Field(min_length=3, max_length=2000)


class ReviewResponse(BaseModel):
    id: int
    product_id: int
    user_id: int
    author_name: str
    rating: int
    title: str
    comment: str
    is_verified_purchase: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class QuestionCreate(BaseModel):
    question: str = Field(min_length=3, max_length=1000)


class QuestionResponse(BaseModel):
    id: int
    product_id: int
    user_id: int
    author_name: str
    question: str
    answer: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class ProductCreate(BaseModel):
    sku: str = Field(min_length=2, max_length=64)
    name: str = Field(min_length=2, max_length=200)
    slug: str = Field(min_length=2, max_length=220)
    category: str = Field(min_length=2, max_length=80)
    brand: str = Field(min_length=2, max_length=80)
    description: str = Field(min_length=5, max_length=4000)
    specs: dict = Field(default_factory=dict)
    price: Decimal = Field(gt=0)
    stock: int = Field(ge=0)
    image_url: str = Field(default="", max_length=500)


class QuestionAnswerUpdate(BaseModel):
    answer: str = Field(min_length=2, max_length=2000)


class ProductResponse(BaseModel):
    id: int
    sku: str
    name: str
    slug: str
    category: str
    brand: str
    description: str
    specs: dict
    price: Decimal
    stock: int
    image_url: str
    rating_avg: Decimal
    review_count: int

    model_config = {"from_attributes": True}


class ProductDetailResponse(ProductResponse):
    reviews: list[ReviewResponse] = []
    questions: list[QuestionResponse] = []


class PaginatedProducts(BaseModel):
    items: list[ProductResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class CategoryCount(BaseModel):
    category: str
    count: int


class CartItemAdd(BaseModel):
    product_id: int
    quantity: int = Field(default=1, ge=1, le=99)


class CartItemUpdate(BaseModel):
    quantity: int = Field(ge=0, le=99)


class CartItemResponse(BaseModel):
    id: int
    product_id: int
    product_name: str
    unit_price: Decimal
    image_url: str
    stock: int
    quantity: int
    line_total: Decimal


class CartResponse(BaseModel):
    items: list[CartItemResponse]
    item_count: int
    subtotal: Decimal


class CouponValidateResponse(BaseModel):
    code: str
    discount_percent: int
    min_order_amount: Decimal
    valid: bool
    message: str


class CheckoutRequest(BaseModel):
    shipping_address: str = Field(min_length=5, max_length=500)
    coupon_code: str | None = Field(default=None, max_length=40)


class OrderAddressUpdate(BaseModel):
    shipping_address: str = Field(min_length=5, max_length=500)


class OrderReturnRequest(BaseModel):
    reason: str = Field(min_length=3, max_length=500)


class OrderItemResponse(BaseModel):
    id: int
    product_id: int | None
    product_name: str
    unit_price: Decimal
    quantity: int

    model_config = {"from_attributes": True}


class OrderResponse(BaseModel):
    id: int
    order_number: str
    user_id: int
    status: str
    subtotal: Decimal
    discount_amount: Decimal
    total_amount: Decimal
    coupon_code: str | None
    shipping_address: str
    return_reason: str | None = None
    created_at: datetime
    items: list[OrderItemResponse] = []

    model_config = {"from_attributes": True}


class HelpDocResponse(BaseModel):
    id: int
    doc_type: str
    title: str
    content: str

    model_config = {"from_attributes": True}
