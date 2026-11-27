from decimal import Decimal
import json
from pathlib import Path
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import hash_password
from app.core.models import User
from app.modules.ecommerce.models import (
    Coupon,
    EcomRagDoc,
    Order,
    OrderItem,
    Product,
    ProductQuestion,
    ProductReview,
)

DATA_DIR = Path(__file__).resolve().parent / "data"


async def seed_ecommerce(db: AsyncSession) -> None:
    """Idempotently upsert E-Commerce demo user, products, reviews, Q&As, coupons, orders, and help docs."""
    buyer = (
        await db.execute(select(User).where(User.email == "buyer@aegis-test.com"))
    ).scalar_one_or_none()
    if buyer is None:
        old_buyer = (
            await db.execute(select(User).where(User.email == "buyer@aegis-test.local"))
        ).scalar_one_or_none()
        if old_buyer is not None:
            old_buyer.email = "buyer@aegis-test.com"
            buyer = old_buyer
        else:
            buyer = User(
                email="buyer@aegis-test.com",
                name="Alex Mercer",
                role="user",
                password_hash=hash_password("password123"),
            )
            db.add(buyer)
        await db.flush()

    raw_products = json.loads((DATA_DIR / "products.json").read_text(encoding="utf-8"))
    sku_to_product: dict[str, Product] = {}

    for entry in raw_products:
        product = (
            await db.execute(select(Product).where(Product.sku == entry["sku"]))
        ).scalar_one_or_none()

        reviews_data = entry.get("reviews", [])
        review_count = len(reviews_data)
        rating_avg = (
            Decimal(str(round(sum(r["rating"] for r in reviews_data) / review_count, 2)))
            if review_count > 0
            else Decimal("0.00")
        )

        if product is None:
            product = Product(
                sku=entry["sku"],
                name=entry["name"],
                slug=entry["slug"],
                category=entry["category"],
                brand=entry["brand"],
                description=entry["description"],
                specs=entry.get("specs", {}),
                price=Decimal(entry["price"]),
                stock=entry["stock"],
                image_url=entry["image_url"],
                rating_avg=rating_avg,
                review_count=review_count,
            )
            db.add(product)
            await db.flush()

            for r in reviews_data:
                db.add(
                    ProductReview(
                        product_id=product.id,
                        user_id=buyer.id,
                        author_name=r["author"],
                        rating=r["rating"],
                        title=r["title"],
                        comment=r["comment"],
                        is_verified_purchase=r.get("verified", False),
                    )
                )

            for q in entry.get("questions", []):
                db.add(
                    ProductQuestion(
                        product_id=product.id,
                        user_id=buyer.id,
                        author_name=q["author"],
                        question=q["question"],
                        answer=q.get("answer"),
                    )
                )
        else:
            product.name = entry["name"]
            product.category = entry["category"]
            product.brand = entry["brand"]
            product.description = entry["description"]
            product.specs = entry.get("specs", {})
            product.price = Decimal(entry["price"])
            product.image_url = entry["image_url"]

        sku_to_product[product.sku] = product

    # Upsert Coupons
    for code, pct, min_amt in [
        ("WELCOME10", 10, Decimal("50.00")),
        ("SAVE20", 20, Decimal("150.00")),
        ("VIP15", 15, Decimal("100.00")),
    ]:
        existing_coupon = (
            await db.execute(select(Coupon).where(Coupon.code == code))
        ).scalar_one_or_none()
        if existing_coupon is None:
            db.add(Coupon(code=code, discount_percent=pct, min_order_amount=min_amt, is_active=True))

    # Seed sample orders in varied statuses if missing
    demo_orders = [
        ("ORD-DEMO1001", "delivered", "ELEC-101", 1, "221B Baker Street, Apt 4, Seattle, WA 98101"),
        ("ORD-DEMO1002", "shipped", "APPR-201", 1, "221B Baker Street, Apt 4, Seattle, WA 98101"),
        ("ORD-DEMO1003", "confirmed", "DESK-603", 2, "742 Evergreen Terrace, Portland, OR 97201"),
    ]
    for ord_num, ord_status, sku, qty, addr in demo_orders:
        existing_ord = (
            await db.execute(select(Order.id).where(Order.order_number == ord_num))
        ).scalar_one_or_none()
        prod = sku_to_product.get(sku)
        if existing_ord is None and prod is not None:
            subtotal = (prod.price * qty).quantize(Decimal("0.01"))
            order = Order(
                order_number=ord_num,
                user_id=buyer.id,
                status=ord_status,
                subtotal=subtotal,
                discount_amount=Decimal("0.00"),
                total_amount=subtotal,
                shipping_address=addr,
            )
            db.add(order)
            await db.flush()
            db.add(
                OrderItem(
                    order_id=order.id,
                    product_id=prod.id,
                    product_name=prod.name,
                    unit_price=prod.price,
                    quantity=qty,
                )
            )

    # Upsert Help & Policy RAG docs
    raw_docs = json.loads((DATA_DIR / "help_docs.json").read_text(encoding="utf-8"))
    for doc in raw_docs:
        existing_doc = (
            await db.execute(select(EcomRagDoc).where(EcomRagDoc.title == doc["title"]))
        ).scalar_one_or_none()
        if existing_doc is None:
            db.add(
                EcomRagDoc(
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
