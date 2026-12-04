"""Citizen crowdsourced breeding-site reporting.

Workflow: validate fields and location -> validate the optional photo with the
existing upload helper -> run the existing VisionAnalyzer (if available) ->
store a BreedingSite in the DemoStore tagged ``source="citizen_report"`` with
``verification_status="pending"`` -> raise an alert for the health office.

Rules this module enforces:
- A report is saved even when image analysis is unavailable or fails.
- AI findings are only reported when the analyzer actually ran; nothing is
  fabricated, and AI output is labelled "suspected", never "confirmed".
- A citizen report is never treated as a verified breeding site until a field
  officer verifies it.
- Reporter name and phone are stored separately and never returned.
- Coordinates are only shown when the citizen shared GPS; a manually chosen
  area keeps its approximate centroid and is labelled as such.
"""

import logging
import math
import re

from app.mock_data.breeding_sites import CATEGORY_LABELS
from app.mock_data.locations import LOCATION_BY_ID, LOCATIONS
from app.mock_data.translations_bn import CATEGORY_LABELS_BN, CONTAINER_ACTIONS_BN
from app.services import alerts, uploads, vision
from app.services.breeding_sites import get_site, nearby_environment, site_risk, tracking_stage
from app.services.store import get_store
from app.utils.helpers import utcnow

log = logging.getLogger(__name__)

# Categories offered on the citizen form (subset of the breeding-site catalog).
CITIZEN_CATEGORIES = [
    "flower_pot", "tire", "bucket", "water_tank", "construction_site", "drain",
    "plastic_container", "coconut_shell", "puddle", "other",
]

# Approximate bounding box of Bangladesh.
BD_BOUNDS = {"lat_min": 20.5, "lat_max": 26.7, "lng_min": 88.0, "lng_max": 92.7}
NEAR_AREA_KM = 35.0
PHONE_RE = re.compile(r"^(?:\+?88)?01[3-9]\d{8}$")
STAGES = ["submitted", "under_review", "inspection", "resolved"]
STAGE_ACTIONS = {
    "under_review": {"review", "inspected"},
    "inspection": {"verify", "inspected", "cleaned", "resolved"},
    "resolved": {"cleaned", "resolved", "reject"},
}

PRIVACY_NOTE = "Reporter contact details are stored privately for the health office and are never shown publicly or returned by the API."
RISK_NOTE = ("Preliminary placeholder score based on the reported source type, any AI-suspected findings and nearby simulated "
             "conditions. Unreported factors (how long water has stood, depth, shade) count as 0 until a field inspection. "
             "Not a validated dengue risk prediction.")
RISK_NOTE_BN = ("এটি একটি প্রাথমিক নমুনা স্কোর - রিপোর্ট করা উৎসের ধরন, এআই-সন্দেহভিত্তিক তথ্য এবং আশপাশের সিমুলেটেড অবস্থার "
                "ওপর ভিত্তি করে। যেসব তথ্য জানানো হয়নি (কত দিন পানি জমে আছে, গভীরতা, ছায়া) মাঠ পরিদর্শনের আগ পর্যন্ত ০ ধরা হয়েছে। "
                "এটি যাচাইকৃত ডেঙ্গু-ঝুঁকির পূর্বাভাস নয়।")


class CitizenReportError(ValueError):
    """Invalid citizen report input (returned to the client as 422)."""


def _clean(value: str | None, field: str, max_len: int) -> str | None:
    if value is None:
        return None
    value = " ".join(value.split())
    if not value:
        return None
    if len(value) > max_len:
        raise CitizenReportError(f"{field} must be at most {max_len} characters.")
    return value


def _distance_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def _nearest_location(lat: float, lng: float) -> tuple[dict, float]:
    best = min(LOCATIONS, key=lambda loc: _distance_km(lat, lng, loc["lat"], loc["lng"]))
    return best, _distance_km(lat, lng, best["lat"], best["lng"])


