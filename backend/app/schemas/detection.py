from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from .common import AnalysisType, RiskAssessment


class BoundingBox(BaseModel):
    """Normalised box coordinates (0-1) relative to the image."""
    x: float
    y: float
    w: float
    h: float
    label: str
    confidence: float


class LarvaeResult(BaseModel):
    detected: bool
    count: int
    confidence: float
    boxes: list[BoundingBox]
    stage_note: str


class SpeciesCandidate(BaseModel):
    key: str
    name: str
    confidence: float


class SpeciesInfo(BaseModel):
    key: str
    name: str
    common_name: str
    scientific_name: str
    dengue_vector: bool
    vector_role: str
    characteristics: list[str]
    public_health: str
    actions: list[str]
    habitat: str
    color: str


class SpeciesResult(BaseModel):
    top: SpeciesInfo
    confidence: float
    candidates: list[SpeciesCandidate]


class DetectedObject(BaseModel):
    category: str
    label: str
    confidence: float
    standing_water: bool
    larvae_detected: bool
    suitability: Literal["low", "moderate", "high"]
    recommended_action: str
    box: BoundingBox


class EngineInfo(BaseModel):
    provider: str
    version: str
    simulated: bool
    note: str


class AnalyzeRequest(BaseModel):
    upload_id: str
    analysis_type: AnalysisType = "combined"
    location_id: str | None = None
    notes: str | None = Field(default=None, max_length=500)


class AnalysisResult(BaseModel):
    id: str
    analysis_type: AnalysisType
    created_at: datetime
    simulated: bool = True
    engine: EngineInfo
    upload_id: str
    filename: str
    image_url: str
    size_bytes: int
    location_name: str | None
    larvae: LarvaeResult | None = None
    species: SpeciesResult | None = None
    objects: list[DetectedObject] | None = None
    breeding_site_classification: str
    risk: RiskAssessment
    recommendations: list[str]
    summary: str
    processing_ms: int


class DetectionRecord(BaseModel):
    id: str
    timestamp: datetime
    source: Literal["device_camera", "user_upload", "field_inspection", "citizen_report"]
    detection_type: Literal["larvae", "species", "container"]
    device_id: str | None
    site_id: str | None
    location_id: str
    location_name: str
    area: str
    larvae_detected: bool
    larva_count: int
    species: str | None
    species_name: str | None
    container: str | None
    confidence: float
    risk_level: str
    demo: bool = False


class DetectionHistoryResponse(BaseModel):
    items: list[DetectionRecord]
    total: int
