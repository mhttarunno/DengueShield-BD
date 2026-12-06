"""Breeding-site management service."""

from app.mock_data.breeding_sites import CATEGORY_LABELS
from app.mock_data.species import SPECIES
from app.services.devices import NotFoundError
from app.services.risk import score_site
from app.services.store import get_store, is_demo
from app.utils.helpers import utcnow


# Factors a citizen cannot measure; the preliminary score uses neutral values until an inspector visits.
UNREPORTED_FACTORS = {
    "stagnation": "Not reported by the citizen - scored as 0 until a field inspection measures it.",
    "accumulation": "Standing water reported by the citizen; depth not measured (minimal value used).",
    "shade": "Sun/shade exposure not reported - scored as 0 until inspected.",
}


def tracking_stage(site: dict) -> str:
    """Citizen-report progress: submitted -> under_review -> inspection -> resolved."""
    if site["status"] in ("cleaned", "resolved") or site["verification_status"] == "rejected":
        return "resolved"
    if site["verification_status"] == "verified" or site["status"] == "under_inspection":
        return "inspection"
    if site["verification_status"] == "under_review":
        return "under_review"
    return "submitted"


def site_risk(site: dict) -> dict:
    store = get_store()
    risk = score_site(site, store.nearby_detection_count(site["location_id"], demo=is_demo(site)))
    if site.get("source") == "citizen_report" and site["verification_status"] in ("pending", "under_review"):
        for f in risk["factors"]:
            if f["key"] in UNREPORTED_FACTORS:
                f["explanation"] = UNREPORTED_FACTORS[f["key"]]
    return risk


def _citizen_public(site: dict) -> dict | None:
    c = site.get("citizen")
    if not c:
        return None
    return {**{k: c[k] for k in ("tracking_id", "submitted_at", "area_description", "landmark", "description",
                                  "location_precision", "gps", "ai_status", "analysis_id", "image_url")},
            "stage": tracking_stage(site), "contact_provided": c["contact_provided"]}


def serialize(site: dict) -> dict:
    store = get_store()
    loc = store.location(site["location_id"])
    display = site.get("display") or {}
    return {
        "id": site["id"], "name": site["name"], "location_id": loc["id"],
        "location_name": display.get("location_name", loc["name"]), "area": display.get("area", loc["area"]),
        "lat": site.get("lat") or loc["lat"], "lng": site.get("lng") or loc["lng"], "device_id": site["device_id"], "category": site["category"],
        "category_label": CATEGORY_LABELS[site["category"]], "larvae_detected": site["larvae_detected"],
        "larva_count": site["larva_count"], "species": site["species"],
        "species_name": SPECIES[site["species"]]["name"] if site["species"] else None,
        "status": site["status"], "first_detected": site["first_detected"], "last_inspected": site["last_inspected"],
        "conditions": site["conditions"], "risk": site_risk(site),
        "follow_up": site["status"] == "follow_up",
        "note_count": sum(1 for h in site["history"] if h["action"] == "note"),
        "source": site.get("source", "manual"), "verification_status": site.get("verification_status", "verified"),
        "citizen": _citizen_public(site),
        "demo": is_demo(site),
    }


def list_sites(status: str | None = None, category: str | None = None, risk: str | None = None,
               area: str | None = None, q: str | None = None, source: str | None = None) -> dict:
    store = get_store()
    all_items = [serialize(s) for s in store.sites.values()]
    items = []
    for s in all_items:
        if status and s["status"] != status:
            continue
        if category and s["category"] != category:
            continue
        if risk and s["risk"]["level"] != risk:
            continue
        if area and s["area"] != area:
            continue
        if source and s["source"] != source:
            continue
        tracking = s["citizen"]["tracking_id"] if s["citizen"] else ""
        if q and q.lower() not in f"{s['id']} {tracking} {s['name']} {s['location_name']} {s['category_label']}".lower():
            continue
        items.append(s)
    items.sort(key=lambda s: s["risk"]["score"], reverse=True)
    by_status: dict[str, int] = {}
    by_risk = {"low": 0, "moderate": 0, "high": 0, "critical": 0}
    for s in all_items:
        by_status[s["status"]] = by_status.get(s["status"], 0) + 1
        by_risk[s["risk"]["level"]] += 1
    return {"items": items, "total": len(items), "by_status": by_status, "by_risk": by_risk}


def _raw(site_id: str) -> dict:
    s = get_store().sites.get(site_id.upper())
    if not s:
        raise NotFoundError(f"Breeding site {site_id} not found")
    return s


def water_summary(c: dict) -> str:
    clarity = "clear" if c["turbidity_ntu"] < 5 else "slightly cloudy" if c["turbidity_ntu"] < 25 else "turbid"
    return (
        f"pH {c['ph']}, turbidity {c['turbidity_ntu']} NTU ({clarity}), depth {c['water_depth_cm']} cm. "
        "Water quality readings describe the water only - clear water can still host Aedes larvae."
    )


def get_site(site_id: str) -> dict:
    s = _raw(site_id)
    return {**serialize(s), "history": sorted(s["history"], key=lambda h: h["timestamp"], reverse=True),
            "water_quality_summary": water_summary(s["conditions"])}