def _resolve_location(location_id: str | None, lat: float | None, lng: float | None, accuracy: float | None,
                      area_description: str | None) -> dict:
    """Return the linked monitoring location plus how the place should be displayed."""
    if (lat is None) != (lng is None):
        raise CitizenReportError("Provide both latitude and longitude, or choose an area from the list.")
    if lat is not None and lng is not None:
        if not (math.isfinite(lat) and math.isfinite(lng)):
            raise CitizenReportError("Coordinates must be valid numbers.")
        if not (BD_BOUNDS["lat_min"] <= lat <= BD_BOUNDS["lat_max"] and BD_BOUNDS["lng_min"] <= lng <= BD_BOUNDS["lng_max"]):
            raise CitizenReportError("The GPS location is outside Bangladesh. Choose your area from the list instead.")
        if not area_description:
            raise CitizenReportError("Please describe the area or neighbourhood when sharing GPS location.")
        if location_id and location_id not in LOCATION_BY_ID:
            raise CitizenReportError(f"Unknown location {location_id}.")
        loc, dist = (LOCATION_BY_ID[location_id], 0.0) if location_id else _nearest_location(lat, lng)
        area = loc["area"] if dist <= NEAR_AREA_KM else "Other"
        return {"loc": loc, "precision": "gps", "gps": {"lat": round(lat, 6), "lng": round(lng, 6),
                                                       "accuracy_m": round(accuracy, 1) if accuracy is not None and accuracy >= 0 else None},
                "display": {"location_name": area_description, "area": area}}
    if not location_id:
        raise CitizenReportError("Choose your area from the list or share your GPS location.")
    if location_id not in LOCATION_BY_ID:
        raise CitizenReportError(f"Unknown location {location_id}.")
    loc = LOCATION_BY_ID[location_id]
    return {"loc": loc, "precision": "area", "gps": None, "display": None}


def _ai_assessment(upload: dict | None, location_id: str, site_id: str) -> tuple[dict, dict | None]:
    """Run the configured VisionAnalyzer. Returns (public assessment, raw analysis or None)."""
    if upload is None:
        return {"status": "not_requested", "simulated": False,
                "message": "No photo was attached, so no image analysis was run.",
                "message_bn": "কোনো ছবি যুক্ত করা হয়নি, তাই ছবি বিশ্লেষণ করা হয়নি।"}, None
    try:
        res = vision.run_analysis(upload, "combined", location_id, source="citizen_report", site_id=site_id)
    except vision.AnalyzerUnavailableError:
        return {"status": "unavailable", "simulated": False,
                "message": "Image analysis is currently unavailable. Your report and photo were saved and will be reviewed by a health officer.",
                "message_bn": "ছবি বিশ্লেষণ সেবা এখন পাওয়া যাচ্ছে না। আপনার রিপোর্ট ও ছবি সংরক্ষণ করা হয়েছে এবং একজন স্বাস্থ্যকর্মী তা পর্যালোচনা করবেন।"}, None
    except Exception:  # noqa: BLE001 - a broken analyzer must never block a citizen report
        log.exception("Image analysis failed for citizen report %s", site_id)
        return {"status": "failed", "simulated": False,
                "message": "Image analysis could not be completed. Your report was saved and will be reviewed by a health officer.",
                "message_bn": "ছবি বিশ্লেষণ সম্পন্ন করা যায়নি। আপনার রিপোর্ট সংরক্ষণ করা হয়েছে এবং একজন স্বাস্থ্যকর্মী তা পর্যালোচনা করবেন।"}, None

    larvae, sp = res.get("larvae"), res.get("species")
    simulated = bool(res.get("simulated"))
    out = {
        "status": "completed", "simulated": simulated, "provider": f"{res['engine']['provider']} {res['engine']['version']}",
        "analysis_id": res["id"], "classification": res["breeding_site_classification"],
        "containers": [{"category": o["category"], "label": o["label"], "confidence": o["confidence"], "standing_water": o["standing_water"]}
                       for o in res.get("objects") or []],
    }
    if larvae:
        out.update(larvae_detected=larvae["detected"], larva_count=larvae["count"], larvae_confidence=larvae["confidence"])
    if sp:
        out.update(species_key=sp["top"]["key"], species_name=sp["top"]["name"], species_confidence=sp["confidence"],
                   dengue_vector=sp["top"]["dengue_vector"])
    tag = " (simulated demo result)" if simulated else ""
    tag_bn = " (সিমুলেটেড ডেমো ফলাফল)" if simulated else ""
    if larvae and larvae["detected"]:
        out["message"] = f"AI suspects mosquito larvae in the photo{tag}. A health officer must verify this."
        out["message_bn"] = f"এআই ছবিতে মশার লার্ভা থাকার সন্দেহ করছে{tag_bn}। একজন স্বাস্থ্যকর্মী এটি যাচাই করবেন।"
    else:
        out["message"] = f"AI did not find larvae in the photo{tag}. Standing water can still hold eggs, so please follow the advice below."
        out["message_bn"] = f"এআই ছবিতে লার্ভা খুঁজে পায়নি{tag_bn}। জমে থাকা পানিতে তবুও ডিম থাকতে পারে, তাই নিচের পরামর্শ মেনে চলুন।"
    return out, res


