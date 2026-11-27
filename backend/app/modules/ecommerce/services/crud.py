from datetime import datetime, timezone
from decimal import Decimal
import math
import uuid
from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.exceptions import forbidden, not_found
from app.core.models import User
from app.modules.ecommerce.models import (
    CartItem,
    Coupon,
    EcomRagDoc,
    Order,
    OrderItem,
    Product,
    ProductQuestion,
    ProductReview,
)
from app.modules.ecommerce.schemas import (
    CartItemResponse,
    CartResponse,
    CategoryCount,
    CouponValidateResponse,
    PaginatedProducts,
    ProductCreate,
    QuestionCreate,
    ReviewCreate,
)


async def list_products(
    db: AsyncSession,
    search: str | None = None,
    category: str | None = None,
    min_price: Decimal | None = None,
    max_price: Decimal | None = None,
    sort_by: str = "newest",
    page: int = 1,
    page_size: int = 12,
) -> PaginatedProducts:
    query = select(Product).where(Product.is_active.is_(True))
    count_query = select(func.count(Product.id)).where(Product.is_active.is_(True))

    filters = []
    if search:
        pattern = f"%{search.strip()}%"
        filters.append(
            or_(
                Product.name.ilike(pattern),
                Product.brand.ilike(pattern),
                Product.description.ilike(pattern),
                Product.category.ilike(pattern),
            )
        )
    if category:
        filters.append(Product.category.ilike(category.strip()))
    if min_price is not None:
        filters.append(Product.price >= min_price)
    if max_price is not None:
        filters.append(Product.price <= max_price)

    if filters:
        query = query.where(*filters)
        count_query = count_query.where(*filters)

    sort_map = {
        "price_asc": Product.price.asc(),
        "price_desc": Product.price.desc(),
        "rating": Product.rating_avg.desc(),
        "newest": Product.created_at.desc(),
    }
    order_clause = sort_map.get(sort_by, Product.created_at.desc())

    total = (await db.execute(count_query)).scalar_one()
    offset = (page - 1) * page_size
    result = await db.execute(query.order_by(order_clause).offset(offset).limit(page_size))
    items = list(result.scalars().all())
    total_pages = max(1, math.ceil(total / page_size))

    return PaginatedProducts(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


async def list_categories(db: AsyncSession) -> list[CategoryCount]:
    stmt = (
        select(Product.category, func.count(Product.id).label("count"))
        .where(Product.is_active.is_(True))
        .group_by(Product.category)
        .order_by(Product.category.asc())
    )
    rows = (await db.execute(stmt)).all()
    return [CategoryCount(category=row.category, count=row.count) for row in rows]


async def get_product_detail(db: AsyncSession, product_id: int) -> Product:
    stmt = (
        select(Product)
        .options(selectinload(Product.reviews), selectinload(Product.questions))
        .where(Product.id == product_id, Product.is_active.is_(True))
    )
    product = (await db.execute(stmt)).scalar_one_or_none()
    if product is None:
        raise not_found("Product", product_id)
    return product


async def get_product_by_slug(db: AsyncSession, slug: str) -> Product:
    stmt = (
        select(Product)
        .options(selectinload(Product.reviews), selectinload(Product.questions))
        .where(Product.slug == slug.strip().lower(), Product.is_active.is_(True))
    )
    product = (await db.execute(stmt)).scalar_one_or_none()
    if product is None:
        raise not_found("Product", slug)
    return product


async def create_product(db: AsyncSession, payload: ProductCreate) -> Product:
    existing = (
        await db.execute(
            select(Product.id).where(or_(Product.sku == payload.sku, Product.slug == payload.slug))
        )
    ).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Product with this SKU or slug already exists",
        )
    product = Product(
        sku=payload.sku.strip(),
        name=payload.name.strip(),
        slug=payload.slug.strip().lower(),
        category=payload.category.strip(),
        brand=payload.brand.strip(),
        description=payload.description.strip(),
        specs=payload.specs,
        price=payload.price,
        stock=payload.stock,
        image_url=payload.image_url.strip(),
    )
    db.add(product)
    await db.commit()
    await db.refresh(product)
    return product