ACTION_STATUS = {"inspected": None, "cleaned": "cleaned", "resolved": "resolved", "follow_up": "follow_up"}
ACTION_TEXT = {
    "inspected": "Site inspected.",
    "cleaned": "Containers emptied, scrubbed and covered.",
    "resolved": "Breeding source removed. Site resolved.",
    "follow_up": "Flagged for follow-up inspection.",
    "review": "Citizen report taken under review by the health office.",
    "verify": "Inspector verified the reported breeding site.",
    "reject": "No breeding site found at the reported location. Report closed.",
}
CITIZEN_ONLY_ACTIONS = {"review", "verify", "reject"}


class InvalidActionError(ValueError):
    pass


def apply_action(site_id: str, action: str, note: str | None) -> dict:
    s = _raw(site_id)
    citizen = s.get("source") == "citizen_report"
    if action in CITIZEN_ONLY_ACTIONS and not citizen:
        raise InvalidActionError(f"'{action}' applies only to citizen-reported sites.")
    now = utcnow()
    unverified = s.get("verification_status") in ("pending", "under_review")
    if action == "review":
        if s["verification_status"] == "pending":
            s["verification_status"] = "under_review"
    elif action == "verify":
        s["verification_status"] = "verified"
        if s["status"] == "follow_up":
            s["status"] = "active"
        s["last_inspected"] = now
    elif action == "reject":
        s["verification_status"] = "rejected"
        s["status"] = "resolved"
        s["larvae_detected"] = False
        s["larva_count"] = 0
        s["last_inspected"] = now
    else:
        s["last_inspected"] = now
        new_status = ACTION_STATUS[action]
        if new_status:
            s["status"] = new_status
        elif s["status"] == "active" or (citizen and s["status"] == "follow_up"):
            s["status"] = "under_inspection"
        if citizen and unverified:
            # A field officer acting on the site has seen it in person.
            s["verification_status"] = "under_review" if action == "inspected" else "verified"
        if action in ("cleaned", "resolved"):
            s["larvae_detected"] = False
            s["larva_count"] = 0
            s["conditions"]["stagnation_days"] = 0.0
            s["conditions"]["water_depth_cm"] = 0.0 if action == "resolved" else min(s["conditions"]["water_depth_cm"], 1.0)
    s["history"].append({"timestamp": now, "action": action, "note": note or ACTION_TEXT[action], "by": "Demo Inspector"})
    return get_site(site_id)


def nearby_environment(location_id: str) -> tuple[dict | None, dict]:
    """Current conditions from an online real device at the location, or neutral defaults when none exists.

    Demo devices are never used: a real site must not be linked to, or scored from, demo data."""
    from app.services.sensors import build_reading

    store = get_store()
    device = next((d for d in store.devices.values()
                   if d["location_id"] == location_id and d["status"] == "online" and not is_demo(d)), None)

    def env(key: str, default: float) -> float:
        return build_reading(device, key)["value"] if device and key in device["sensors"] else default

    return device, {"air_temp_c": env("air_temp", 30.0), "humidity_pct": env("humidity", 75.0), "rainfall_mm": env("rainfall", 5.0),
                    "ph": env("ph", 7.0), "turbidity_ntu": env("turbidity", 5.0)}


def create_site(payload: dict) -> dict:
    """Register a new (demo) breeding site; environment values come from a nearby device if available."""
    store = get_store()
    if payload["location_id"] not in {l["id"] for l in store.locations()}:
        raise NotFoundError(f"Location {payload['location_id']} not found")
    if payload["category"] not in CATEGORY_LABELS:
        raise NotFoundError(f"Unknown category {payload['category']}")
    if payload.get("species") and payload["species"] not in SPECIES:
        raise NotFoundError(f"Unknown species {payload['species']}")
    device, env = nearby_environment(payload["location_id"])
    now = utcnow()
    site_id = store.next_site_id()
    store.sites[site_id] = {
        "id": site_id, "name": payload["name"], "location_id": payload["location_id"], "device_id": device["id"] if device else None,
        "category": payload["category"], "larvae_detected": payload["larvae_detected"],
        "larva_count": payload["larva_count"] if payload["larvae_detected"] else 0,
        "species": payload.get("species") if payload["larvae_detected"] else None,
        "status": "active", "first_days_ago": 0, "inspected_days_ago": 0, "first_detected": now, "last_inspected": now,
        "conditions": {
            "stagnation_days": payload["stagnation_days"], "water_depth_cm": payload["water_depth_cm"],
            **env,
            "covered": payload["covered"], "shaded": payload["shaded"], "indoor": payload["indoor"],
        },
        "history": [{"timestamp": now, "action": "registered", "note": payload.get("note") or "Site registered manually.", "by": "Demo Inspector"}],
        "source": "manual", "verification_status": "verified", "citizen": None,
    }
    return get_site(site_id)


def add_note(site_id: str, note: str) -> dict:
    s = _raw(site_id)
    s["history"].append({"timestamp": utcnow(), "action": "note", "note": note, "by": "Demo Inspector"})
    return get_site(site_id)
