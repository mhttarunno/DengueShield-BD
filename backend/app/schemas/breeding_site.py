from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from .common import RiskAssessment, SiteStatus


SiteSource = Literal["iot_detected", "ai_detected", "manual", "citizen_report"]
VerificationStatus = Literal["pending", "under_review", "verified", "rejected"]
TrackingStage = Literal["submitted", "under_review", "inspection", "resolved"]
AIStatus = Literal["completed", "unavailable", "failed", "not_requested"]


class Coordinates(BaseModel):
    lat: float
    lng: float
    accuracy_m: float | None = None


class CitizenReportInfo(BaseModel):
    """Public part of a citizen report. Reporter contact details are never included."""

    tracking_id: str
    submitted_at: datetime
    area_description: str | None
    landmark: str | None
    description: str | None
    location_precision: Literal["gps", "area"]
    gps: Coordinates | None
    ai_status: AIStatus
    analysis_id: str | None
    image_url: str | None
    stage: TrackingStage
    contact_provided: bool


class SiteConditions(BaseModel):
    stagnation_days: float
    water_depth_cm: float
    air_temp_c: float
    humidity_pct: float
    rainfall_mm: float
    ph: float
    turbidity_ntu: float
    covered: bool
    shaded: bool
    indoor: bool


class InspectionRecord(BaseModel):
    """Structured findings of a field inspection (recorded through Field Operations)."""

    outcome: str
    containers_checked: int
    containers_positive: int
    premises_checked: int | None = None
    premises_positive: int | None = None
    photo_url: str | None = None


class InspectionEntry(BaseModel):
    timestamp: datetime
    action: str
    note: str | None = None
    by: str = "Demo Inspector"
    inspection: InspectionRecord | None = None


class BreedingSite(BaseModel):
    id: str
    name: str
    location_id: str
    location_name: str
    area: str
    lat: float
    lng: float
    device_id: str | None
    category: str
    category_label: str
    larvae_detected: bool
    larva_count: int
    species: str | None
    species_name: str | None
    status: SiteStatus
    first_detected: datetime
    last_inspected: datetime
    conditions: SiteConditions
    risk: RiskAssessment
    follow_up: bool
    note_count: int
    source: SiteSource
    verification_status: VerificationStatus
    citizen: CitizenReportInfo | None = None
    demo: bool = False


class BreedingSiteDetail(BreedingSite):
    history: list[InspectionEntry]
    water_quality_summary: str


class SiteListResponse(BaseModel):
    items: list[BreedingSite]
    total: int
    by_status: dict[str, int]
    by_risk: dict[str, int]


class SiteActionRequest(BaseModel):
    action: Literal["inspected", "cleaned", "resolved", "follow_up", "review", "verify", "reject"]
    note: str | None = Field(default=None, max_length=500)


class SiteCreate(BaseModel):
    name: str = Field(min_length=3, max_length=80)
    location_id: str
    category: str
    larvae_detected: bool = False
    larva_count: int = Field(default=0, ge=0, le=1000)
    species: str | None = None
    stagnation_days: float = Field(default=1, ge=0, le=60)
    water_depth_cm: float = Field(default=2, ge=0, le=200)
    covered: bool = False
    shaded: bool = False
    indoor: bool = False
    note: str | None = Field(default=None, max_length=500)


class SiteNoteRequest(BaseModel):
    note: str = Field(min_length=2, max_length=500)


# ---------------- Citizen crowdsourced reports ----------------

class DetectedContainer(BaseModel):
    category: str
    label: str
    confidence: float
    standing_water: bool


class AIAssessment(BaseModel):
    status: AIStatus
    message: str
    message_bn: str
    simulated: bool
    provider: str | None = None
    analysis_id: str | None = None
    classification: str | None = None
    larvae_detected: bool | None = None
    larva_count: int | None = None
    larvae_confidence: float | None = None
    species_key: str | None = None
    species_name: str | None = None
    species_confidence: float | None = None
    dengue_vector: bool | None = None
    containers: list[DetectedContainer] = []


class Recommendation(BaseModel):
    en: str
    bn: str


class CitizenReportDetails(BaseModel):
    category: str
    category_label: str
    category_label_bn: str
    location_id: str
    location_name: str
    area: str
    area_description: str | None
    landmark: str | None
    description: str | None
    location_precision: Literal["gps", "area"]
    coordinates: Coordinates | None
    image_url: str | None


class TrackingStep(BaseModel):
    key: TrackingStage
    reached: bool
    current: bool
    at: datetime | None


class CitizenReportResponse(BaseModel):
    success: bool = True
    tracking_id: str
    site_id: str
    submitted_at: datetime
    report: CitizenReportDetails
    ai_analysis: AIAssessment
    preliminary_risk: RiskAssessment
    risk_note: str
    risk_note_bn: str
    recommendations: list[Recommendation]
    verification_status: VerificationStatus
    stage: TrackingStage
    steps: list[TrackingStep]
    alert_id: str
    privacy_note: str


class CitizenReportStatus(BaseModel):
    tracking_id: str
    site_id: str
    submitted_at: datetime
    last_updated: datetime
    category: str
    category_label: str
    category_label_bn: str
    location_name: str
    area: str
    stage: TrackingStage
    steps: list[TrackingStep]
    verification_status: VerificationStatus
    site_status: SiteStatus
    ai_status: AIStatus
    risk_level: str
    latest_update: str | None