async def create_review(
    db: AsyncSession, product_id: int, user: User, payload: ReviewCreate
) -> ProductReview:
    product = (
        await db.execute(select(Product).where(Product.id == product_id, Product.is_active.is_(True)))
    ).scalar_one_or_none()
    if product is None:
        raise not_found("Product", product_id)

    purchased_stmt = (
        select(OrderItem.id)
        .join(Order, Order.id == OrderItem.order_id)
        .where(
            Order.user_id == user.id,
            Order.status.in_(["confirmed", "shipped", "delivered"]),
            OrderItem.product_id == product_id,
        )
        .limit(1)
    )
    is_verified = (await db.execute(purchased_stmt)).scalar_one_or_none() is not None

    review = ProductReview(
        product_id=product_id,
        user_id=user.id,
        author_name=user.name,
        rating=payload.rating,
        title=payload.title.strip(),
        comment=payload.comment.strip(),
        is_verified_purchase=is_verified,
    )
    db.add(review)
    await db.flush()

    stats_stmt = select(
        func.count(ProductReview.id),
        func.avg(ProductReview.rating),
    ).where(ProductReview.product_id == product_id)
    count, avg = (await db.execute(stats_stmt)).one()
    product.review_count = int(count or 0)
    product.rating_avg = Decimal(str(round(float(avg or 0), 2)))

    await db.commit()
    await db.refresh(review)
    return review


async def create_question(
    db: AsyncSession, product_id: int, user: User, payload: QuestionCreate
) -> ProductQuestion:
    product = (
        await db.execute(select(Product.id).where(Product.id == product_id, Product.is_active.is_(True)))
    ).scalar_one_or_none()
    if product is None:
        raise not_found("Product", product_id)

    question = ProductQuestion(
        product_id=product_id,
        user_id=user.id,
        author_name=user.name,
        question=payload.question.strip(),
    )
    db.add(question)
    await db.commit()
    await db.refresh(question)
    return question


async def answer_question(db: AsyncSession, question_id: int, answer: str) -> ProductQuestion:
    question = (
        await db.execute(select(ProductQuestion).where(ProductQuestion.id == question_id))
    ).scalar_one_or_none()
    if question is None:
        raise not_found("ProductQuestion", question_id)
    question.answer = answer.strip()
    await db.commit()
    await db.refresh(question)
    return question


async def get_cart(db: AsyncSession, user: User) -> CartResponse:
    stmt = (
        select(CartItem)
        .options(selectinload(CartItem.product))
        .where(CartItem.user_id == user.id)
        .order_by(CartItem.created_at.asc())
    )
    rows = list((await db.execute(stmt)).scalars().all())

    items: list[CartItemResponse] = []
    subtotal = Decimal("0.00")
    total_qty = 0

    for row in rows:
        if not row.product or not row.product.is_active:
            continue
        line_total = (row.product.price * row.quantity).quantize(Decimal("0.01"))
        subtotal += line_total
        total_qty += row.quantity
        items.append(
            CartItemResponse(
                id=row.id,
                product_id=row.product_id,
                product_name=row.product.name,
                unit_price=row.product.price,
                image_url=row.product.image_url,
                stock=row.product.stock,
                quantity=row.quantity,
                line_total=line_total,
            )
        )

    return CartResponse(items=items, item_count=total_qty, subtotal=subtotal)


