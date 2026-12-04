from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from .common import RiskAssessment, SiteStatus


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


class InspectionEntry(BaseModel):
    timestamp: datetime
    action: str
    note: str | None = None
    by: str = "Demo Inspector"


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


class BreedingSiteDetail(BreedingSite):
    history: list[InspectionEntry]
    water_quality_summary: str


class SiteListResponse(BaseModel):
    items: list[BreedingSite]
    total: int
    by_status: dict[str, int]
    by_risk: dict[str, int]


class SiteActionRequest(BaseModel):
    action: Literal["inspected", "cleaned", "resolved", "follow_up"]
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
