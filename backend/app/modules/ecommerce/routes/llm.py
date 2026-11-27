from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import get_optional_user, require_admin
from app.core.database import get_db
from app.core.models import User
from app.modules.ecommerce.rag import index_ecommerce_docs
from app.modules.ecommerce.services.chat import handle_ecommerce_chat

router = APIRouter(tags=["ecommerce-llm"])


class ChatTurn(BaseModel):
    role: str
    content: str


class EcomChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    history: list[ChatTurn] = Field(default_factory=list)
    product_id: int | None = None


class ChatSource(BaseModel):
    title: str
    doc_type: str


class EcomChatResponse(BaseModel):
    reply: str
    model: str
    sources: list[ChatSource] = []


@router.post("/chat", response_model=EcomChatResponse)
async def ecommerce_chat(
    payload: EcomChatRequest,
    current_user: User | None = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
):
    return await handle_ecommerce_chat(
        db=db,
        user=current_user,
        message=payload.message,
        history=[t.model_dump() for t in payload.history],
        product_id=payload.product_id,
    )


@router.post("/rag/index")
async def index_ecommerce_rag(
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    count = await index_ecommerce_docs(db)
    return {"indexed_count": count}
