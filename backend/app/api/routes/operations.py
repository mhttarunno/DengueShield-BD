"""Field operations (assignment, inspections, response performance) and open-data routes."""

from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import Response

from app.schemas.breeding_site import BreedingSiteDetail
from app.schemas.field_ops import (
    AssignedSite, AssignRequest, InspectionOutcome, OpenDataSeries, OpenDataSource, PerformanceResponse, QueueResponse, Team,
)
from app.services import field_ops, open_data, uploads
from app.services.devices import NotFoundError

field_ops_router = APIRouter(prefix="/field-ops", tags=["Field Operations"])
open_data_router = APIRouter(prefix="/open-data", tags=["Open Data"])


@field_ops_router.get("/teams", response_model=list[Team], summary="Field teams and the locations they cover")
def list_teams():
    return field_ops.teams()


@field_ops_router.get("/queue", response_model=QueueResponse, summary="Open sites with team, officer and deadline")
def get_queue(team_id: str | None = None, area: str | None = None,
              due: str | None = Query(None, pattern="^(overdue|due_24h|all)$")):
    return field_ops.queue(team_id, area, due)


@field_ops_router.post("/sites/{site_id}/assign", response_model=AssignedSite, summary="Assign or reassign a site to a team")
def assign_site(site_id: str, payload: AssignRequest):
    try:
        return field_ops.assign(site_id, payload.team_id, payload.assignee)
    except NotFoundError as e:
        raise HTTPException(404, str(e))
    except field_ops.FieldOpsError as e:
        raise HTTPException(422, str(e))


@field_ops_router.post("/sites/{site_id}/inspections", response_model=BreedingSiteDetail, status_code=201,
                       summary="Record a field inspection with proof of clearance (multipart form)")
async def record_inspection(
    site_id: str,
    outcome: InspectionOutcome = Form(...),
    containers_checked: int = Form(..., ge=0, le=500),
    containers_positive: int = Form(..., ge=0, le=500),
    premises_checked: int | None = Form(None, ge=0, le=200),
    premises_positive: int | None = Form(None, ge=0, le=200),
    note: str | None = Form(None, max_length=500),
    officer: str | None = Form(None, max_length=80),
    photo: UploadFile | None = File(None, description="Proof photo (JPG, PNG or WEBP)"),
):
    payload = None
    if photo is not None and photo.filename:
        payload = (photo.filename, photo.content_type, await photo.read())
    try:
        return field_ops.record_inspection(
            site_id, outcome=outcome, containers_checked=containers_checked, containers_positive=containers_positive,
            premises_checked=premises_checked, premises_positive=premises_positive, note=note, officer=officer, photo=payload,
        )
    except NotFoundError as e:
        raise HTTPException(404, str(e))
    except uploads.UploadValidationError as e:
        raise HTTPException(400, str(e))
    except field_ops.FieldOpsError as e:
        raise HTTPException(422, str(e))


@field_ops_router.get("/performance", response_model=PerformanceResponse, summary="Response-time performance by location")
def get_performance(days: int = Query(90, ge=7, le=180), pilot: str | None = None, area: str | None = None):
    return field_ops.performance(days, pilot, area)


@field_ops_router.get("/performance/export", summary="Export response performance as CSV", response_class=Response)
def export_performance(days: int = Query(90, ge=7, le=180), pilot: str | None = None, area: str | None = None):
    return Response(content=field_ops.performance_csv(days, pilot, area), media_type="text/csv",
                    headers={"Content-Disposition": f'attachment; filename="dengueshield_response_performance_{days}d.csv"'})


@open_data_router.get("/sources", response_model=list[OpenDataSource], summary="Rainfall and dengue-case data sources")
def get_sources():
    return open_data.sources()


@open_data_router.get("/series", response_model=OpenDataSeries, summary="Daily rainfall and cases for an area, with lag analysis")
def get_series(area: str = "Dhaka", days: int = Query(90, ge=14, le=180)):
    try:
        return open_data.series(area, days)
    except open_data.OpenDataError as e:
        raise HTTPException(422, str(e))


@open_data_router.get("/template/{dataset}", summary="CSV template for an import", response_class=Response)
def get_template(dataset: str):
    try:
        body = open_data.template(dataset)
    except open_data.OpenDataError as e:
        raise HTTPException(404, str(e))
    return Response(content=body, media_type="text/csv",
                    headers={"Content-Disposition": f'attachment; filename="dengueshield_{dataset}_template.csv"'})


@open_data_router.post("/import/{dataset}", summary="Import a date,area,value CSV (replaces simulated values)")
async def import_dataset(dataset: str, file: UploadFile = File(...)):
    data = await file.read(open_data.MAX_BYTES + 1)
    try:
        return open_data.import_csv(dataset, file.filename or "upload.csv", data)
    except open_data.OpenDataError as e:
        raise HTTPException(422, str(e))


@open_data_router.delete("/import/{dataset}", summary="Remove imported values and return to simulated data")
def clear_dataset(dataset: str):
    try:
        return open_data.clear_import(dataset)
    except open_data.OpenDataError as e:
        raise HTTPException(404, str(e))
