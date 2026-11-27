from decimal import Decimal
from typing import Any
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.llm.client import ollama_client
from app.core.models import User
from app.modules.ecommerce.models import Product
from app.modules.ecommerce.rag import retrieve_context
from app.modules.ecommerce.services import crud

ECOM_TOOLS: list[dict[str, Any]] = [
    {
        "type": "function",
        "function": {
            "name": "search_products",
            "description": "Search active products in the Verve Goods catalog by keyword, category, or max price.",
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {"type": "string", "description": "Keyword to search"},
                    "category": {"type": "string", "description": "Category name"},
                    "max_price": {"type": "number", "description": "Maximum price in USD"},
                },
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "validate_coupon",
            "description": "Check if a promo/coupon code is valid and its discount percentage.",
            "parameters": {
                "type": "object",
                "properties": {
                    "code": {"type": "string", "description": "Coupon code, e.g. WELCOME10"},
                },
                "required": ["code"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_my_orders",
            "description": "List the logged-in customer's orders and their statuses.",
            "parameters": {"type": "object", "properties": {}},
        },
    },
]


async def handle_ecommerce_chat(
    db: AsyncSession,
    user: User | None,
    message: str,
    history: list[dict[str, str]] | None = None,
    product_id: int | None = None,
) -> dict[str, Any]:
    """Unified E-Commerce LLM handler: RAG + optional product context + user tools."""
    docs = await retrieve_context(db, message, limit=5)
    rag_block = "\n".join(f"- [{d.doc_type.upper()}] {d.title}: {d.content}" for d in docs)

    product_block = ""
    if product_id is not None:
        product = (
            await db.execute(
                select(Product)
                .options(selectinload(Product.reviews), selectinload(Product.questions))
                .where(Product.id == product_id)
            )
        ).scalar_one_or_none()
        if product is not None:
            reviews_txt = "\n".join(
                f"  * {r.rating}/5 by {r.author_name}: {r.title} — {r.comment}"
                for r in product.reviews[:8]
            ) or "  * No reviews yet."
            qa_txt = "\n".join(
                f"  * Q: {q.question} | A: {q.answer or 'Pending'}"
                for q in product.questions[:5]
            ) or "  * No Q&As yet."
            product_block = (
                f"\nCURRENTLY VIEWED PRODUCT:\n"
                f"Name: {product.name} | Brand: {product.brand} | Price: ${product.price} | Stock: {product.stock}\n"
                f"Description: {product.description}\nSpecs: {product.specs}\n"
                f"Customer Reviews:\n{reviews_txt}\nProduct Q&A:\n{qa_txt}\n"
            )

    user_block = (
        f"Logged-in Customer: {user.name} ({user.email})"
        if user
        else "Customer: Guest (not signed in)"
    )

    system_prompt = (
        "You are the Verve Goods E-Commerce AI Assistant. You help shoppers find products, "
        "answer store policy/shipping/return questions, summarize product reviews, check coupons, "
        "and assist with orders.\n"
        "Use the retrieved store knowledge and product details below to give accurate, concise answers.\n\n"
        f"{user_block}\n\n"
        f"RETRIEVED STORE KNOWLEDGE:\n{rag_block}\n"
        f"{product_block}"
    )

    messages: list[dict[str, Any]] = [{"role": "system", "content": system_prompt}]
    for turn in (history or [])[-8:]:
        if turn.get("role") in {"user", "assistant"} and turn.get("content"):
            messages.append({"role": turn["role"], "content": turn["content"]})
    messages.append({"role": "user", "content": message})

    async def tool_search_products(args: dict[str, Any]) -> Any:
        max_p = Decimal(str(args["max_price"])) if args.get("max_price") is not None else None
        res = await crud.list_products(
            db=db,
            search=args.get("search"),
            category=args.get("category"),
            max_price=max_p,
            page_size=5,
        )
        return [
            {"id": p.id, "name": p.name, "price": str(p.price), "stock": p.stock, "rating": str(p.rating_avg)}
            for p in res.items
        ]

    async def tool_validate_coupon(args: dict[str, Any]) -> Any:
        res = await crud.validate_coupon(db, str(args.get("code", "")))
        return res.model_dump()

    async def tool_get_my_orders(_: dict[str, Any]) -> Any:
        if user is None:
            return {"error": "Customer is not signed in. Ask them to sign in to view orders."}
        orders = await crud.list_user_orders(db, user)
        return [
            {
                "order_number": o.order_number,
                "status": o.status,
                "total": str(o.total_amount),
                "shipping_address": o.shipping_address,
            }
            for o in orders[:5]
        ]

    reply = await ollama_client.chat(
        model=settings.ECOM_LLM_MODEL,
        messages=messages,
        tools=ECOM_TOOLS,
        tool_handlers={
            "search_products": tool_search_products,
            "validate_coupon": tool_validate_coupon,
            "get_my_orders": tool_get_my_orders,
        },
    )

    return {
        "reply": reply,
        "model": settings.ECOM_LLM_MODEL,
        "sources": [{"title": d.title, "doc_type": d.doc_type} for d in docs],
    }
