"""Computer-vision integration boundary.

``VisionAnalyzer`` defines what the app expects from any image-analysis
engine. ``MockVisionAnalyzer`` returns SIMULATED results derived
deterministically from the image bytes (same image -> same result). It does
NOT run any machine-learning model and does not look at image content.

To integrate a real model (e.g. YOLOv8 for larvae/containers, an EfficientNet
species classifier), implement ``VisionAnalyzer.analyze`` and return the same
dictionary shape, then select it in ``get_analyzer`` via VISION_PROVIDER.
"""

import hashlib
import time
from typing import Protocol

from app.mock_data.breeding_sites import CATEGORY_LABELS
from app.mock_data.species import SPECIES
from app.services.risk import score_risk
from app.services.store import get_store
from app.utils.helpers import utcnow

CONTAINER_ACTIONS = {
    "flower_pot": "Empty saucers weekly, or fill them with sand.",
    "bucket": "Empty, scrub and store upside down.",
    "tire": "Remove, drill drainage holes, or store under cover.",
    "water_tank": "Fit a tight lid or fine mesh cover; clean the inside monthly.",
    "plastic_container": "Discard or recycle; never leave outdoors uncovered.",
    "coconut_shell": "Split, bury or dispose of in a covered bin.",
    "open_water_storage": "Cover tightly and scrub the walls weekly.",
    "construction_site": "Drain curing tanks and pits; cover materials that collect water.",
    "drain": "Clear blockages so water keeps flowing.",
    "bottle": "Cap, crush or discard in a covered bin.",
    "puddle": "Fill with soil or improve drainage.",
    "other": "Empty or cover any object that holds water.",
}


class VisionAnalyzer(Protocol):
    provider: str
    version: str

    def analyze(self, image: bytes, analysis_type: str, context: dict) -> dict: ...


class MockVisionAnalyzer:
    provider = "mock-simulator"
    version = "0.1.0"

    def analyze(self, image: bytes, analysis_type: str, context: dict) -> dict:
        import random

        rng = random.Random(int(hashlib.sha256(image).hexdigest()[:16], 16))
        want_larvae = analysis_type in ("larvae", "combined")
        want_species = analysis_type in ("species", "combined")
        want_objects = analysis_type in ("container", "combined")
        result: dict = {}

        larvae_present = rng.random() < 0.62
        if want_larvae:
            count = rng.randint(3, 42) if larvae_present else 0
            boxes = []
            for i in range(min(count, 8)):
                boxes.append({"x": round(rng.uniform(0.08, 0.78), 3), "y": round(rng.uniform(0.1, 0.78), 3),
                              "w": round(rng.uniform(0.05, 0.12), 3), "h": round(rng.uniform(0.04, 0.1), 3),
                              "label": "larva", "confidence": round(rng.uniform(0.55, 0.95), 2)})
            result["larvae"] = {
                "detected": larvae_present, "count": count,
                "confidence": round(rng.uniform(0.7, 0.96) if larvae_present else rng.uniform(0.6, 0.9), 2),
                "boxes": boxes,
                "stage_note": "Mixed larval instars (simulated)" if larvae_present else "No larval movement patterns (simulated)",
            }

        species_key = None
        if want_species:
            keys = ["aedes_aegypti", "aedes_albopictus", "culex", "anopheles", "unknown"]
            weights = [rng.uniform(0.2, 1.0) * w for w in (1.6, 1.1, 1.0, 0.4, 0.3)]
            total = sum(weights)
            probs = sorted(((k, w / total) for k, w in zip(keys, weights)), key=lambda kv: kv[1], reverse=True)
            species_key = probs[0][0]
            info = SPECIES[species_key]
            result["species"] = {
                "top": {k: info[k] for k in ("key", "name", "common_name", "scientific_name", "dengue_vector", "vector_role",
                                             "characteristics", "public_health", "actions", "habitat", "color")},
                "confidence": round(probs[0][1], 2),
                "candidates": [{"key": k, "name": SPECIES[k]["name"], "confidence": round(p, 2)} for k, p in probs],
            }

        objects = []
        if want_objects or analysis_type == "combined":
            cats = rng.sample(list(CONTAINER_ACTIONS.keys()), k=rng.randint(1, 3))
            for c in cats:
                standing = rng.random() < 0.75
                larvae_here = standing and larvae_present and rng.random() < 0.7
                suit = "high" if standing and c in ("tire", "water_tank", "flower_pot", "bucket", "open_water_storage", "coconut_shell") else "moderate" if standing else "low"
                objects.append({
                    "category": c, "label": CATEGORY_LABELS[c], "confidence": round(rng.uniform(0.6, 0.96), 2),
                    "standing_water": standing, "larvae_detected": larvae_here, "suitability": suit,
                    "recommended_action": CONTAINER_ACTIONS[c],
                    "box": {"x": round(rng.uniform(0.05, 0.55), 3), "y": round(rng.uniform(0.05, 0.55), 3),
                            "w": round(rng.uniform(0.2, 0.4), 3), "h": round(rng.uniform(0.2, 0.4), 3),
                            "label": CATEGORY_LABELS[c], "confidence": round(rng.uniform(0.6, 0.96), 2)},
                })
            if want_objects:
                result["objects"] = objects

        primary_container = objects[0]["category"] if objects else "other"
        risk = score_risk(
            larvae_present=bool(result.get("larvae", {}).get("detected", larvae_present if analysis_type != "species" else False)),
            species=species_key, stagnation_days=round(rng.uniform(1, 10), 1), container=primary_container,
            water_depth_cm=round(rng.uniform(0.5, 20), 1), air_temp_c=context.get("air_temp", 30.0),
            humidity_pct=context.get("humidity", 78.0), rainfall_mm=context.get("rainfall", 8.0),
            shaded=rng.random() < 0.6, covered=False, nearby_detections=context.get("nearby", 0),
        )
        result["risk"] = risk
        result["primary_container"] = primary_container
        return result


