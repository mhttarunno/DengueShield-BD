"""Overview dashboard aggregation."""

from datetime import timedelta

from app.mock_data.sensors_catalog import SENSOR_CATALOG
from app.services.alerts import ensure_alerts
from app.services.breeding_sites import list_sites
from app.services.sensors import build_reading, reading_status
from app.services.store import get_store
from app.utils.helpers import utcnow

ENV_KEYS = [
    ("air_temp", "Average Temperature", "Warm air speeds up mosquito development."),
    ("humidity", "Average Humidity", "Humid air helps adult mosquitoes survive."),
    ("ph", "Average Water pH", "Neutral pH is typical; Aedes tolerate a wide range."),
    ("turbidity", "Average Turbidity", "Cloudiness of monitored water. Clear water can still breed Aedes."),
    ("water_depth", "Average Water Depth", "Standing water depth across monitored containers."),
    ("sunlight_hours", "Sunlight Exposure", "Shaded sites are preferred for egg laying."),
    ("rainfall", "Rainfall (24 h)", "Rain refills containers and drains."),
    ("stagnation", "Standing Water Duration", "Water standing 7+ days allows a full mosquito life cycle."),
]


def _count(detections, start, end, pred) -> int:
    return sum(1 for d in detections if start <= d["timestamp"] < end and pred(d))


def summary() -> dict:
    store = get_store()
    now = utcnow()
    devices = list(store.devices.values())
    online = [d for d in devices if d["status"] == "online"]
    sites = list_sites()
    alerts = ensure_alerts()
    det = store.detections

    p1, p0 = now - timedelta(days=30), now - timedelta(days=60)
    larvae_now = _count(det, p1, now + timedelta(minutes=1), lambda d: d["larvae_detected"])
    larvae_prev = _count(det, p0, p1, lambda d: d["larvae_detected"])
    species_now = len({d["species"] for d in det if d["timestamp"] >= p1 and d["species"] and d["species"] != "unknown"})
    species_prev = len({d["species"] for d in det if p0 <= d["timestamp"] < p1 and d["species"] and d["species"] != "unknown"})
    open_sites = [s for s in sites["items"] if s["status"] not in ("cleaned", "resolved")]
    high_locations = {s["location_id"] for s in sites["items"] if s["risk"]["level"] in ("high", "critical")}

    readings = {}
    for d in online:
        for k in d["sensors"]:
            readings.setdefault(k, []).append(build_reading(d, k))
    wq_warnings = sum(1 for k in ("ph", "turbidity", "water_temp", "conductivity", "dissolved_oxygen")
                      for r in readings.get(k, []) if r["status"] != "normal")

    stats = [
        {"key": "total_devices", "label": "Monitoring Devices", "value": len(devices), "previous": len(devices) - 1,
         "explanation": "IoT units registered in the network."},
        {"key": "active_devices", "label": "Active Devices", "value": len(online), "previous": len(online) - 1,
         "explanation": "Devices currently sending data."},
        {"key": "offline_devices", "label": "Offline Devices", "value": len(devices) - len(online), "previous": 1,
         "explanation": "Offline or in maintenance - check power and network."},
        {"key": "locations", "label": "Monitoring Locations", "value": len({d["location_id"] for d in devices}), "previous": None,
         "explanation": "Distinct neighbourhoods covered by devices."},
        {"key": "larvae", "label": "Larvae Detections (30 d)", "value": larvae_now, "previous": larvae_prev,
         "explanation": "Checks where larvae were found in the last 30 days."},
        {"key": "species", "label": "Species Identified (30 d)", "value": species_now, "previous": species_prev,
         "explanation": "Distinct mosquito species identified. Only Aedes spread dengue."},
        {"key": "breeding_sites", "label": "Potential Breeding Sites", "value": len(open_sites), "previous": len(open_sites) + 2,
         "explanation": "Open sites not yet cleaned or resolved."},
        {"key": "high_risk_locations", "label": "High-Risk Locations", "value": len(high_locations), "previous": max(0, len(high_locations) - 1),
         "explanation": "Locations with at least one high or critical site (placeholder score)."},
        {"key": "water_warnings", "label": "Water Quality Warnings", "value": wq_warnings, "previous": None,
         "explanation": "Water readings currently outside expected ranges."},
        {"key": "active_alerts", "label": "Active Alerts", "value": sum(1 for a in alerts if not a["read"]), "previous": None,
         "explanation": "Unread notifications that may need action."},
    ]

    env = []
    for key, label, expl in ENV_KEYS:
        vals = [r["value"] for r in readings.get(key, [])]
        if not vals:
            continue
        spec = SENSOR_CATALOG[key]
        avg = round(sum(vals) / len(vals), spec["decimals"])
        env.append({"key": key, "label": label, "value": avg, "unit": spec["unit"], "status": reading_status(key, avg), "explanation": expl})

    activities = []
    for d in det[:8]:
        activities.append({
            "id": d["id"], "kind": "larvae" if d["larvae_detected"] else "inspection",
            "title": ("Larvae detected" if d["larvae_detected"] else "Image analysis completed") if d["detection_type"] != "species" or not d["species_name"]
            else f"Species identified: {d['species_name']}",
            "description": f"{d['container']} - {d['larva_count']} larvae" if d["larvae_detected"] else f"{d['container']} checked, no larvae",
            "timestamp": d["timestamp"], "location_name": d["location_name"], "area": d["area"],
            "severity": "high" if d["larvae_detected"] else "info", "ref_id": d["site_id"],
        })
    for a in alerts[:10]:
        activities.append({
            "id": a["id"], "kind": a["type"], "title": a["title"], "description": a["description"], "timestamp": a["created_at"],
            "location_name": a["location_name"], "area": a["area"], "severity": a["severity"], "ref_id": a["site_id"] or a["device_id"],
        })
    for d in online[:3]:
        activities.append({
            "id": f"conn-{d['id']}", "kind": "device_connected", "title": f"{d['name']} reported data",
            "description": "Heartbeat received with fresh sensor readings.", "timestamp": now - timedelta(minutes=2),
            "location_name": store.location(d["location_id"])["name"], "area": store.location(d["location_id"])["area"],
            "severity": "info", "ref_id": d["id"],
        })
    activities.sort(key=lambda a: a["timestamp"], reverse=True)

    trend = []
    for i in range(13, -1, -1):
        day = (now - timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
        nxt = day + timedelta(days=1)
        trend.append({"date": day.date().isoformat(),
                      "larvae": _count(det, day, nxt, lambda d: d["larvae_detected"]),
                      "checks": _count(det, day, nxt, lambda d: True)})

    return {"generated_at": now, "simulated": True, "stats": stats, "environment": env,
            "risk_distribution": sites["by_risk"], "activities": activities[:14], "detections_trend": trend}
