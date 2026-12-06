"""DengueShield BD - FastAPI entrypoint.

Run:  uvicorn app.main:app --reload --port 8000
Docs: http://localhost:8000/docs
"""

import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import APIRouter, Depends, FastAPI, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.core import dashboard_router, devices_router, monitoring_router
from app.api.routes.detection import detection_router, uploads_router
from app.api.routes.field import alerts_router, analytics_router, sites_router, water_router
from app.api.routes.insights import assistant_router, reports_router
from app.api.routes.operations import field_ops_router, open_data_router
from app.auth import require_user
from app.config import get_settings
from app.services import persistence, storage
from app.services.store import get_store
from app.utils.helpers import utcnow

settings = get_settings()
log = logging.getLogger("dengueshield")
logging.basicConfig(level=logging.INFO, format="%(levelname)s:     %(name)s - %(message)s")


async def _save_periodically() -> None:
    while True:
        await asyncio.sleep(max(1, settings.save_interval))
        await run_in_threadpool(persistence.save_safely)


@asynccontextmanager
async def lifespan(_: FastAPI):
    saver = None
    if persistence.enabled():
        # If the database cannot be read, stop here: starting with fresh data and then saving it
        # would overwrite what is stored.
        result = await run_in_threadpool(persistence.load_or_seed)
        log.info("Database connected: %s the data store.", "loaded" if result == "loaded" else "seeded")
        saver = asyncio.create_task(_save_periodically())
    else:
        log.warning("DATABASE_URL is not set: data is kept in memory and lost when the backend stops.")
    if storage.enabled():
        try:
            await run_in_threadpool(storage.ensure_bucket)
        except storage.StorageError:
            log.exception("Supabase Storage is not reachable; uploaded images are kept in memory only.")
    if not settings.auth_enabled:
        log.warning("SUPABASE_URL is not set: the API is open to anyone, with no sign-in.")
    yield
    if saver:
        saver.cancel()
        await run_in_threadpool(persistence.save_safely)


app = FastAPI(
    lifespan=lifespan,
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



@app.middleware("http")
async def save_after_changes(request: Request, call_next):
    response = await call_next(request)
    if request.method in ("POST", "PUT", "PATCH", "DELETE") and persistence.enabled() and response.status_code < 400:
        await run_in_threadpool(persistence.save_safely)
    return response


# Every /api route needs a signed-in user when SUPABASE_URL is set, except the public ones (app/auth.py).
api = APIRouter(prefix="/api", dependencies=[Depends(require_user)])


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
            "database": "supabase postgres" if persistence.enabled() else "in-memory demo store",
            "file_storage": "supabase storage" if storage.enabled() else "in memory",
            "auth": "supabase" if settings.auth_enabled else "not enabled",
            "demo_data": settings.demo_data,
        },
    }


@api.post("/demo/reset", tags=["System"], summary="Reset the data store to its starting data (also in the database)")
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
