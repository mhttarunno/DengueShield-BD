"""Breeding sites, water quality, analytics and alerts routes."""

from fastapi import APIRouter, Body, File, Form, HTTPException, Query, UploadFile

from app.mock_data.breeding_sites import CATEGORY_LABELS
from app.schemas.breeding_site import (
    BreedingSiteDetail, CitizenReportResponse, CitizenReportStatus, SiteActionRequest, SiteCreate, SiteListResponse, SiteNoteRequest,
)
from app.schemas.common import RiskAssessment
from app.schemas.misc import Alert, AlertListResponse, AnalyticsOverview, RiskFactorDefinition, RiskScoreRequest, WaterQualityResponse
from app.services import alerts, analytics, breeding_sites, citizen_reports, uploads, water_quality
from app.services.devices import NotFoundError
from app.services.risk import score_risk

sites_router = APIRouter(prefix="/breeding-sites", tags=["Breeding Sites"])
water_router = APIRouter(prefix="/water-quality", tags=["Water Quality"])
analytics_router = APIRouter(prefix="/analytics", tags=["Analytics"])
alerts_router = APIRouter(prefix="/alerts", tags=["Alerts"])


@sites_router.get("", response_model=SiteListResponse, summary="List breeding sites")
def list_sites(status: str | None = None, category: str | None = None, risk: str | None = None,
               area: str | None = None, q: str | None = None, source: str | None = None):
    return breeding_sites.list_sites(status, category, risk, area, q, source)


@sites_router.get("/meta/categories", summary="Breeding-site categories")
def categories():
    return [{"key": k, "label": v} for k, v in CATEGORY_LABELS.items()]


@sites_router.post("", response_model=BreedingSiteDetail, status_code=201, summary="Register a breeding site (demo)")
def create_site(payload: SiteCreate):
    try:
        return breeding_sites.create_site(payload.model_dump())
    except NotFoundError as e:
        raise HTTPException(422, str(e))


@sites_router.post("/citizen-report", response_model=CitizenReportResponse, status_code=201,
                   summary="Submit a citizen breeding-site report (multipart form)")
async def submit_citizen_report(
    category: str = Form(..., description="Breeding source type, e.g. flower_pot, tire, bucket, water_tank, drain"),
    location_id: str | None = Form(None, description="Known monitoring location (manual selection)"),
    lat: float | None = Form(None, description="GPS latitude (with lng and area_description)"),
    lng: float | None = Form(None, description="GPS longitude"),
    accuracy_m: float | None = Form(None, description="GPS accuracy in metres"),
    area_description: str | None = Form(None, description="Area / neighbourhood description"),
    landmark: str | None = Form(None),
    description: str | None = Form(None),
    reporter_name: str | None = Form(None, description="Optional; kept private"),
    reporter_phone: str | None = Form(None, description="Optional; kept private"),
    image: UploadFile | None = File(None, description="Optional JPG, PNG or WEBP photo"),
):
    payload = None
    if image is not None and image.filename:
        payload = (image.filename, image.content_type, await image.read())
    try:
        return citizen_reports.submit_report(
            category=category, location_id=location_id or None, lat=lat, lng=lng, accuracy_m=accuracy_m,
            area_description=area_description, landmark=landmark, description=description,
            reporter_name=reporter_name, reporter_phone=reporter_phone, image=payload,
        )
    except uploads.UploadValidationError as e:
        raise HTTPException(400, str(e))
    except citizen_reports.CitizenReportError as e:
        raise HTTPException(422, str(e))


@sites_router.get("/citizen-report/{tracking_id}", response_model=CitizenReportStatus, summary="Track a citizen report")
def track_citizen_report(tracking_id: str):
    try:
        return citizen_reports.report_status(tracking_id)
    except citizen_reports.ReportNotFoundError as e:
        raise HTTPException(404, str(e))


@sites_router.get("/{site_id}", response_model=BreedingSiteDetail, summary="Breeding site details")
def get_site(site_id: str):
    try:
        return breeding_sites.get_site(site_id)
    except NotFoundError as e:
        raise HTTPException(404, str(e))


@sites_router.patch("/{site_id}/status", response_model=BreedingSiteDetail, summary="Mark inspected / cleaned / resolved / follow-up")
def update_status(site_id: str, payload: SiteActionRequest):
    try:
        return breeding_sites.apply_action(site_id, payload.action, payload.note)
    except NotFoundError as e:
        raise HTTPException(404, str(e))
    except breeding_sites.InvalidActionError as e:
        raise HTTPException(422, str(e))


@sites_router.post("/{site_id}/notes", response_model=BreedingSiteDetail, summary="Add an inspection note")
def add_note(site_id: str, payload: SiteNoteRequest):
    try:
        return breeding_sites.add_note(site_id, payload.note)
    except NotFoundError as e:
        raise HTTPException(404, str(e))


@water_router.get("", response_model=WaterQualityResponse, summary="Water quality indicators (simulated)")
def get_water_quality(device_id: str | None = None, hours: int = Query(24, ge=1, le=720)):
    return water_quality.overview(device_id, hours)


@analytics_router.get("/overview", response_model=AnalyticsOverview, summary="Environmental analytics")
def get_overview(days: int = Query(30, ge=7, le=180), area: str | None = None):
    return analytics.overview(days, area)


@analytics_router.get("/risk-model", response_model=list[RiskFactorDefinition], summary="Placeholder risk-model factors")
def risk_model():
    return analytics.risk_model()


@analytics_router.post("/risk-score", response_model=RiskAssessment, summary="Compute placeholder risk score")
def risk_score(payload: RiskScoreRequest):
    return score_risk(**payload.model_dump())


@alerts_router.get("", response_model=AlertListResponse, summary="List alerts")
def list_alerts(severity: str | None = None, type: str | None = None, read: bool | None = None,
                area: str | None = None, q: str | None = None, limit: int = Query(100, ge=1, le=500)):
    return alerts.list_alerts(severity, type, read, area, q, limit)


@alerts_router.patch("/{alert_id}/read", response_model=Alert, summary="Mark alert read / unread")
def mark_read(alert_id: str, read: bool = Body(True, embed=True)):
    try:
        return alerts.set_read(alert_id, read)
    except NotFoundError as e:
        raise HTTPException(404, str(e))


@alerts_router.post("/read-all", summary="Mark all alerts as read")
def read_all():
    return {"updated": alerts.mark_all_read()}
