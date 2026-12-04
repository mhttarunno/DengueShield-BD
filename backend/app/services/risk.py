"""Transparent placeholder risk scoring.

This is a simple, explainable weighted checklist used for DEMONSTRATION only.
It is NOT an epidemiologically validated dengue prediction model. A validated
model can replace ``score_risk`` later while keeping the same output shape.
"""

from app.mock_data.species import SPECIES

FACTORS = [
    {"key": "larvae", "label": "Larvae presence", "weight": 30, "description": "Larvae confirm that breeding is already happening."},
    {"key": "species", "label": "Mosquito species", "weight": 15, "description": "Aedes species are dengue vectors; Culex and Anopheles are not."},
    {"key": "stagnation", "label": "Water stagnation duration", "weight": 15, "description": "Water standing 7+ days allows a full egg-to-adult cycle."},
    {"key": "container", "label": "Container / source type", "weight": 10, "description": "Some containers (tyres, tanks, flower pots) are preferred Aedes habitats."},
    {"key": "accumulation", "label": "Water accumulation", "weight": 5, "description": "Any standing water deeper than ~1 cm can support larvae."},
    {"key": "temperature", "label": "Ambient temperature", "weight": 8, "description": "25-32 °C speeds up mosquito development."},
    {"key": "humidity", "label": "Humidity", "weight": 5, "description": "Humidity above ~70% helps adult mosquitoes survive."},
    {"key": "rainfall", "label": "Recent rainfall", "weight": 5, "description": "Rain refills containers and creates new sites."},
    {"key": "shade", "label": "Sunlight / shade", "weight": 4, "description": "Shaded, uncovered water is favoured for egg laying."},
    {"key": "history", "label": "Nearby detection history", "weight": 3, "description": "Recent detections nearby suggest an active mosquito population."},
]

CONTAINER_SUITABILITY = {
    "tire": 1.0, "water_tank": 0.9, "open_water_storage": 0.9, "flower_pot": 0.85, "bucket": 0.85,
    "construction_site": 0.85, "coconut_shell": 0.8, "plastic_container": 0.8, "bottle": 0.6,
    "drain": 0.5, "puddle": 0.4, "other": 0.5,
}


def level_for(score: float) -> str:
    if score >= 75:
        return "critical"
    if score >= 55:
        return "high"
    if score >= 30:
        return "moderate"
    return "low"


def score_risk(
    *,
    larvae_present: bool,
    species: str | None,
    stagnation_days: float,
    container: str,
    water_depth_cm: float,
    air_temp_c: float,
    humidity_pct: float,
    rainfall_mm: float,
    shaded: bool,
    covered: bool,
    nearby_detections: int,
) -> dict:
    w = {f["key"]: f["weight"] for f in FACTORS}
    out = []

    def add(key: str, fraction: float, explanation: str) -> None:
        fraction = max(0.0, min(1.0, fraction))
        label = next(f["label"] for f in FACTORS if f["key"] == key)
        out.append({"key": key, "label": label, "weight": w[key], "points": round(w[key] * fraction, 1), "explanation": explanation})

    add("larvae", 1.0 if larvae_present else 0.0,
        "Larvae were detected at this site." if larvae_present else "No larvae detected in the latest check.")

    if species and species in SPECIES and SPECIES[species]["dengue_vector"]:
        add("species", 1.0, f"{SPECIES[species]['name']} identified - a dengue vector.")
    elif species == "unknown":
        add("species", 0.4, "Species could not be identified; treated cautiously.")
    elif species:
        add("species", 0.15, f"{SPECIES[species]['name']} identified - not a dengue vector, but indicates suitable conditions.")
    else:
        add("species", 0.0, "No mosquito species identified.")

    add("stagnation", stagnation_days / 7, f"Water has been standing for about {stagnation_days:g} day(s).")

    cs = CONTAINER_SUITABILITY.get(container, 0.5)
    if covered:
        cs *= 0.3
    add("container", cs, f"Source type '{container.replace('_', ' ')}'" + (" (covered, lower suitability)." if covered else " is a known breeding habitat." if cs >= 0.8 else "."))

    add("accumulation", 0.0 if water_depth_cm < 0.5 else min(1.0, 0.5 + water_depth_cm / 20),
        "No meaningful standing water." if water_depth_cm < 0.5 else f"About {water_depth_cm:g} cm of standing water present.")

    if 25 <= air_temp_c <= 32:
        tf, te = 1.0, "in the 25-32 °C range that speeds up development"
    elif 20 <= air_temp_c < 25 or 32 < air_temp_c <= 35:
        tf, te = 0.5, "moderately favourable for development"
    else:
        tf, te = 0.1, "outside the favourable range"
    add("temperature", tf, f"Temperature {air_temp_c:g} °C is {te}.")

    add("humidity", (humidity_pct - 50) / 30, f"Relative humidity is {humidity_pct:g}%.")
    add("rainfall", rainfall_mm / 20, f"{rainfall_mm:g} mm of rain in the last 24 h.")
    add("shade", 1.0 if shaded and not covered else 0.3 if shaded else 0.0,
        "Site is shaded and uncovered." if shaded and not covered else "Site is shaded but covered." if shaded else "Site receives direct sunlight.")
    add("history", nearby_detections / 5, f"{nearby_detections} larvae detection(s) nearby in the last 14 days.")

    score = round(sum(f["points"] for f in out), 1)
    return {"score": score, "level": level_for(score), "factors": out}


def score_site(site: dict, nearby_detections: int = 0) -> dict:
    c = site["conditions"]
    return score_risk(
        larvae_present=site["larvae_detected"] and site["status"] not in ("cleaned", "resolved"),
        species=site["species"] if site["status"] not in ("cleaned", "resolved") else None,
        stagnation_days=c["stagnation_days"],
        container=site["category"],
        water_depth_cm=c["water_depth_cm"],
        air_temp_c=c["air_temp_c"],
        humidity_pct=c["humidity_pct"],
        rainfall_mm=c["rainfall_mm"],
        shaded=c["shaded"],
        covered=c["covered"],
        nearby_detections=nearby_detections,
    )
