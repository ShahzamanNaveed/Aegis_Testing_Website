from decimal import Decimal
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import get_current_user, require_admin
from app.core.database import get_db
from app.core.models import User
from app.modules.ecommerce.schemas import (
    CartItemAdd,
    CartItemUpdate,
    CartResponse,
    CategoryCount,
    CheckoutRequest,
    CouponValidateResponse,
    HelpDocResponse,
    OrderAddressUpdate,
    OrderResponse,
    OrderReturnRequest,
    PaginatedProducts,
    ProductCreate,
    ProductDetailResponse,
    ProductResponse,
    QuestionAnswerUpdate,
    QuestionCreate,
    QuestionResponse,
    ReviewCreate,
    ReviewResponse,
)
from app.modules.ecommerce.services import crud

router = APIRouter(tags=["ecommerce"])


@router.get("/products", response_model=PaginatedProducts)
async def list_products(
    search: str | None = Query(default=None),
    category: str | None = Query(default=None),
    min_price: Decimal | None = Query(default=None, ge=0),
    max_price: Decimal | None = Query(default=None, ge=0),
    sort_by: str = Query(default="newest", pattern="^(newest|price_asc|price_desc|rating)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    return await crud.list_products(
        db=db,
        search=search,
        category=category,
        min_price=min_price,
        max_price=max_price,
        sort_by=sort_by,
        page=page,
        page_size=page_size,
    )


@router.get("/categories", response_model=list[CategoryCount])
async def list_categories(db: AsyncSession = Depends(get_db)):
    return await crud.list_categories(db)


@router.get("/products/slug/{slug}", response_model=ProductDetailResponse)
async def get_product_by_slug(slug: str, db: AsyncSession = Depends(get_db)):
    return await crud.get_product_by_slug(db, slug)


@router.get("/products/{product_id}", response_model=ProductDetailResponse)
async def get_product_detail(product_id: int, db: AsyncSession = Depends(get_db)):
    return await crud.get_product_detail(db, product_id)


@router.post("/products", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
async def create_product(
    payload: ProductCreate,
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    return await crud.create_product(db, payload)


@router.post(
    "/products/{product_id}/reviews",
    response_model=ReviewResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_review(
    product_id: int,
    payload: ReviewCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.create_review(db, product_id, current_user, payload)


@router.post(
    "/products/{product_id}/questions",
    response_model=QuestionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_question(
    product_id: int,
    payload: QuestionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.create_question(db, product_id, current_user, payload)


@router.patch("/questions/{question_id}/answer", response_model=QuestionResponse)
async def answer_question(
    question_id: int,
    payload: QuestionAnswerUpdate,
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    return await crud.answer_question(db, question_id, payload.answer)


@router.get("/cart", response_model=CartResponse)
async def get_cart(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.get_cart(db, current_user)


@router.post("/cart/items", response_model=CartResponse)
async def add_to_cart(
    payload: CartItemAdd,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.add_to_cart(db, current_user, payload.product_id, payload.quantity)


@router.patch("/cart/items/{product_id}", response_model=CartResponse)
async def update_cart_item(
    product_id: int,
    payload: CartItemUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.update_cart_item(db, current_user, product_id, payload.quantity)


@router.delete("/cart/items/{product_id}", response_model=CartResponse)
async def remove_from_cart(
    product_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.remove_from_cart(db, current_user, product_id)


@router.get("/coupons/{code}", response_model=CouponValidateResponse)
async def validate_coupon(
    code: str,
    subtotal: Decimal | None = Query(default=None, ge=0),
    db: AsyncSession = Depends(get_db),
):
    return await crud.validate_coupon(db, code, subtotal)


@router.post("/orders/checkout", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
async def checkout(
    payload: CheckoutRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.checkout(db, current_user, payload.shipping_address, payload.coupon_code)


@router.get("/orders", response_model=list[OrderResponse])
async def list_orders(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.list_user_orders(db, current_user)


@router.get("/orders/{order_id}", response_model=OrderResponse)
async def get_order(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.get_user_order(db, current_user, order_id)


@router.patch("/orders/{order_id}/address", response_model=OrderResponse)
async def update_order_address(
    order_id: int,
    payload: OrderAddressUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.update_order_address(db, current_user, order_id, payload.shipping_address)


@router.post("/orders/{order_id}/cancel", response_model=OrderResponse)
async def cancel_order(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.cancel_user_order(db, current_user, order_id)


@router.post("/orders/{order_id}/return", response_model=OrderResponse)
async def request_return(
    order_id: int,
    payload: OrderReturnRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await crud.request_order_return(db, current_user, order_id, payload.reason)


@router.get("/help-docs", response_model=list[HelpDocResponse])
async def list_help_docs(
    doc_type: str | None = Query(default=None),
    search: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
):
    return await crud.list_help_docs(db, doc_type, search)
