"""DengueShield AI assistant (mock provider).

``AssistantProvider`` is the integration boundary for a future LLM + RAG
pipeline. ``MockKnowledgeBaseAssistant`` answers from a curated local
knowledge base and can pull in live demo context (sites, readings, alerts)
to show how context-aware answers will work.
"""

import re
from typing import Protocol

from app.mock_data.knowledge_base import (
    FALLBACK_ANSWER, KNOWLEDGE_BASE, MEDICAL_DISCLAIMER, SOURCES, SUGGESTED_QUESTIONS,
)
from app.services.alerts import ensure_alerts
from app.services.breeding_sites import get_site, list_sites
from app.services.devices import NotFoundError
from app.services.monitoring import live
from app.utils.helpers import utcnow

SITE_RE = re.compile(r"\bBS-\d{4}\b", re.I)
DEVICE_RE = re.compile(r"\bDSB-[A-Z]{3}-[A-Z0-9]+\b", re.I)


class AssistantProvider(Protocol):
    name: str

    def reply(self, message: str, history: list[dict]) -> dict: ...


def _explain_site(site_id: str) -> tuple[str, list[str]]:
    s = get_site(site_id)
    r = s["risk"]
    top = sorted(r["factors"], key=lambda f: f["points"], reverse=True)
    lines = [f"**{s['id']} - {s['name']}** ({s['location_name']}, {s['area']}) has a placeholder risk score of "
             f"**{r['score']}/100 ({r['level']})**. The main contributing factors are:\n"]
    for f in top[:5]:
        if f["points"] > 0:
            lines.append(f"- **{f['label']}** (+{f['points']} of {f['weight']}): {f['explanation']}")
    lines.append(f"\nCurrent status: **{s['status'].replace('_', ' ')}**. Last inspected {s['last_inspected']:%d %b %Y}.")
    if r["level"] in ("high", "critical"):
        lines.append("\n**Suggested next step:** empty and scrub the container, cover any water you need to keep, and re-inspect within 3 days.")
    lines.append("\n_Note: this score is a transparent demo formula, not a validated epidemiological prediction._")
    return "\n".join(lines), [f"breeding_site:{s['id']}", "risk_assessment"]


def _summarise_readings(device_id: str | None = None) -> tuple[str, list[str]]:
    data = live(device_id=device_id)
    if not data["devices"]:
        return "I couldn't find live readings for that device.", []
    if device_id:
        d = data["devices"][0]
        lines = [f"**{d['device_name']}** ({d['location_name']}) - status **{d['status']}** (simulated data):\n"]
        for r in d["readings"]:
            flag = "" if r["status"] == "normal" else f" - **{r['status']}**"
            lines.append(f"- {r['label']}: {r['value']} {r['unit']}{flag}")
        return "\n".join(lines), [f"device:{d['device_id']}", "live_readings"]
    warn = sorted(data["devices"], key=lambda d: d["warnings"], reverse=True)
    online = [d for d in data["devices"] if d["status"] == "online"]
    lines = [f"Across **{len(online)} online devices** (simulated data):\n"]
    for d in warn[:4]:
        bad = [r for r in d["readings"] if r["status"] != "normal"]
        if bad:
            details = ", ".join(f"{r['label'].lower()} {r['value']} {r['unit']}" for r in bad[:3])
            lines.append(f"- **{d['device_name']}** ({d['area']}): {len(bad)} reading(s) need attention - {details}")
    lines.append("\nOut-of-range readings describe environmental conditions; they do not confirm larvae on their own.")
    return "\n".join(lines), ["live_readings"]


def _summarise_alerts() -> tuple[str, list[str]]:
    alerts = [a for a in ensure_alerts() if not a["read"]]
    by_area: dict[str, int] = {}
    for a in alerts:
        by_area[a["area"]] = by_area.get(a["area"], 0) + 1
    ranked = sorted(by_area.items(), key=lambda kv: kv[1], reverse=True)
    lines = [f"There are **{len(alerts)} unread alerts** in the demo network.\n"]
    for area, n in ranked:
        lines.append(f"- **{area}**: {n} unread alert(s)")
    crit = [a for a in alerts if a["severity"] in ("critical", "high")][:3]
    if crit:
        lines.append("\nMost urgent:")
        for a in crit:
            lines.append(f"- {a['title']} ({a['location_name']}) - {a['recommended_action']}")
    return "\n".join(lines), ["alerts"]


def _highest_risk_site() -> str | None:
    items = list_sites()["items"]
    return items[0]["id"] if items else None


class MockKnowledgeBaseAssistant:
    name = "mock-knowledge-base"

    def reply(self, message: str, history: list[dict]) -> dict:
        text = message.lower().strip()
        context: list[str] = []
        reply = None
        sources: list[str] = []
        medical = False

        site = SITE_RE.search(message)
        device = DEVICE_RE.search(message)
        try:
            if site:
                reply, context = _explain_site(site.group(0).upper())
            elif device:
                reply, context = _summarise_readings(device.group(0).upper())
            elif ("why" in text or "my" in text) and ("high risk" in text or "high-risk" in text or "classified" in text):
                sid = _highest_risk_site()
                if sid:
                    reply, context = _explain_site(sid)
                    reply = ("I'll use the highest-risk monitored site as an example (mention a site ID such as BS-1005 for a specific one).\n\n" + reply)
            elif any(w in text for w in ("sensor reading", "current reading", "readings", "live data", "sensor data")):
                reply, context = _summarise_readings()
            elif "alert" in text and any(w in text for w in ("which", "most", "summar", "how many", "area")):
                reply, context = _summarise_alerts()
        except NotFoundError:
            reply = "I couldn't find that ID in the demo data. Site IDs look like **BS-1001** and device IDs like **DSB-DHK-001**."

        if reply is None:
            best, best_score = None, 0
            for entry in KNOWLEDGE_BASE:
                score = sum(len(k) for k in entry["keywords"] if k in text)
                if score > best_score:
                    best, best_score = entry, score
            if best:
                reply, sources, medical = best["answer"], best["sources"], best["medical"]
                context = [f"knowledge_base:{best['id']}"]
            else:
                reply = FALLBACK_ANSWER

        suggestions = [q for q in SUGGESTED_QUESTIONS if q.lower() != text][:3]
        return {
            "reply": reply,
            "sources": [SOURCES[s] for s in sources],
            "suggestions": suggestions,
            "context_used": context,
            "medical": medical,
            "disclaimer": MEDICAL_DISCLAIMER if medical else None,
            "provider": self.name,
            "timestamp": utcnow(),
        }


def get_assistant() -> AssistantProvider:
    return MockKnowledgeBaseAssistant()


def suggestions() -> list[str]:
    return SUGGESTED_QUESTIONS
