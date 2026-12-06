"""Device management service (in-memory, IoT communication simulated)."""

from datetime import timedelta

from app.mock_data.sensors_catalog import DEVICE_TYPE_LABELS, DEVICE_TYPE_SENSORS, SENSOR_CATALOG
from app.services.sensors import build_reading, device_reference_time, get_sensor_source
from app.services.store import get_store, is_demo
from app.utils.helpers import stable_random, stable_unit, utcnow


class NotFoundError(Exception):
    pass


def _last_seen(device: dict):
    if device["status"] == "offline" and device.get("offline_since"):
        return device["offline_since"]
    if device["status"] == "maintenance":
        return utcnow() - timedelta(minutes=18 + int(stable_unit(device["id"]) * 20))
    return utcnow() - timedelta(seconds=3 + int(stable_unit(device["id"], int(utcnow().timestamp() // 10)) * 25))


def _rainfall_note(device: dict) -> str:
    if "rainfall" not in device["sensors"]:
        return "No rain gauge on this device"
    mm = get_sensor_source().value(device, "rainfall", device_reference_time(device))
    return f"{mm} mm in the last 24 h" if mm > 0.5 else "No significant rain in the last 24 h"


def serialize(device: dict) -> dict:
    store = get_store()
    loc = store.location(device["location_id"])
    return {
        "id": device["id"],
        "name": device["name"],
        "type": device["type"],
        "type_label": DEVICE_TYPE_LABELS[device["type"]],
        "location_id": loc["id"],
        "location_name": loc["name"],
        "area": loc["area"],
        "lat": loc["lat"],
        "lng": loc["lng"],
        "status": device["status"],
        "battery": device["battery"],
        "signal": device["signal"] if device["status"] != "offline" else 0,
        "last_seen": _last_seen(device),
        "sensors": device["sensors"],
        "camera_status": device["camera_status"],
        "firmware": device["firmware"],
        "installed_at": device["installed_at"],
        "is_demo_added": device.get("is_demo_added", False),
        "demo": is_demo(device),
        "site_context": {**device["site_context"], "last_rainfall": _rainfall_note(device)},
        "linked_sites": [s["id"] for s in store.sites.values() if s["device_id"] == device["id"]],
    }


def _ensure_sensors(device: dict) -> dict:
    device.setdefault("sensors", list(DEVICE_TYPE_SENSORS[device["type"]]))
    return device


def list_devices(status: str | None = None, area: str | None = None, q: str | None = None, device_type: str | None = None) -> dict:
    store = get_store()
    items = []
    for d in store.devices.values():
        _ensure_sensors(d)
        s = serialize(d)
        if status and s["status"] != status:
            continue
        if area and s["area"] != area:
            continue
        if device_type and s["type"] != device_type:
            continue
        if q and q.lower() not in f"{s['id']} {s['name']} {s['location_name']}".lower():
            continue
        items.append(s)
    all_status = [d["status"] for d in store.devices.values()]
    return {
        "items": items,
        "total": len(items),
        "online": all_status.count("online"),
        "offline": all_status.count("offline"),
        "maintenance": all_status.count("maintenance"),
    }


def get_device_raw(device_id: str) -> dict:
    d = get_store().devices.get(device_id)
    if not d:
        raise NotFoundError(f"Device {device_id} not found")
    return _ensure_sensors(d)


def get_device_detail(device_id: str) -> dict:
    d = get_device_raw(device_id)
    base = serialize(d)
    rng = stable_random(device_id, "conn")
    now = utcnow().replace(minute=0, second=0, microsecond=0)
    connectivity = []
    for h in range(23, -1, -1):
        ts = now - timedelta(hours=h)
        online = d["status"] != "offline" or (d.get("offline_since") and ts < d["offline_since"])
        if d["status"] == "maintenance" and h < 1:
            online = False
        if online and rng.random() < 0.04:
            online = False  # occasional dropouts
        connectivity.append({
            "timestamp": ts,
            "online": bool(online),
            "signal": max(0, min(100, d["signal"] + rng.randint(-12, 8))) if online else 0,
            "battery": max(0, min(100, d["battery"] + int(h * 0.4))),
        })
    uptime = round(100 * sum(1 for c in connectivity if c["online"]) / len(connectivity), 1)

    activity = []
    for det in [x for x in get_store().detections if x["device_id"] == device_id][:6]:
        activity.append({
            "id": det["id"], "kind": "detection",
            "title": "Larvae detected" if det["larvae_detected"] else "Camera inspection - no larvae",
            "description": f"{det['container']} - {det['larva_count']} larvae" if det["larvae_detected"] else f"{det['container']} inspected",
            "timestamp": det["timestamp"], "location_name": base["location_name"], "area": base["area"],
            "severity": "high" if det["larvae_detected"] else "info", "ref_id": det["site_id"],
        })
    for c in connectivity:
        if not c["online"]:
            activity.append({
                "id": f"{device_id}-conn-{c['timestamp'].isoformat()}", "kind": "connectivity", "title": "Connection lost",
                "description": "Device did not report during this hour.", "timestamp": c["timestamp"],
                "location_name": base["location_name"], "area": base["area"], "severity": "moderate", "ref_id": device_id,
            })
    activity.append({
        "id": f"{device_id}-install", "kind": "lifecycle", "title": "Device installed",
        "description": f"Firmware {d['firmware']} provisioned.", "timestamp": d["installed_at"],
        "location_name": base["location_name"], "area": base["area"], "severity": "info", "ref_id": device_id,
    })
    activity.sort(key=lambda a: a["timestamp"], reverse=True)

    return {
        **base,
        "readings": [build_reading(d, k) for k in d["sensors"]],
        "connectivity": connectivity,
        "activity": activity[:12],
        "uptime_pct": uptime,
    }


def create_device(payload: dict) -> dict:
    store = get_store()
    loc = store.location(payload["location_id"]) if payload["location_id"] in {l["id"] for l in store.locations()} else None
    if not loc:
        raise NotFoundError(f"Location {payload['location_id']} not found")
    store.device_counter += 1
    area_code = loc["id"].split("-")[1]
    device_id = f"DSB-{area_code}-D{store.device_counter}"
    sensors = [s for s in (payload.get("sensors") or DEVICE_TYPE_SENSORS[payload["type"]]) if s in SENSOR_CATALOG]
    camera = payload.get("camera_status", "not_installed")
    if payload["type"] == "water_sentinel":
        camera = "not_installed"
    device = {
        "id": device_id, "name": payload["name"], "type": payload["type"], "location_id": loc["id"],
        "status": "online", "battery": 100, "signal": 75, "camera_status": camera,
        "firmware": payload.get("firmware") or "1.4.2", "installed_at": utcnow(), "offline_since": None,
        "is_demo_added": True, "sensors": sensors, "profile": {},
        "site_context": {"placement": "outdoor", "covered": False, "sun_exposure": "partial shade", "drainage": "unknown",
                          "stagnation_status": "unknown", "container_material": "not specified", "water_accumulation": "unknown"},
    }
    store.devices[device_id] = device
    return serialize(device)


def update_device(device_id: str, payload: dict) -> dict:
    d = get_device_raw(device_id)
    store = get_store()
    for key in ("name", "camera_status", "firmware"):
        if payload.get(key) is not None:
            d[key] = payload[key]
    if payload.get("location_id"):
        if payload["location_id"] not in {l["id"] for l in store.locations()}:
            raise NotFoundError(f"Location {payload['location_id']} not found")
        d["location_id"] = payload["location_id"]
    if payload.get("status"):
        d["status"] = payload["status"]
        d["offline_since"] = utcnow() if payload["status"] == "offline" else None
    return serialize(d)


def delete_device(device_id: str) -> None:
    store = get_store()
    get_device_raw(device_id)
    del store.devices[device_id]
    for s in store.sites.values():
        if s["device_id"] == device_id:
            s["device_id"] = None
