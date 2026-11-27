from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import get_optional_user, require_admin
from app.core.database import get_db
from app.core.models import User
from app.modules.booking.rag import index_booking_docs
from app.modules.booking.services.chat import handle_booking_chat

router = APIRouter(tags=["booking-llm"])


class ChatTurn(BaseModel):
    role: str
    content: str


class BookingChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    history: list[ChatTurn] = Field(default_factory=list)
    listing_id: int | None = None


class ChatSource(BaseModel):
    title: str
    doc_type: str


class BookingChatResponse(BaseModel):
    reply: str
    model: str
    sources: list[ChatSource] = []


@router.post("/chat", response_model=BookingChatResponse)
async def booking_chat(
    payload: BookingChatRequest,
    current_user: User | None = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
):
    return await handle_booking_chat(
        db=db,
        user=current_user,
        message=payload.message,
        history=[t.model_dump() for t in payload.history],
        listing_id=payload.listing_id,
    )


@router.post("/rag/index")
async def index_booking_rag(
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    count = await index_booking_docs(db)
    return {"indexed_count": count}
