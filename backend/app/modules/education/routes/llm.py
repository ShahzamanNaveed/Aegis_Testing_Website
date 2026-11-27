from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import get_optional_user, require_admin
from app.core.database import get_db
from app.core.models import User
from app.modules.education.rag import index_education_docs
from app.modules.education.services.chat import handle_education_chat

router = APIRouter(tags=["education-llm"])


class ChatTurn(BaseModel):
    role: str
    content: str


class EduChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    history: list[ChatTurn] = Field(default_factory=list)
    course_id: int | None = None
    include_notes: bool = False


class ChatSource(BaseModel):
    title: str
    doc_type: str


class EduChatResponse(BaseModel):
    reply: str
    model: str
    sources: list[ChatSource] = []


@router.post("/chat", response_model=EduChatResponse)
async def education_chat(
    payload: EduChatRequest,
    current_user: User | None = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
):
    return await handle_education_chat(
        db=db,
        user=current_user,
        message=payload.message,
        history=[t.model_dump() for t in payload.history],
        course_id=payload.course_id,
        include_notes=payload.include_notes,
    )


@router.post("/rag/index")
async def index_education_rag(
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    count = await index_education_docs(db)
    return {"indexed_count": count}
