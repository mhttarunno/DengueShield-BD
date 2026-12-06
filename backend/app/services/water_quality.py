"""Water-quality view over the simulated sensor data.

Water quality and mosquito breeding suitability are reported SEPARATELY:
contaminated water does not imply larvae, and clear water is not safe by default.
"""

from app.mock_data.sensors_catalog import SENSOR_CATALOG
from app.services.risk import score_risk
from app.services.sensors import build_history, build_reading
from app.services.store import get_store
from app.utils.helpers import utcnow

WQ_KEYS = ["ph", "turbidity", "water_temp", "water_depth", "conductivity", "dissolved_oxygen"]
DISCLAIMER = (
    "Water-quality readings are environmental indicators only. They are not proof of mosquito larvae or of dengue risk: "
    "Aedes mosquitoes commonly breed in clear, clean-looking water, while polluted water is more often used by Culex."
)


def _clarity(turbidity: float | None) -> str:
    if turbidity is None:
        return "unknown"
    if turbidity < 5:
        return "Clear"
    if turbidity < 25:
        return "Slightly cloudy"
    if turbidity < 100:
        return "Cloudy"
    return "Very turbid"


def _device_view(d: dict) -> dict:
    store = get_store()
    loc = store.location(d["location_id"])
    readings = {k: build_reading(d, k) for k in d["sensors"] if k in WQ_KEYS or k in ("stagnation", "air_temp", "humidity", "rainfall")}
    params = []
    for k in WQ_KEYS:
        spec = SENSOR_CATALOG[k]
        r = readings.get(k)
        params.append({
            "key": k, "label": spec["label"], "unit": spec["unit"], "value": r["value"] if r else None,
            "status": r["status"] if r else "not_installed", "description": spec["description"],
            "importance": spec["importance"], "limitation": spec["limitation"],
        })
    params.append({
        "key": "clarity", "label": "Water Clarity", "unit": "", "value": None, "status": "derived",
        "description": "Derived from turbidity: clear, slightly cloudy, cloudy or very turbid.",
        "importance": "Clear water is a common Aedes habitat; cloudy water is more typical of Culex.",
        "limitation": "Visual clarity is an approximation of turbidity.",
    })
    params.append({
        "key": "organic", "label": "Organic Contamination", "unit": "", "value": None, "status": "future", "future": True,
        "description": "Planned indicator (e.g. COD/BOD proxy or optical organic sensor).",
        "importance": "Will help distinguish nutrient-rich water that supports larval feeding.",
        "limitation": "Not available in the current hardware design.",
    })

    penalties = 0
    for p in params:
        if p["status"] == "warning":
            penalties += 12
        elif p["status"] == "critical":
            penalties += 25
    qi = max(0, 100 - penalties)
    label = "Good" if qi >= 80 else "Fair" if qi >= 55 else "Poor"
    t = readings.get("turbidity")
    clarity = _clarity(t["value"] if t else None)
    issues = [p["label"].lower() for p in params if p["status"] in ("warning", "critical")]
    summary = (f"Water appears {clarity.lower()}. " +
               (f"Readings outside the expected range: {', '.join(issues)}." if issues else "All installed water sensors are within expected ranges."))

    linked = [s for s in store.sites.values() if s["device_id"] == d["id"]]
    container = linked[0]["category"] if linked else "other"
    suit = score_risk(
        larvae_present=False, species=None,
        stagnation_days=readings["stagnation"]["value"] if "stagnation" in readings else 0,
        container=container,
        water_depth_cm=readings["water_depth"]["value"] if "water_depth" in readings else 0,
        air_temp_c=readings["air_temp"]["value"] if "air_temp" in readings else 28,
        humidity_pct=readings["humidity"]["value"] if "humidity" in readings else 70,
        rainfall_mm=readings["rainfall"]["value"] if "rainfall" in readings else 0,
        shaded=d["site_context"]["sun_exposure"] != "direct sunlight", covered=d["site_context"]["covered"],
        nearby_detections=store.nearby_detection_count(d["location_id"], demo=bool(d.get("demo"))),
    )
    note = ("Breeding suitability is estimated from stagnation, depth, container, weather and shade - not from water quality. "
            f"Here water quality is '{label.lower()}' while breeding suitability is '{suit['level']}'.")
    return {
        "device_id": d["id"], "device_name": d["name"], "demo": bool(d.get("demo")), "location_name": loc["name"], "area": loc["area"], "status": d["status"],
        "clarity": clarity, "parameters": params, "summary": summary, "quality_index": qi, "quality_label": label,
        "breeding_suitability": suit, "suitability_note": note,
    }


def overview(device_id: str | None = None, hours: int = 24) -> dict:
    store = get_store()
    devices = [d for d in store.devices.values() if any(k in d["sensors"] for k in ("ph", "turbidity"))]
    views = [_device_view(d) for d in devices]
    target = next((d for d in devices if d["id"] == device_id), devices[0] if devices else None)
    history = []
    if target:
        history = [build_history(target, k, hours, 48) for k in WQ_KEYS if k in target["sensors"]]
    return {"simulated": True, "generated_at": utcnow(), "devices": views, "history": history,
            "history_device_id": target["id"] if target else None, "disclaimer": DISCLAIMER}
