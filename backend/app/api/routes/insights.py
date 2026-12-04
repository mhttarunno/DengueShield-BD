"""Assistant and reports routes."""

from datetime import date
from typing import Literal

from fastapi import APIRouter, HTTPException, Response

from app.schemas.misc import ChatRequest, ChatResponse, ReportResponse
from app.services import assistant, reports

assistant_router = APIRouter(prefix="/assistant", tags=["AI Assistant"])
reports_router = APIRouter(prefix="/reports", tags=["Reports"])


@assistant_router.post("/chat", response_model=ChatResponse, summary="Chat with DengueShield AI (mock)")
def chat(payload: ChatRequest):
    return assistant.get_assistant().reply(payload.message, [t.model_dump() for t in payload.history], payload.language)


@assistant_router.get("/suggestions", response_model=list[str], summary="Suggested questions")
def suggestions(language: Literal["en", "bn"] = "en"):
    return assistant.suggestions(language)


@reports_router.get("/types", summary="Available report types")
def types():
    return reports.report_types()


@reports_router.get("", response_model=ReportResponse, summary="Generate a report")
def get_report(type: str = "detections", start: date | None = None, end: date | None = None,
               area: str | None = None, device_id: str | None = None):
    try:
        return reports.generate(type, start, end, area, device_id)
    except ValueError as e:
        raise HTTPException(400, str(e))


@reports_router.get("/export", summary="Export a report as CSV")
def export(type: str = "detections", start: date | None = None, end: date | None = None,
           area: str | None = None, device_id: str | None = None):
    try:
        rep = reports.generate(type, start, end, area, device_id)
    except ValueError as e:
        raise HTTPException(400, str(e))
    filename = f"dengueshield-{type}-{rep['generated_at']:%Y%m%d-%H%M}.csv"
    return Response(content=reports.to_csv(rep), media_type="text/csv",
                    headers={"Content-Disposition": f'attachment; filename="{filename}"'})
