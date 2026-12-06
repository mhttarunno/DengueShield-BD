"""Schemas for alerts, dashboard, analytics, water quality, assistant and reports."""

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

from .common import ActivityItem, RiskAssessment, Severity, TimePoint
from .monitoring import SensorHistory

# ---------------- Alerts ----------------

AlertType = Literal[
    "citizen_report",
    "larvae_detected", "breeding_site", "high_risk_conditions", "critical_reading",
    "device_disconnected", "abnormal_water", "new_species", "follow_up",
]


class Alert(BaseModel):
    id: str
    type: AlertType
    title: str
    description: str
    location_id: str
    location_name: str
    area: str
    device_id: str | None
    site_id: str | None
    severity: Severity
    recommended_action: str
    created_at: datetime
    read: bool
    demo: bool = False


class AlertListResponse(BaseModel):
    items: list[Alert]
    total: int
    unread: int
    by_severity: dict[str, int]


# ---------------- Dashboard ----------------

class StatCard(BaseModel):
    key: str
    label: str
    value: float
    previous: float | None
    unit: str | None = None
    explanation: str


class EnvironmentMetric(BaseModel):
    key: str
    label: str
    value: float
    unit: str
    status: str
    explanation: str


class DashboardSummary(BaseModel):
    generated_at: datetime
    simulated: bool = True
    stats: list[StatCard]
    environment: list[EnvironmentMetric]
    risk_distribution: dict[str, int]
    activities: list[ActivityItem]
    detections_trend: list[dict[str, Any]]


# ---------------- Analytics ----------------

class AnalyticsOverview(BaseModel):
    days: int
    area: str | None
    simulated: bool = True
    larvae_trend: list[dict[str, Any]]
    species_distribution: list[dict[str, Any]]
    source_distribution: list[dict[str, Any]]
    environment_trend: list[dict[str, Any]]
    risk_distribution: list[dict[str, Any]]
    device_activity: list[dict[str, Any]]
    location_detections: list[dict[str, Any]]
    monthly: list[dict[str, Any]]
    area_comparison: list[dict[str, Any]]
    totals: dict[str, float]


class RiskFactorDefinition(BaseModel):
    key: str
    label: str
    weight: float
    description: str


class RiskScoreRequest(BaseModel):
    larvae_present: bool = False
    species: str | None = None
    stagnation_days: float = Field(default=0, ge=0, le=60)
    container: str = "other"
    water_depth_cm: float = Field(default=0, ge=0, le=200)
    air_temp_c: float = Field(default=28, ge=0, le=50)
    humidity_pct: float = Field(default=70, ge=0, le=100)
    rainfall_mm: float = Field(default=0, ge=0, le=400)
    shaded: bool = False
    covered: bool = False
    nearby_detections: int = Field(default=0, ge=0, le=50)


# ---------------- Water quality ----------------

class WaterParameter(BaseModel):
    key: str
    label: str
    unit: str
    value: float | None
    status: str
    description: str
    importance: str
    limitation: str
    future: bool = False


class WaterQualityDevice(BaseModel):
    device_id: str
    device_name: str
    demo: bool = False
    location_name: str
    area: str
    status: str
    clarity: str
    parameters: list[WaterParameter]
    summary: str
    quality_index: int
    quality_label: str
    breeding_suitability: RiskAssessment
    suitability_note: str


class WaterQualityResponse(BaseModel):
    simulated: bool = True
    generated_at: datetime
    devices: list[WaterQualityDevice]
    history: list[SensorHistory]
    history_device_id: str | None
    disclaimer: str


# ---------------- Assistant ----------------

class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    history: list[ChatTurn] = []
    language: Literal["en", "bn"] = "en"


class ChatSource(BaseModel):
    title: str
    url: str


class ChatResponse(BaseModel):
    reply: str
    sources: list[ChatSource]
    suggestions: list[str]
    context_used: list[str]
    medical: bool
    disclaimer: str | None
    provider: str
    timestamp: datetime
    language: Literal["en", "bn"] = "en"


# ---------------- Reports ----------------

class ReportColumn(BaseModel):
    key: str
    label: str


class ReportResponse(BaseModel):
    type: str
    title: str
    description: str
    generated_at: datetime
    simulated: bool = True
    filters: dict[str, Any]
    columns: list[ReportColumn]
    rows: list[dict[str, Any]]
    summary: list[dict[str, Any]]


__all__ = ["TimePoint", "RiskAssessment"]
