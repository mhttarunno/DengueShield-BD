"""Seed records for identified / suspected breeding sites.

Each record links to a location (and optionally a monitoring device) so the
dashboard, map, alerts and analytics all reference the same underlying data.
``conditions`` are the most recent inspection/sensor snapshot for the site.
"""

SITE_CATEGORIES = [
    "flower_pot", "bucket", "tire", "drain", "water_tank", "plastic_container",
    "coconut_shell", "bottle", "puddle", "open_water_storage", "construction_site", "other",
]

CATEGORY_LABELS = {
    "flower_pot": "Flower Pot", "bucket": "Bucket", "tire": "Tire", "drain": "Drain",
    "water_tank": "Water Tank", "plastic_container": "Plastic Container", "coconut_shell": "Coconut Shell",
    "bottle": "Bottle", "puddle": "Puddle", "open_water_storage": "Open Water Storage",
    "construction_site": "Construction Site", "other": "Other",
}


def _c(stagnation: float, depth: float, temp: float, humidity: float, rainfall: float,
       ph: float, turbidity: float, covered: bool, shaded: bool, indoor: bool = False) -> dict:
    return {
        "stagnation_days": stagnation, "water_depth_cm": depth, "air_temp_c": temp, "humidity_pct": humidity,
        "rainfall_mm": rainfall, "ph": ph, "turbidity_ntu": turbidity, "covered": covered, "shaded": shaded, "indoor": indoor,
    }


