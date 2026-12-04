"""Report generation and CSV export over the demo data."""

import csv
import io
from datetime import date, datetime, time, timedelta, timezone

from app.services.analytics import overview as analytics_overview
from app.services.breeding_sites import list_sites
from app.services.devices import get_device_detail, list_devices
from app.services.sensors import daily_average
from app.services.store import get_store
from app.utils.helpers import utcnow

REPORT_TYPES = {
    "detections": ("Detection History", "All larvae, species and container detections."),
    "environmental": ("Environmental Monitoring History", "Daily average sensor readings per device."),
    "breeding_sites": ("Breeding-Site Report", "Status and placeholder risk of every registered site."),
    "device_activity": ("Device Activity Report", "Connectivity, battery and detections per device."),
    "location_analytics": ("Location-wise Analytics", "Detections and conditions aggregated by area."),
    "risk_history": ("Risk Assessment History", "Daily count of larvae-positive checks by risk level."),
}


def _range(start: date | None, end: date | None) -> tuple[datetime, datetime]:
    now = utcnow()
    e = datetime.combine(end, time.max, tzinfo=timezone.utc) if end else now
    s = datetime.combine(start, time.min, tzinfo=timezone.utc) if start else e - timedelta(days=30)
    return s, e


def generate(report_type: str, start: date | None = None, end: date | None = None,
             area: str | None = None, device_id: str | None = None) -> dict:
    if report_type not in REPORT_TYPES:
        raise ValueError(f"Unknown report type '{report_type}'")
    store = get_store()
    s, e = _range(start, end)
    title, desc = REPORT_TYPES[report_type]
    cols: list[tuple[str, str]] = []
    rows: list[dict] = []
    summary: list[dict] = []

    if report_type == "detections":
        cols = [("id", "ID"), ("timestamp", "Timestamp"), ("location_name", "Location"), ("area", "Area"), ("source", "Source"),
                ("container", "Container"), ("larvae_detected", "Larvae"), ("larva_count", "Count"), ("species_name", "Species"),
                ("confidence", "Confidence"), ("risk_level", "Risk")]
        for d in store.detections:
            if not (s <= d["timestamp"] <= e) or (area and d["area"] != area) or (device_id and d["device_id"] != device_id):
                continue
            rows.append({**{k: d[k] for k, _ in cols}, "timestamp": d["timestamp"].isoformat(timespec="minutes"),
                         "larvae_detected": "Yes" if d["larvae_detected"] else "No", "species_name": d["species_name"] or "-",
                         "source": d["source"].replace("_", " ")})
        pos = sum(1 for r in rows if r["larvae_detected"] == "Yes")
        summary = [{"label": "Records", "value": len(rows)}, {"label": "Larvae-positive", "value": pos},
                   {"label": "Positivity rate", "value": f"{round(100 * pos / len(rows), 1) if rows else 0}%"},
                   {"label": "Larvae counted", "value": sum(r["larva_count"] for r in rows)}]

    elif report_type == "environmental":
        cols = [("date", "Date"), ("device_id", "Device"), ("area", "Area"), ("air_temp", "Air °C"), ("humidity", "Humidity %"),
                ("ph", "pH"), ("turbidity", "Turbidity NTU"), ("rainfall", "Rain mm")]
        devices = [d for d in store.devices.values() if (not area or store.location(d["location_id"])["area"] == area)
                   and (not device_id or d["id"] == device_id)]
        days = min(31, (e - s).days + 1)
        for i in range(days):
            day = (e - timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
            for d in devices:
                row = {"date": day.date().isoformat(), "device_id": d["id"], "area": store.location(d["location_id"])["area"]}
                for k in ("air_temp", "humidity", "ph", "turbidity", "rainfall"):
                    row[k] = daily_average(d, k, day, 4) if k in d["sensors"] else "-"
                rows.append(row)
        summary = [{"label": "Device-days", "value": len(rows)}, {"label": "Devices", "value": len(devices)},
                   {"label": "Days covered", "value": days}]

    elif report_type == "breeding_sites":
        cols = [("id", "Site ID"), ("name", "Name"), ("area", "Area"), ("category_label", "Type"), ("status", "Status"),
                ("larvae", "Larvae"), ("species_name", "Species"), ("risk_score", "Risk score"), ("risk_level", "Risk"),
                ("last_inspected", "Last inspected")]
        for x in list_sites(area=area)["items"]:
            if device_id and x["device_id"] != device_id:
                continue
            rows.append({"id": x["id"], "name": x["name"], "area": x["area"], "category_label": x["category_label"],
                         "status": x["status"].replace("_", " "), "larvae": "Yes" if x["larvae_detected"] else "No",
                         "species_name": x["species_name"] or "-", "risk_score": x["risk"]["score"], "risk_level": x["risk"]["level"],
                         "last_inspected": x["last_inspected"].date().isoformat()})
        summary = [{"label": "Sites", "value": len(rows)},
                   {"label": "Open", "value": sum(1 for r in rows if r["status"] not in ("cleaned", "resolved"))},
                   {"label": "High / critical", "value": sum(1 for r in rows if r["risk_level"] in ("high", "critical"))}]

    elif report_type == "device_activity":
        cols = [("id", "Device"), ("name", "Name"), ("area", "Area"), ("status", "Status"), ("battery", "Battery %"),
                ("signal", "Signal %"), ("uptime", "Uptime 24h %"), ("detections", "Detections"), ("last_seen", "Last seen")]
        for d in list_devices(area=area)["items"]:
            if device_id and d["id"] != device_id:
                continue
            det = get_device_detail(d["id"])
            rows.append({"id": d["id"], "name": d["name"], "area": d["area"], "status": d["status"], "battery": d["battery"],
                         "signal": d["signal"], "uptime": det["uptime_pct"],
                         "detections": sum(1 for x in store.detections if x["device_id"] == d["id"] and s <= x["timestamp"] <= e),
                         "last_seen": d["last_seen"].isoformat(timespec="minutes")})
        summary = [{"label": "Devices", "value": len(rows)},
                   {"label": "Online", "value": sum(1 for r in rows if r["status"] == "online")},
                   {"label": "Avg uptime", "value": f"{round(sum(r['uptime'] for r in rows) / len(rows), 1) if rows else 0}%"}]

    elif report_type == "location_analytics":
        cols = [("area", "Area"), ("detections", "Larvae detections"), ("air_temp", "Avg air °C"), ("humidity", "Avg humidity %"),
                ("ph", "Avg pH"), ("stagnation", "Avg stagnation (days)")]
        days = max(1, (e - s).days)
        ov = analytics_overview(days=min(days, 180), area=area)
        rows = [{k: (r.get(k) if r.get(k) is not None else "-") for k, _ in cols} for r in ov["area_comparison"]]
        summary = [{"label": "Areas", "value": len(rows)}, {"label": "Total detections", "value": sum(r["detections"] for r in rows)}]

    elif report_type == "risk_history":
        cols = [("date", "Date"), ("checks", "Checks"), ("positive", "Larvae-positive"), ("high", "High risk"),
                ("moderate", "Moderate"), ("low", "Low")]
        days = min(90, (e - s).days + 1)
        for i in range(days):
            day = (e - timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
            nxt = day + timedelta(days=1)
            b = [d for d in store.detections if day <= d["timestamp"] < nxt and (not area or d["area"] == area)
                 and (not device_id or d["device_id"] == device_id)]
            rows.append({"date": day.date().isoformat(), "checks": len(b), "positive": sum(1 for d in b if d["larvae_detected"]),
                         "high": sum(1 for d in b if d["risk_level"] in ("high", "critical")),
                         "moderate": sum(1 for d in b if d["risk_level"] == "moderate"),
                         "low": sum(1 for d in b if d["risk_level"] == "low")})
        summary = [{"label": "Days", "value": len(rows)}, {"label": "High-risk checks", "value": sum(r["high"] for r in rows)}]

    return {
        "type": report_type, "title": title, "description": desc, "generated_at": utcnow(), "simulated": True,
        "filters": {"start": s.date().isoformat(), "end": e.date().isoformat(), "area": area, "device_id": device_id},
        "columns": [{"key": k, "label": label} for k, label in cols], "rows": rows, "summary": summary,
    }


def to_csv(report: dict) -> str:
    buf = io.StringIO()
    buf.write(f"# {report['title']} - DEMO DATA (simulated)\n")
    buf.write(f"# Generated {report['generated_at'].isoformat(timespec='seconds')}\n")
    w = csv.writer(buf)
    w.writerow([c["label"] for c in report["columns"]])
    for r in report["rows"]:
        w.writerow([r.get(c["key"], "") for c in report["columns"]])
    return buf.getvalue()


def report_types() -> list[dict]:
    return [{"key": k, "title": v[0], "description": v[1]} for k, v in REPORT_TYPES.items()]
