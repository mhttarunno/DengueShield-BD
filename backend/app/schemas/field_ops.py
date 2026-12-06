from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field

from .breeding_site import BreedingSiteDetail, SiteSource, VerificationStatus
from .common import RiskAssessment, RiskLevel, SiteStatus

InspectionOutcome = Literal["source_removed", "larvae_treated", "no_breeding_found", "needs_follow_up"]


class TeamLocation(BaseModel):
    id: str
    name: str


class Team(BaseModel):
    id: str
    name: str
    area: str
    officers: list[str]
    locations: list[TeamLocation]


class Assignment(BaseModel):
    team_id: str
    team_name: str
    assignee: str | None
    assigned_at: datetime
    due_at: datetime
    sla_hours: int
    auto: bool


class QueueItem(BaseModel):
    site_id: str
    name: str
    location_id: str
    location_name: str
    area: str
    category: str
    category_label: str
    status: SiteStatus
    source: SiteSource
    verification_status: VerificationStatus
    risk: RiskAssessment
    larvae_detected: bool
    reported_at: datetime
    tracking_id: str | None
    demo: bool = False
    assignment: Assignment
    hours_left: float
    overdue: bool


class TeamLoad(BaseModel):
    team_id: str
    team_name: str
    open: int
    overdue: int


class SlaRule(BaseModel):
    risk_level: RiskLevel
    hours: int


class QueueCounts(BaseModel):
    open: int
    overdue: int
    due_24h: int
    citizen: int


class QueueResponse(BaseModel):
    items: list[QueueItem]
    total: int
    counts: QueueCounts
    by_team: list[TeamLoad]
    sla_policy: list[SlaRule]
    follow_up_hours: int
    citizen_max_hours: int


class AssignRequest(BaseModel):
    team_id: str
    assignee: str | None = Field(default=None, max_length=80)


class AssignedSite(BreedingSiteDetail):
    assignment: Assignment


class PerformanceMetrics(BaseModel):
    reports: int
    citizen_reports: int
    responded: int
    cleared: int
    open: int
    overdue: int
    median_response_hours: float | None
    median_clear_hours: float | None
    within_sla_pct: float | None
    photo_proof_pct: float | None
    containers_checked: int
    container_index: float | None
    house_index: float | None
    breteau_index: float | None


class LocationPerformance(BaseModel):
    location_id: str
    location_name: str
    area: str
    zone: str
    team_id: str
    team_name: str
    is_pilot: bool
    metrics: PerformanceMetrics


class PilotPerformance(BaseModel):
    location_id: str
    location_name: str
    area: str
    team_name: str
    metrics: PerformanceMetrics
    rest: PerformanceMetrics


class WeeklyPerformance(BaseModel):
    week_start: date
    reports: int
    all_median_response_hours: float | None
    all_within_sla_pct: float | None
    pilot_median_response_hours: float | None
    pilot_within_sla_pct: float | None


class PerformanceResponse(BaseModel):
    generated_at: datetime
    period_days: int
    simulated: bool
    real_tasks: int = 0
    demo_tasks: int = 0
    overall: PerformanceMetrics
    pilot: PilotPerformance | None
    by_location: list[LocationPerformance]
    weekly: list[WeeklyPerformance]
    sla_policy: list[SlaRule]
    notes: list[str]


# ---------------- Open data ----------------

class ImportInfo(BaseModel):
    filename: str
    imported_at: datetime
    rows: int
    areas: list[str]
    from_: date = Field(alias="from")
    to: date

    model_config = {"populate_by_name": True}


class OpenDataSource(BaseModel):
    key: Literal["rainfall", "cases"]
    label: str
    unit: str
    publisher: str
    url: str
    how: str
    status: Literal["simulated", "imported"]
    rows: int
    areas: list[str]
    last_import: ImportInfo | None


class DailyPoint(BaseModel):
    date: date
    rainfall_mm: float | None
    cases: float | None
    rainfall_imported: bool
    cases_imported: bool


class WeeklyPoint(BaseModel):
    week_end: date
    rainfall_mm: float | None
    cases: float | None


class LagPoint(BaseModel):
    lag_weeks: int
    correlation: float | None
    weeks_used: int


class OpenDataSummary(BaseModel):
    rainfall_last_14d_mm: float | None
    cases_last_7d: float | None
    cases_prev_7d: float | None
    cases_change_pct: float | None


class OpenDataSeries(BaseModel):
    area: str
    days: int
    daily: list[DailyPoint]
    weekly: list[WeeklyPoint]
    lag_analysis: list[LagPoint]
    best_lag: LagPoint | None
    summary: OpenDataSummary
    data_status: Literal["simulated", "mixed", "imported"]
    notes: list[str]
    areas: list[str]
