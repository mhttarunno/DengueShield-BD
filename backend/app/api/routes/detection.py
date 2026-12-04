"""AI detection (mock) and image upload routes."""

from datetime import datetime

from fastapi import APIRouter, File, HTTPException, Query, Response, UploadFile

from app.mock_data.species import SPECIES
from app.schemas.detection import AnalysisResult, AnalyzeRequest, DetectionHistoryResponse, SpeciesInfo
from app.services import uploads, vision
from app.services.store import get_store

detection_router = APIRouter(prefix="/detection", tags=["AI Detection"])
uploads_router = APIRouter(prefix="/uploads", tags=["Uploads"])


@detection_router.get("/history", response_model=DetectionHistoryResponse, summary="Detection history")
def history(
    detection_type: str | None = None, area: str | None = None, device_id: str | None = None,
    larvae: bool | None = None, species: str | None = None, source: str | None = None,
    start: datetime | None = None, end: datetime | None = None, limit: int = Query(100, ge=1, le=1000),
):
    items = [
        d for d in get_store().detections
        if (not detection_type or d["detection_type"] == detection_type)
        and (not area or d["area"] == area)
        and (not device_id or d["device_id"] == device_id)
        and (larvae is None or d["larvae_detected"] == larvae)
        and (not species or d["species"] == species)
        and (not source or d["source"] == source)
        and (not start or d["timestamp"] >= start)
        and (not end or d["timestamp"] <= end)
    ]
    return {"items": items[:limit], "total": len(items)}


@detection_router.get("/species", response_model=list[SpeciesInfo], summary="Mosquito species reference")
def species():
    return [{k: s[k] for k in SpeciesInfo.model_fields} for s in SPECIES.values()]


@detection_router.post("/analyze", response_model=AnalysisResult, summary="Run SIMULATED image analysis")
def analyze(payload: AnalyzeRequest):
    upload = uploads.get_upload(payload.upload_id)
    if not upload:
        raise HTTPException(404, f"Upload {payload.upload_id} not found or expired. Please upload the image again.")
    try:
        return vision.run_analysis(upload, payload.analysis_type, payload.location_id)
    except vision.AnalyzerUnavailableError as e:
        raise HTTPException(503, f"{e} Please try again later.")


@detection_router.get("/analyses/{analysis_id}", response_model=AnalysisResult, summary="Fetch a previous analysis")
def get_analysis(analysis_id: str):
    rec = get_store().analyses.get(analysis_id)
    if not rec:
        raise HTTPException(404, f"Analysis {analysis_id} not found")
    return rec


@uploads_router.post("/image", summary="Upload and validate an image (JPG, PNG, WEBP)")
async def upload_image(file: UploadFile = File(...)):
    data = await file.read()
    try:
        return uploads.validate_and_store(file.filename or "upload", file.content_type, data)
    except uploads.UploadValidationError as e:
        raise HTTPException(400, str(e))


@uploads_router.get("/{upload_id}", summary="Retrieve an uploaded image", response_class=Response)
def get_image(upload_id: str):
    rec = uploads.get_upload(upload_id)
    if not rec:
        raise HTTPException(404, "Image not found or expired")
    return Response(content=rec["data"], media_type=rec["content_type"])
