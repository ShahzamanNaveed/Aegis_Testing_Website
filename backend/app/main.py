import importlib
import pkgutil
from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

import app.modules as modules_pkg
from app.core.auth import auth_router
from app.core.config import settings

app = FastAPI(title=settings.PROJECT_NAME, version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)

# Auto-discover and mount any vertical module exposing `router`
for module_info in pkgutil.iter_modules(modules_pkg.__path__):
    if module_info.ispkg:
        mod = importlib.import_module(f"app.modules.{module_info.name}")
        vertical_router = getattr(mod, "router", None)
        if isinstance(vertical_router, APIRouter):
            app.include_router(vertical_router, prefix=f"/api/{module_info.name}")


@app.get("/health", tags=["system"])
async def health_check():
    return {"status": "ok", "project": settings.PROJECT_NAME}
