from datetime import datetime
from typing import Literal

from pydantic import BaseModel

RiskLevel = Literal["low", "moderate", "high", "critical"]
Severity = Literal["info", "low", "moderate", "high", "critical"]
ReadingStatus = Literal["normal", "warning", "critical"]
DeviceStatus = Literal["online", "offline", "maintenance"]
DeviceType = Literal["water_sentinel", "vision_node", "hybrid_station"]
CameraStatus = Literal["active", "inactive", "not_installed", "error"]
SiteStatus = Literal["active", "under_inspection", "cleaned", "resolved", "follow_up"]
AnalysisType = Literal["larvae", "species", "container", "combined"]


class Location(BaseModel):
    id: str
    name: str
    area: str
    zone: str
    lat: float
    lng: float


class RiskFactor(BaseModel):
    key: str
    label: str
    weight: float
    points: float
    explanation: str


class RiskAssessment(BaseModel):
    score: float
    level: RiskLevel
    factors: list[RiskFactor]
    model: str = "placeholder-weighted-v0"
    disclaimer: str = (
        "Simulated placeholder score. Not an epidemiologically validated dengue risk model."
    )


class TimePoint(BaseModel):
    timestamp: datetime
    value: float


class ActivityItem(BaseModel):
    id: str
    kind: str
    title: str
    description: str
    timestamp: datetime
    location_name: str | None = None
    area: str | None = None
    severity: Severity = "info"
    ref_id: str | None = None


class Message(BaseModel):
    message: str