class AnalyzerUnavailableError(RuntimeError):
    """Raised when no image-analysis engine is configured or it cannot be reached."""


def get_analyzer() -> VisionAnalyzer:
    # Only the mock engine exists today; real providers plug in here.
    from app.config import get_settings

    provider = get_settings().vision_provider.lower()
    if provider == "mock":
        return MockVisionAnalyzer()
    raise AnalyzerUnavailableError(f"Image analysis provider '{provider}' is not available.")


def _recommendations(res: dict) -> list[str]:
    recs = []
    larvae = res.get("larvae")
    sp = res.get("species")
    if larvae and larvae["detected"]:
        recs.append("Empty the water onto dry soil and scrub the container walls to remove eggs.")
        recs.append("Check all nearby containers - breeding sites usually occur in clusters.")
    if sp and sp["top"]["dengue_vector"]:
        recs.append(f"{sp['top']['name']} is a dengue vector: prioritise this site and inform neighbours.")
    elif sp and sp["top"]["key"] in ("culex", "anopheles"):
        recs.append(f"{sp['top']['name']} does not transmit dengue, but still remove the water source.")
    for o in res.get("objects") or []:
        if o["standing_water"]:
            recs.append(f"{o['label']}: {o['recommended_action']}")
    if res["risk"]["level"] in ("high", "critical"):
        recs.append("Re-inspect within 3 days and report the site to local health authorities if larvae persist.")
    recs.append("Confirm results with a trained health worker - these are simulated outputs.")
    seen, out = set(), []
    for r in recs:
        if r not in seen:
            seen.add(r)
            out.append(r)
    return out


def run_analysis(upload: dict, analysis_type: str, location_id: str | None,
                 source: str = "user_upload", site_id: str | None = None) -> dict:
    store = get_store()
    start = time.perf_counter()
    loc = store.location(location_id) if location_id and location_id in {l["id"] for l in store.locations()} else None
    site_is_demo = bool(site_id and store.sites.get(site_id, {}).get("demo"))
    context = {"nearby": store.nearby_detection_count(loc["id"], demo=site_is_demo) if loc else 0}
    analyzer = get_analyzer()
    res = analyzer.analyze(upload["data"], analysis_type, context)

    larvae = res.get("larvae")
    objects = res.get("objects")
    if larvae and larvae["detected"]:
        classification = "Active breeding site (larvae present)"
    elif objects and any(o["standing_water"] for o in objects):
        classification = "Potential breeding site (standing water, no larvae confirmed)"
    elif analysis_type == "species":
        classification = "Not assessed (species-only analysis)"
    else:
        classification = "Unlikely breeding site"

    parts = []
    if larvae:
        parts.append(f"{larvae['count']} larvae detected" if larvae["detected"] else "no larvae detected")
    if res.get("species"):
        parts.append(f"most likely {res['species']['top']['name']} ({round(res['species']['confidence'] * 100)}%)")
    if objects:
        parts.append(f"{len(objects)} potential container(s) found")
    summary = "Simulated analysis: " + ", ".join(parts) + f". Placeholder risk level: {res['risk']['level']}."

    n = len(store.analyses) + 1
    while f"ANL-{n:04d}" in store.analyses:  # never reuse the ID of a saved analysis
        n += 1
    analysis_id = f"ANL-{n:04d}"
    record = {
        "id": analysis_id, "analysis_type": analysis_type, "created_at": utcnow(), "simulated": True,
        "engine": {"provider": analyzer.provider, "version": analyzer.version, "simulated": True,
                   "note": "No machine-learning model was run. Results are generated from the file fingerprint for demonstration."},
        "upload_id": upload["upload_id"], "filename": upload["filename"], "image_url": upload["url"], "size_bytes": upload["size_bytes"],
        "location_name": loc["name"] if loc else None,
        "larvae": larvae, "species": res.get("species"), "objects": objects,
        "breeding_site_classification": classification, "risk": res["risk"],
        "recommendations": _recommendations(res), "summary": summary,
        "processing_ms": int((time.perf_counter() - start) * 1000) + 850,
    }
    if site_is_demo:
        record["demo"] = True  # about a demo site: shown, but not saved
    store.analyses[analysis_id] = record

    # Record in detection history so analytics/reports include user uploads.
    if loc:
        sp = res.get("species")
        store.detections.insert(0, {
            "id": f"DET-D-{analysis_id}" if site_is_demo else store.next_detection_id(),
            "demo": site_is_demo, "timestamp": record["created_at"], "source": source,
            "detection_type": "larvae" if larvae else "species" if sp else "container", "device_id": None, "site_id": site_id,
            "location_id": loc["id"], "location_name": loc["name"], "area": loc["area"],
            "larvae_detected": bool(larvae and larvae["detected"]), "larva_count": larvae["count"] if larvae else 0,
            "species": sp["top"]["key"] if sp else None, "species_name": sp["top"]["name"] if sp else None,
            "container": CATEGORY_LABELS[res["primary_container"]], "confidence": larvae["confidence"] if larvae else (sp["confidence"] if sp else 0.7),
            "risk_level": res["risk"]["level"],
        })
    return record
