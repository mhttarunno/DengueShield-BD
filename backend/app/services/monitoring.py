"""Live and historical sensor monitoring (simulated)."""

from app.mock_data.sensors_catalog import SENSOR_CATALOG
from app.services.devices import _last_seen, get_device_raw
from app.services.sensors import build_history, build_reading
from app.services.store import get_store
from app.utils.helpers import utcnow


def sensor_catalog() -> list[dict]:
    return [
        {"key": k, **{f: v[f] for f in ("label", "short", "unit", "category", "icon", "normal", "warning", "description", "importance", "limitation")}}
        for k, v in SENSOR_CATALOG.items()
    ]


def live(device_id: str | None = None, area: str | None = None, location_id: str | None = None, sensor: str | None = None) -> dict:
    store = get_store()
    out = []
    for d in store.devices.values():
        loc = store.location(d["location_id"])
        if device_id and d["id"] != device_id:
            continue
        if area and loc["area"] != area:
            continue
        if location_id and loc["id"] != location_id:
            continue
        keys = [k for k in d["sensors"] if not sensor or k == sensor]
        if not keys:
            continue
        readings = [build_reading(d, k) for k in keys]
        out.append({
            "device_id": d["id"], "device_name": d["name"], "device_type": d["type"], "status": d["status"], "demo": bool(d.get("demo")),
            "location_id": loc["id"], "location_name": loc["name"], "area": loc["area"], "last_seen": _last_seen(d),
            "readings": readings, "warnings": sum(1 for r in readings if r["status"] != "normal"),
        })
    return {"generated_at": utcnow(), "simulated": True, "devices": out}


def history(device_id: str, sensor: str | None = None, hours: int = 24, points: int = 48) -> dict:
    d = get_device_raw(device_id)
    keys = [k for k in d["sensors"] if not sensor or k == sensor]
    return {"device_id": device_id, "hours": hours, "simulated": True, "series": [build_history(d, k, hours, points) for k in keys]}