def _recommendations(category: str, ai: dict, risk_level: str) -> list[dict]:
    recs = [{"en": f"{CATEGORY_LABELS[category]}: {vision.CONTAINER_ACTIONS[category]}",
             "bn": f"{CATEGORY_LABELS_BN[category]}: {CONTAINER_ACTIONS_BN[category]}"}]
    if ai.get("larvae_detected"):
        recs.append({"en": "Pour the water onto dry soil (not into a drain) and scrub the container walls to remove eggs.",
                     "bn": "পানি ড্রেনে নয়, শুকনো মাটিতে ফেলুন এবং ডিম সরাতে পাত্রের দেয়াল ঘষে পরিষ্কার করুন।"})
    recs.append({"en": "Check nearby containers too - breeding sites usually occur in clusters.",
                 "bn": "আশপাশের পাত্রগুলোও পরীক্ষা করুন - প্রজননস্থল সাধারণত কাছাকাছি একাধিক থাকে।"})
    recs.append({"en": "Keep stored water tightly covered and repeat this check every week.",
                 "bn": "সংরক্ষিত পানি শক্তভাবে ঢেকে রাখুন এবং প্রতি সপ্তাহে এই পরীক্ষা করুন।"})
    if risk_level in ("high", "critical"):
        recs.append({"en": "Avoid mosquito bites (repellent, long sleeves, bed nets). If anyone nearby has fever, see a doctor; for warning signs call 999, or 16263 for health advice.",
                     "bn": "মশার কামড় এড়িয়ে চলুন (রিপেলেন্ট, লম্বা হাতার জামা, মশারি)। আশপাশে কারও জ্বর হলে চিকিৎসকের পরামর্শ নিন; বিপদচিহ্ন দেখা দিলে ৯৯৯ এবং স্বাস্থ্য পরামর্শের জন্য ১৬২৬৩-এ কল করুন।"})
    recs.append({"en": "A health officer will review your report. Keep your tracking ID to follow its progress.",
                 "bn": "একজন স্বাস্থ্যকর্মী আপনার রিপোর্ট পর্যালোচনা করবেন। অগ্রগতি জানতে ট্র্যাকিং আইডি সংরক্ষণ করুন।"})
    return recs


def _steps(site: dict) -> list[dict]:
    current = tracking_stage(site)
    cur_idx = STAGES.index(current)
    steps = []
    for i, key in enumerate(STAGES):
        if key == "submitted":
            at = site["citizen"]["submitted_at"]
        else:
            at = next((h["timestamp"] for h in site["history"] if h["action"] in STAGE_ACTIONS[key]), None) if i <= cur_idx else None
        steps.append({"key": key, "reached": i <= cur_idx, "current": i == cur_idx, "at": at})
    return steps