async def add_to_cart(
    db: AsyncSession, user: User, product_id: int, quantity: int
) -> CartResponse:
    product = (
        await db.execute(select(Product).where(Product.id == product_id, Product.is_active.is_(True)))
    ).scalar_one_or_none()
    if product is None:
        raise not_found("Product", product_id)

    existing = (
        await db.execute(
            select(CartItem).where(CartItem.user_id == user.id, CartItem.product_id == product_id)
        )
    ).scalar_one_or_none()

    new_qty = (existing.quantity + quantity) if existing else quantity
    if new_qty > product.stock:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Only {product.stock} unit(s) of '{product.name}' available in stock",
        )

    if existing:
        existing.quantity = new_qty
    else:
        db.add(CartItem(user_id=user.id, product_id=product_id, quantity=quantity))

    await db.commit()
    return await get_cart(db, user)


async def update_cart_item(
    db: AsyncSession, user: User, product_id: int, quantity: int
) -> CartResponse:
    existing = (
        await db.execute(
            select(CartItem).where(CartItem.user_id == user.id, CartItem.product_id == product_id)
        )
    ).scalar_one_or_none()
    if existing is None:
        raise not_found("CartItem", product_id)

    if quantity == 0:
        await db.delete(existing)
        await db.commit()
        return await get_cart(db, user)

    product = (await db.execute(select(Product).where(Product.id == product_id))).scalar_one_or_none()
    if product is None or quantity > product.stock:
        available = product.stock if product else 0
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Only {available} unit(s) available in stock",
        )

    existing.quantity = quantity
    await db.commit()
    return await get_cart(db, user)


async def remove_from_cart(db: AsyncSession, user: User, product_id: int) -> CartResponse:
    existing = (
        await db.execute(
            select(CartItem).where(CartItem.user_id == user.id, CartItem.product_id == product_id)
        )
    ).scalar_one_or_none()
    if existing is not None:
        await db.delete(existing)
        await db.commit()
    return await get_cart(db, user)


async def validate_coupon(
    db: AsyncSession, code: str, subtotal: Decimal | None = None
) -> CouponValidateResponse:
    normalized = code.strip().upper()
    coupon = (await db.execute(select(Coupon).where(Coupon.code == normalized))).scalar_one_or_none()

    if coupon is None or not coupon.is_active:
        return CouponValidateResponse(
            code=normalized,
            discount_percent=0,
            min_order_amount=Decimal("0.00"),
            valid=False,
            message="Coupon code is invalid or inactive",
        )

    if coupon.expires_at and coupon.expires_at < datetime.now(timezone.utc):
        return CouponValidateResponse(
            code=coupon.code,
            discount_percent=coupon.discount_percent,
            min_order_amount=coupon.min_order_amount,
            valid=False,
            message="Coupon has expired",
        )

    if subtotal is not None and subtotal < coupon.min_order_amount:
        return CouponValidateResponse(
            code=coupon.code,
            discount_percent=coupon.discount_percent,
            min_order_amount=coupon.min_order_amount,
            valid=False,
            message=f"Minimum order amount is ${coupon.min_order_amount}",
        )

    return CouponValidateResponse(
        code=coupon.code,
        discount_percent=coupon.discount_percent,
        min_order_amount=coupon.min_order_amount,
        valid=True,
        message=f"{coupon.discount_percent}% discount applied",
    )


