"""DengueShield BD - FastAPI entrypoint.

Run:  uvicorn app.main:app --reload --port 8000
Docs: http://localhost:8000/docs
"""

from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.core import dashboard_router, devices_router, monitoring_router
from app.api.routes.detection import detection_router, uploads_router
from app.api.routes.field import alerts_router, analytics_router, sites_router, water_router
from app.api.routes.insights import assistant_router, reports_router
from app.api.routes.operations import field_ops_router, open_data_router
from app.config import get_settings
from app.services.store import get_store
from app.utils.helpers import utcnow

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "Mock REST API for the DengueShield BD demonstration platform. **All data is simulated.** "
        "No real IoT devices, machine-learning models or health surveillance data are involved."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)

api = APIRouter(prefix="/api")


@api.get("/health", tags=["System"], summary="Health check and integration status")
def health():
    store = get_store()
    return {
        "status": "ok",
        "app": settings.app_name,
        "version": settings.app_version,
        "environment": settings.app_env,
        "time": utcnow(),
        "started_at": store.started_at,
        "simulated": True,
        "providers": {
            "sensors": settings.sensor_source,
            "vision": settings.vision_provider,
            "assistant": settings.assistant_provider,
            "open_data": "simulated until a CSV is imported",
            "database": "in-memory demo store",
            "auth": "not implemented",
        },
    }


@api.post("/demo/reset", tags=["System"], summary="Reset the in-memory demo data")
def reset_demo():
    store = get_store()
    store.reset()
    store.alerts_seeded = False
    return {"message": "Demo data reset."}


for r in (dashboard_router, devices_router, monitoring_router, detection_router, uploads_router,
          sites_router, water_router, analytics_router, alerts_router, assistant_router, reports_router,
          field_ops_router, open_data_router):
    api.include_router(r)

app.include_router(api)


@app.get("/", include_in_schema=False)
def root():
    return {"name": settings.app_name, "docs": "/docs", "health": "/api/health"}