def submit_report(*, category: str, location_id: str | None, lat: float | None, lng: float | None, accuracy_m: float | None,
                  area_description: str | None, landmark: str | None, description: str | None,
                  reporter_name: str | None, reporter_phone: str | None, image: tuple[str, str | None, bytes] | None) -> dict:
    store = get_store()

    # 1. Validate fields and location.
    if category not in CITIZEN_CATEGORIES:
        raise CitizenReportError(f"Choose a breeding source type. Allowed: {', '.join(CITIZEN_CATEGORIES)}.")
    area_description = _clean(area_description, "Area description", 160)
    landmark = _clean(landmark, "Landmark", 120)
    description = _clean(description, "Description", 1000)
    reporter_name = _clean(reporter_name, "Name", 80)
    phone = _clean(reporter_phone, "Phone number", 20)
    if phone:
        phone = re.sub(r"[\s-]", "", phone)
        if not PHONE_RE.match(phone):
            raise CitizenReportError("Enter a valid Bangladeshi mobile number (e.g. 01712345678) or leave it empty.")
    place = _resolve_location(location_id, lat, lng, accuracy_m, area_description)
    loc = place["loc"]

    # 2. Validate and store the optional image (raises UploadValidationError -> 400).
    upload = None
    if image is not None:
        filename, content_type, data = image
        meta = uploads.validate_and_store(filename, content_type, data)
        upload = uploads.get_upload(meta["upload_id"])

    # 3-4. AI assessment (never blocks the report).
    now = utcnow()
    site_id = store.next_site_id()
    tracking_id = store.next_tracking_id()
    ai, _raw_analysis = _ai_assessment(upload, loc["id"], site_id)

    # 5-8. Create the breeding-site record, pending verification.
    _device, env = nearby_environment(loc["id"])
    suspected_larvae = bool(ai.get("larvae_detected"))
    history = [{"timestamp": now, "action": "citizen_report",
                "note": "Reported by a member of the public through the citizen reporting form. Awaiting verification.",
                "by": "Citizen (contact details private)"}]
    if ai["status"] == "completed":
        history.append({"timestamp": now, "action": "ai_assessment", "note": ai["message"], "by": "Image analyzer"})
    site = {
        "id": site_id, "name": f"Citizen report: {CATEGORY_LABELS[category]}", "location_id": loc["id"], "device_id": None,
        "category": category, "larvae_detected": suspected_larvae, "larva_count": (ai.get("larva_count") or 0) if suspected_larvae else 0,
        "species": ai.get("species_key") if suspected_larvae else None,
        "status": "follow_up", "first_days_ago": 0, "inspected_days_ago": 0, "first_detected": now, "last_inspected": now,
        "conditions": {"stagnation_days": 0.0, "water_depth_cm": 1.0, **env, "covered": False, "shaded": False, "indoor": False},
        "history": history,
        "source": "citizen_report", "verification_status": "pending",
        "lat": place["gps"]["lat"] if place["gps"] else None, "lng": place["gps"]["lng"] if place["gps"] else None,
        "display": place["display"],
        "citizen": {
            "tracking_id": tracking_id, "submitted_at": now, "area_description": area_description, "landmark": landmark,
            "description": description, "location_precision": place["precision"], "gps": place["gps"],
            "ai_status": ai["status"], "analysis_id": ai.get("analysis_id"),
            "image_url": upload["url"] if upload else None, "contact_provided": bool(reporter_name or phone),
        },
    }
    store.sites[site_id] = site
    store.citizen_reports[tracking_id] = site_id
    if reporter_name or phone:
        store.citizen_contacts[tracking_id] = {"name": reporter_name, "phone": phone}

    # 9. Alert the health office.
    public = get_site(site_id)
    risk = public["risk"]
    where = public["location_name"] + (f" (near {landmark})" if landmark else "")
    ai_text = {"completed": ai["message"].split(".")[0] + ".", "unavailable": "Image analysis unavailable.",
               "failed": "Image analysis failed.", "not_requested": "No photo attached."}[ai["status"]]
    alert = alerts.raise_alert(
        type_="citizen_report", title=f"Citizen report {tracking_id}: {CATEGORY_LABELS[category]} at {public['location_name']}",
        description=f"A member of the public reported a possible breeding site at {where}. {ai_text} Verification pending.",
        location_id=loc["id"], severity="high" if suspected_larvae else "moderate",
        action="Review the report and schedule a field inspection within 48 hours.", site_id=site_id,
    )

    # 10. Response.
    return {
        "success": True, "tracking_id": tracking_id, "site_id": site_id, "submitted_at": now,
        "report": {
            "category": category, "category_label": CATEGORY_LABELS[category], "category_label_bn": CATEGORY_LABELS_BN[category],
            "location_id": loc["id"], "location_name": public["location_name"], "area": public["area"],
            "area_description": area_description, "landmark": landmark, "description": description,
            "location_precision": place["precision"], "coordinates": place["gps"], "image_url": upload["url"] if upload else None,
        },
        "ai_analysis": ai, "preliminary_risk": risk, "risk_note": RISK_NOTE, "risk_note_bn": RISK_NOTE_BN,
        "recommendations": _recommendations(category, ai, risk["level"]),
        "verification_status": site["verification_status"], "stage": tracking_stage(site), "steps": _steps(site),
        "alert_id": alert["id"], "privacy_note": PRIVACY_NOTE,
    }


class ReportNotFoundError(LookupError):
    pass


def report_status(tracking_id: str) -> dict:
    store = get_store()
    site_id = store.citizen_reports.get(tracking_id.strip().upper())
    site = store.sites.get(site_id) if site_id else None
    if not site:
        raise ReportNotFoundError(f"No report found with tracking ID {tracking_id}.")
    public = get_site(site_id)
    latest = max(site["history"], key=lambda h: h["timestamp"])
    return {
        "tracking_id": site["citizen"]["tracking_id"], "site_id": site_id, "submitted_at": site["citizen"]["submitted_at"],
        "last_updated": latest["timestamp"], "category": site["category"], "category_label": CATEGORY_LABELS[site["category"]],
        "category_label_bn": CATEGORY_LABELS_BN[site["category"]], "location_name": public["location_name"], "area": public["area"],
        "stage": tracking_stage(site), "steps": _steps(site), "verification_status": site["verification_status"],
        "site_status": site["status"], "ai_status": site["citizen"]["ai_status"], "risk_level": site_risk(site)["level"],
        "latest_update": latest["note"],
    }
