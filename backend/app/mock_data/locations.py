"""Simulated monitoring locations in Bangladesh.

Coordinates are approximate neighbourhood centroids used ONLY for the demo map.
They do not represent real surveillance stations or real public-health data.
``risk_bias`` (0-1) shapes the simulated readings and detections for each place.
"""

LOCATIONS: list[dict] = [
    {"id": "LOC-DHK-MIR", "name": "Mirpur 10 Residential Block", "area": "Dhaka", "zone": "Mirpur", "lat": 23.8069, "lng": 90.3687, "risk_bias": 0.85},
    {"id": "LOC-DHK-DHN", "name": "Dhanmondi Lake Side", "area": "Dhaka", "zone": "Dhanmondi", "lat": 23.7461, "lng": 90.3742, "risk_bias": 0.55},
    {"id": "LOC-DHK-UTT", "name": "Uttara Sector 7", "area": "Dhaka", "zone": "Uttara", "lat": 23.8728, "lng": 90.3984, "risk_bias": 0.35},
    {"id": "LOC-DHK-MHP", "name": "Mohammadpur Housing Estate", "area": "Dhaka", "zone": "Mohammadpur", "lat": 23.7662, "lng": 90.3589, "risk_bias": 0.7},
    {"id": "LOC-DHK-LAL", "name": "Lalbagh Old Town", "area": "Dhaka", "zone": "Lalbagh", "lat": 23.7190, "lng": 90.3880, "risk_bias": 0.9},
    {"id": "LOC-DHK-BAD", "name": "Badda Construction Zone", "area": "Dhaka", "zone": "Badda", "lat": 23.7806, "lng": 90.4261, "risk_bias": 0.8},
    {"id": "LOC-SAV-BZR", "name": "Savar Bazaar Area", "area": "Savar", "zone": "Savar Sadar", "lat": 23.8583, "lng": 90.2667, "risk_bias": 0.5},
    {"id": "LOC-NGJ-RVR", "name": "Narayanganj Riverside", "area": "Narayanganj", "zone": "Narayanganj Sadar", "lat": 23.6238, "lng": 90.5000, "risk_bias": 0.65},
    {"id": "LOC-GZP-TNG", "name": "Tongi Industrial Belt", "area": "Gazipur", "zone": "Tongi", "lat": 23.8915, "lng": 90.4023, "risk_bias": 0.6},
    {"id": "LOC-GZP-CHW", "name": "Gazipur Chowrasta", "area": "Gazipur", "zone": "Gazipur Sadar", "lat": 23.9999, "lng": 90.4203, "risk_bias": 0.3},
    {"id": "LOC-CTG-AGR", "name": "Agrabad Commercial Area", "area": "Chattogram", "zone": "Agrabad", "lat": 22.3254, "lng": 91.8123, "risk_bias": 0.6},
    {"id": "LOC-CTG-HAL", "name": "Halishahar Housing", "area": "Chattogram", "zone": "Halishahar", "lat": 22.3307, "lng": 91.7795, "risk_bias": 0.75},
    {"id": "LOC-CML-KDP", "name": "Cumilla Kandirpar", "area": "Cumilla", "zone": "Kandirpar", "lat": 23.4607, "lng": 91.1809, "risk_bias": 0.25},
]

LOCATION_BY_ID = {loc["id"]: loc for loc in LOCATIONS}
AREAS = sorted({loc["area"] for loc in LOCATIONS})