BREEDING_SITES: list[dict] = [
    {"id": "BS-1001", "name": "Rooftop water drum", "location_id": "LOC-DHK-MIR", "device_id": "DSB-DHK-001", "category": "open_water_storage",
     "larvae_detected": True, "larva_count": 34, "species": "aedes_aegypti", "status": "active", "first_days_ago": 6, "inspected_days_ago": 1,
     "conditions": _c(8.5, 22, 31.5, 82, 14, 7.3, 4.1, False, True)},
    {"id": "BS-1002", "name": "Balcony flower-pot trays", "location_id": "LOC-DHK-MIR", "device_id": "DSB-DHK-001", "category": "flower_pot",
     "larvae_detected": True, "larva_count": 12, "species": "aedes_aegypti", "status": "follow_up", "first_days_ago": 9, "inspected_days_ago": 3,
     "conditions": _c(6.0, 2.5, 30.8, 80, 14, 7.0, 2.2, False, True)},
    {"id": "BS-1003", "name": "Lakeside plastic litter", "location_id": "LOC-DHK-DHN", "device_id": "DSB-DHK-002", "category": "plastic_container",
     "larvae_detected": False, "larva_count": 0, "species": None, "status": "under_inspection", "first_days_ago": 4, "inspected_days_ago": 1,
     "conditions": _c(3.0, 4.0, 29.5, 74, 9, 7.6, 12.0, False, False)},
    {"id": "BS-1004", "name": "Garden flower pots", "location_id": "LOC-DHK-UTT", "device_id": "DSB-DHK-003", "category": "flower_pot",
     "larvae_detected": False, "larva_count": 0, "species": None, "status": "cleaned", "first_days_ago": 21, "inspected_days_ago": 2,
     "conditions": _c(0.5, 0.5, 28.4, 66, 6, 7.1, 1.5, False, False)},
    {"id": "BS-1005", "name": "Courtyard cement tank", "location_id": "LOC-DHK-MHP", "device_id": "DSB-DHK-004", "category": "water_tank",
     "larvae_detected": True, "larva_count": 21, "species": "aedes_aegypti", "status": "active", "first_days_ago": 5, "inspected_days_ago": 0,
     "conditions": _c(7.0, 35, 30.2, 79, 11, 7.4, 3.0, False, True)},
    {"id": "BS-1006", "name": "Old-town blocked drain", "location_id": "LOC-DHK-LAL", "device_id": "DSB-DHK-005", "category": "drain",
     "larvae_detected": True, "larva_count": 48, "species": "culex", "status": "active", "first_days_ago": 12, "inspected_days_ago": 2,
     "conditions": _c(11.0, 9, 31.0, 84, 16, 6.4, 38.0, False, True)},
    {"id": "BS-1007", "name": "Discarded coconut shells", "location_id": "LOC-DHK-LAL", "device_id": None, "category": "coconut_shell",
     "larvae_detected": True, "larva_count": 9, "species": "aedes_albopictus", "status": "active", "first_days_ago": 3, "inspected_days_ago": 1,
     "conditions": _c(5.0, 1.5, 31.2, 83, 16, 6.9, 5.5, False, True)},
    {"id": "BS-1008", "name": "Construction curing tank", "location_id": "LOC-DHK-BAD", "device_id": "DSB-DHK-006", "category": "construction_site",
     "larvae_detected": True, "larva_count": 27, "species": "aedes_aegypti", "status": "active", "first_days_ago": 8, "inspected_days_ago": 1,
     "conditions": _c(9.0, 18, 32.0, 78, 12, 8.1, 9.0, False, True)},
    {"id": "BS-1009", "name": "Stacked tyres near site gate", "location_id": "LOC-DHK-BAD", "device_id": "DSB-DHK-006", "category": "tire",
     "larvae_detected": True, "larva_count": 15, "species": "aedes_albopictus", "status": "follow_up", "first_days_ago": 10, "inspected_days_ago": 4,
     "conditions": _c(8.0, 3.0, 32.0, 78, 12, 7.2, 6.0, False, True)},
    {"id": "BS-1010", "name": "Indoor overhead tank", "location_id": "LOC-DHK-MIR", "device_id": "DSB-DHK-007", "category": "water_tank",
     "larvae_detected": False, "larva_count": 0, "species": None, "status": "resolved", "first_days_ago": 30, "inspected_days_ago": 6,
     "conditions": _c(1.0, 45, 28.0, 70, 0, 7.2, 1.0, True, True, True)},
    {"id": "BS-1011", "name": "Market drain outlet", "location_id": "LOC-SAV-BZR", "device_id": "DSB-SAV-001", "category": "drain",
     "larvae_detected": True, "larva_count": 19, "species": "culex", "status": "under_inspection", "first_days_ago": 7, "inspected_days_ago": 2,
     "conditions": _c(4.0, 7, 29.8, 75, 8, 6.9, 26.0, False, False)},
    {"id": "BS-1012", "name": "Vendor water buckets", "location_id": "LOC-SAV-BZR", "device_id": None, "category": "bucket",
     "larvae_detected": False, "larva_count": 0, "species": None, "status": "active", "first_days_ago": 2, "inspected_days_ago": 2,
     "conditions": _c(4.5, 12, 29.8, 75, 8, 7.3, 3.0, False, True)},
    {"id": "BS-1013", "name": "Riverside discarded containers", "location_id": "LOC-NGJ-RVR", "device_id": "DSB-NGJ-001", "category": "plastic_container",
     "larvae_detected": True, "larva_count": 22, "species": "aedes_albopictus", "status": "follow_up", "first_days_ago": 14, "inspected_days_ago": 5,
     "conditions": _c(10.0, 3.5, 30.5, 81, 10, 7.0, 8.0, False, True)},
    {"id": "BS-1014", "name": "Factory yard tyre pile", "location_id": "LOC-GZP-TNG", "device_id": "DSB-GZP-001", "category": "tire",
     "larvae_detected": True, "larva_count": 31, "species": "aedes_aegypti", "status": "active", "first_days_ago": 4, "inspected_days_ago": 1,
     "conditions": _c(7.5, 4.0, 31.0, 79, 9, 7.4, 5.0, False, True)},
    {"id": "BS-1015", "name": "Discarded bottles behind warehouse", "location_id": "LOC-GZP-TNG", "device_id": None, "category": "bottle",
     "larvae_detected": False, "larva_count": 0, "species": None, "status": "cleaned", "first_days_ago": 15, "inspected_days_ago": 3,
     "conditions": _c(0.0, 0.0, 30.0, 76, 9, 7.0, 2.0, False, True)},
    {"id": "BS-1016", "name": "School cistern", "location_id": "LOC-GZP-CHW", "device_id": "DSB-GZP-002", "category": "water_tank",
     "larvae_detected": False, "larva_count": 0, "species": None, "status": "resolved", "first_days_ago": 40, "inspected_days_ago": 9,
     "conditions": _c(1.0, 60, 28.5, 68, 4, 7.2, 1.2, True, False)},
    {"id": "BS-1017", "name": "Rooftop planter saucers", "location_id": "LOC-CTG-AGR", "device_id": "DSB-CTG-001", "category": "flower_pot",
     "larvae_detected": True, "larva_count": 7, "species": "aedes_albopictus", "status": "under_inspection", "first_days_ago": 3, "inspected_days_ago": 1,
     "conditions": _c(4.0, 2.0, 30.0, 84, 22, 7.1, 2.5, False, False)},
    {"id": "BS-1018", "name": "Waterlogged lane puddle", "location_id": "LOC-CTG-AGR", "device_id": None, "category": "puddle",
     "larvae_detected": False, "larva_count": 0, "species": None, "status": "active", "first_days_ago": 1, "inspected_days_ago": 1,
     "conditions": _c(2.0, 5.0, 30.0, 84, 22, 7.5, 30.0, False, False)},
    {"id": "BS-1019", "name": "Clay water pots", "location_id": "LOC-CTG-HAL", "device_id": "DSB-CTG-002", "category": "open_water_storage",
     "larvae_detected": True, "larva_count": 18, "species": "aedes_aegypti", "status": "active", "first_days_ago": 6, "inspected_days_ago": 0,
     "conditions": _c(8.0, 15, 30.6, 82, 20, 7.3, 3.5, False, True)},
    {"id": "BS-1020", "name": "Community water point basin", "location_id": "LOC-CML-KDP", "device_id": "DSB-CML-001", "category": "other",
     "larvae_detected": False, "larva_count": 0, "species": None, "status": "resolved", "first_days_ago": 25, "inspected_days_ago": 4,
     "conditions": _c(0.5, 2.0, 27.5, 64, 3, 7.0, 2.0, True, False)},
    {"id": "BS-1021", "name": "Abandoned bucket stack", "location_id": "LOC-DHK-MHP", "device_id": None, "category": "bucket",
     "larvae_detected": True, "larva_count": 11, "species": "unknown", "status": "follow_up", "first_days_ago": 5, "inspected_days_ago": 3,
     "conditions": _c(6.0, 6.0, 30.2, 79, 11, 7.1, 4.0, False, True)},
    {"id": "BS-1022", "name": "Paddy-edge ground pool", "location_id": "LOC-CML-KDP", "device_id": None, "category": "puddle",
     "larvae_detected": True, "larva_count": 6, "species": "anopheles", "status": "under_inspection", "first_days_ago": 4, "inspected_days_ago": 2,
     "conditions": _c(5.0, 8.0, 28.0, 70, 5, 7.2, 6.0, False, False)},
]
