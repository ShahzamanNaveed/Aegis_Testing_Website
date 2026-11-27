from fastapi import APIRouter

from app.modules.booking.routes.crud import router as crud_router
from app.modules.booking.routes.llm import router as llm_router

router = APIRouter()
router.include_router(crud_router)
router.include_router(llm_router)
