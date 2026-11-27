from fastapi import APIRouter

from app.modules.education.routes.crud import router as crud_router

router = APIRouter()
router.include_router(crud_router)