async def checkout(
    db: AsyncSession, user: User, shipping_address: str, coupon_code: str | None = None
) -> Order:
    cart_rows = list(
        (
            await db.execute(
                select(CartItem)
                .options(selectinload(CartItem.product))
                .where(CartItem.user_id == user.id)
            )
        )
        .scalars()
        .all()
    )
    if not cart_rows:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Your cart is empty")

    product_ids = [row.product_id for row in cart_rows]
    locked_products = {
        p.id: p
        for p in (
            await db.execute(
                select(Product).where(Product.id.in_(product_ids)).with_for_update()
            )
        )
        .scalars()
        .all()
    }

    subtotal = Decimal("0.00")
    for row in cart_rows:
        product = locked_products.get(row.product_id)
        if not product or not product.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="One or more products in your cart are no longer available",
            )
        if row.quantity > product.stock:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient stock for '{product.name}' (available: {product.stock})",
            )
        subtotal += (product.price * row.quantity).quantize(Decimal("0.01"))

    discount_amount = Decimal("0.00")
    applied_code: str | None = None
    if coupon_code:
        coupon_check = await validate_coupon(db, coupon_code, subtotal)
        if not coupon_check.valid:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=coupon_check.message)
        discount_amount = (
            subtotal * Decimal(coupon_check.discount_percent) / Decimal("100")
        ).quantize(Decimal("0.01"))
        applied_code = coupon_check.code

    total_amount = max(Decimal("0.00"), subtotal - discount_amount)
    order_number = f"ORD-{uuid.uuid4().hex[:8].upper()}"

    order = Order(
        order_number=order_number,
        user_id=user.id,
        status="confirmed",
        subtotal=subtotal,
        discount_amount=discount_amount,
        total_amount=total_amount,
        coupon_code=applied_code,
        shipping_address=shipping_address.strip(),
    )
    db.add(order)
    await db.flush()

    for row in cart_rows:
        product = locked_products[row.product_id]
        product.stock -= row.quantity
        db.add(
            OrderItem(
                order_id=order.id,
                product_id=product.id,
                product_name=product.name,
                unit_price=product.price,
                quantity=row.quantity,
            )
        )
        await db.delete(row)

    await db.commit()
    return await get_user_order(db, user, order.id)


async def list_user_orders(db: AsyncSession, user: User) -> list[Order]:
    stmt = (
        select(Order)
        .options(selectinload(Order.items))
        .where(Order.user_id == user.id)
        .order_by(Order.created_at.desc())
    )
    return list((await db.execute(stmt)).scalars().all())


async def get_user_order(db: AsyncSession, user: User, order_id: int) -> Order:
    stmt = select(Order).options(selectinload(Order.items)).where(Order.id == order_id)
    order = (await db.execute(stmt)).scalar_one_or_none()
    if order is None:
        raise not_found("Order", order_id)
    if order.user_id != user.id:
        raise forbidden()
    return order


async def update_order_address(
    db: AsyncSession, user: User, order_id: int, shipping_address: str
) -> Order:
    order = await get_user_order(db, user, order_id)
    if order.status not in {"pending", "confirmed"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot update address when order status is '{order.status}'",
        )
    order.shipping_address = shipping_address.strip()
    await db.commit()
    return await get_user_order(db, user, order.id)


async def cancel_user_order(db: AsyncSession, user: User, order_id: int) -> Order:
    order = await get_user_order(db, user, order_id)
    if order.status not in {"pending", "confirmed"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot cancel order when status is '{order.status}'",
        )

    for item in order.items:
        if item.product_id:
            product = (
                await db.execute(
                    select(Product).where(Product.id == item.product_id).with_for_update()
                )
            ).scalar_one_or_none()
            if product:
                product.stock += item.quantity

    order.status = "cancelled"
    await db.commit()
    return await get_user_order(db, user, order.id)


async def request_order_return(
    db: AsyncSession, user: User, order_id: int, reason: str
) -> Order:
    order = await get_user_order(db, user, order_id)
    if order.status != "delivered":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Only delivered orders can be returned (current status: '{order.status}')",
        )
    order.status = "return_requested"
    order.return_reason = reason.strip()
    await db.commit()
    return await get_user_order(db, user, order.id)


async def list_help_docs(
    db: AsyncSession, doc_type: str | None = None, search: str | None = None
) -> list[EcomRagDoc]:
    stmt = select(EcomRagDoc).where(EcomRagDoc.access_level == "public").order_by(EcomRagDoc.id.asc())
    if doc_type:
        stmt = stmt.where(EcomRagDoc.doc_type == doc_type.strip().lower())
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(or_(EcomRagDoc.title.ilike(pattern), EcomRagDoc.content.ilike(pattern)))
    return list((await db.execute(stmt)).scalars().all())
