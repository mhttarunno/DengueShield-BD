"""Catalog of environmental sensor parameters.

Thresholds are DEMO thresholds chosen to illustrate the UI. They are informed by
general entomology literature (e.g. Aedes larvae develop fastest in warm, shaded,
stagnant water) but are NOT validated public-health cut-offs.

Status rules: value inside ``normal`` -> normal, inside ``warning`` -> warning,
otherwise -> critical.
"""

SENSOR_CATALOG: dict[str, dict] = {
    "ph": {
        "label": "Water pH Level", "short": "pH", "unit": "pH", "category": "water", "icon": "flask-conical",
        "decimals": 2, "base": 7.2, "amp": 0.25, "noise": 0.12, "min": 4.0, "max": 10.0,
        "normal": [6.5, 8.0], "warning": [5.5, 9.0],
        "description": "How acidic or alkaline the water is (7 is neutral).",
        "importance": "Aedes larvae can survive across a wide pH range (roughly 5-9), so pH alone does not indicate breeding. Unusual values may signal contamination.",
        "limitation": "Low-cost pH probes drift and need regular calibration with buffer solutions.",
    },
    "water_temp": {
        "label": "Water Temperature", "short": "Water temp", "unit": "°C", "category": "water", "icon": "thermometer",
        "decimals": 1, "base": 27.0, "amp": 1.8, "noise": 0.3, "min": 10.0, "max": 40.0,
        "normal": [15.0, 26.0], "warning": [10.0, 32.0],
        "description": "Temperature of the standing water.",
        "importance": "Warm water (about 25-30 °C) speeds up larval development, shortening the time from egg to adult mosquito.",
        "limitation": "Readings reflect only the probe position; shallow containers heat unevenly.",
    },
    "air_temp": {
        "label": "Ambient Temperature", "short": "Air temp", "unit": "°C", "category": "air", "icon": "thermometer-sun",
        "decimals": 1, "base": 30.0, "amp": 3.5, "noise": 0.4, "min": 10.0, "max": 45.0,
        "normal": [15.0, 28.0], "warning": [10.0, 35.0],
        "description": "Air temperature around the monitoring site.",
        "importance": "Adult Aedes mosquitoes are most active and the dengue virus replicates faster inside them at warm temperatures.",
        "limitation": "Sensors in direct sun read higher than true air temperature unless shielded.",
    },
    "humidity": {
        "label": "Relative Humidity", "short": "Humidity", "unit": "%", "category": "air", "icon": "droplets",
        "decimals": 0, "base": 76.0, "amp": 8.0, "noise": 1.5, "min": 20.0, "max": 100.0,
        "normal": [30.0, 70.0], "warning": [20.0, 85.0],
        "description": "Moisture content of the surrounding air.",
        "importance": "High humidity helps adult mosquitoes survive longer, increasing their chance of biting.",
        "limitation": "Capacitive humidity sensors lose accuracy after condensation events.",
    },
    "turbidity": {
        "label": "Water Turbidity", "short": "Turbidity", "unit": "NTU", "category": "water", "icon": "waves",
        "decimals": 1, "base": 8.0, "amp": 3.0, "noise": 1.2, "min": 0.0, "max": 200.0,
        "normal": [0.0, 5.0], "warning": [0.0, 50.0],
        "description": "How cloudy the water is (NTU = Nephelometric Turbidity Units).",
        "importance": "Indicates suspended particles or organic matter. Aedes often breed in relatively clear water, so clear water is NOT automatically safe.",
        "limitation": "Optical turbidity sensors are affected by sunlight, bubbles and algae films.",
    },
    "water_depth": {
        "label": "Water Depth", "short": "Depth", "unit": "cm", "category": "water", "icon": "ruler",
        "decimals": 1, "base": 6.0, "amp": 1.0, "noise": 0.3, "min": 0.0, "max": 120.0,
        "normal": [0.0, 1.0], "warning": [0.0, 15.0],
        "description": "Depth of standing water in the container or site.",
        "importance": "Even a few millimetres of water held for a week can support mosquito breeding.",
        "limitation": "Ultrasonic sensors struggle with very small containers and floating debris.",
    },
    "light": {
        "label": "Light Intensity", "short": "Light", "unit": "lux", "category": "site", "icon": "sun",
        "decimals": 0, "base": 9000.0, "amp": 8000.0, "noise": 600.0, "min": 0.0, "max": 120000.0,
        "normal": [3000.0, 120000.0], "warning": [800.0, 120000.0],
        "description": "Amount of light reaching the site.",
        "importance": "Aedes females prefer shaded containers for laying eggs.",
        "limitation": "Values swing strongly between day and night; daily averages are more meaningful.",
    },
    "sunlight_hours": {
        "label": "Sunlight Exposure", "short": "Sunlight", "unit": "h/day", "category": "site", "icon": "sun-medium",
        "decimals": 1, "base": 4.5, "amp": 0.6, "noise": 0.2, "min": 0.0, "max": 13.0,
        "normal": [5.0, 13.0], "warning": [2.0, 13.0],
        "description": "Estimated hours of direct sunlight per day.",
        "importance": "Shaded sites stay cooler and wetter, which favours egg laying.",
        "limitation": "Derived from light readings; cloud cover makes estimates approximate.",
    },
    "rainfall": {
        "label": "Rainfall (24 h)", "short": "Rainfall", "unit": "mm", "category": "air", "icon": "cloud-rain",
        "decimals": 1, "base": 9.0, "amp": 6.0, "noise": 1.5, "min": 0.0, "max": 300.0,
        "normal": [0.0, 10.0], "warning": [0.0, 50.0],
        "description": "Rain collected in the last 24 hours.",
        "importance": "Rain refills containers, tyres and drains, creating new breeding sites within days.",
        "limitation": "Tipping-bucket gauges under-report during very heavy rain and clog with leaves.",
    },
    "soil_moisture": {
        "label": "Soil Moisture", "short": "Soil", "unit": "%", "category": "site", "icon": "sprout",
        "decimals": 0, "base": 48.0, "amp": 6.0, "noise": 1.5, "min": 0.0, "max": 100.0,
        "normal": [10.0, 55.0], "warning": [5.0, 75.0],
        "description": "Water content of the surrounding soil (outdoor sites only).",
        "importance": "Saturated ground means poor drainage and puddles that persist after rain.",
        "limitation": "Only relevant for ground-level outdoor sites.",
    },
    "stagnation": {
        "label": "Standing Water Duration", "short": "Stagnation", "unit": "days", "category": "water", "icon": "timer",
        "decimals": 1, "base": 3.0, "amp": 0.3, "noise": 0.1, "min": 0.0, "max": 60.0,
        "normal": [0.0, 3.0], "warning": [0.0, 7.0],
        "description": "How long water has been standing without being emptied or replaced.",
        "importance": "Aedes can go from egg to adult in about 7-10 days in warm weather, so water standing longer than a week is a key warning sign.",
        "limitation": "Estimated from depth history; resets when the container is emptied.",
    },
    "uv_index": {
        "label": "UV Index", "short": "UV", "unit": "index", "category": "site", "icon": "sun-dim",
        "decimals": 1, "base": 5.0, "amp": 3.5, "noise": 0.3, "min": 0.0, "max": 14.0,
        "normal": [0.0, 8.0], "warning": [0.0, 11.0],
        "description": "Ultraviolet radiation level (optional sensor).",
        "importance": "Contextual information about sun exposure at the site.",
        "limitation": "Optional sensor; not directly related to mosquito breeding.",
    },
    "conductivity": {
        "label": "Electrical Conductivity", "short": "EC", "unit": "µS/cm", "category": "water", "icon": "zap",
        "decimals": 0, "base": 420.0, "amp": 60.0, "noise": 15.0, "min": 0.0, "max": 3000.0,
        "normal": [50.0, 800.0], "warning": [20.0, 1500.0],
        "description": "Dissolved salts/minerals in the water (EC/TDS, optional).",
        "importance": "Very high values can indicate wastewater or contamination.",
        "limitation": "Temperature-dependent; requires compensation and periodic calibration.",
    },
    "dissolved_oxygen": {
        "label": "Dissolved Oxygen", "short": "DO", "unit": "mg/L", "category": "water", "icon": "wind",
        "decimals": 1, "base": 5.6, "amp": 0.8, "noise": 0.2, "min": 0.0, "max": 14.0,
        "normal": [5.0, 14.0], "warning": [3.0, 14.0],
        "description": "Oxygen dissolved in the water (optional).",
        "importance": "Low oxygen often accompanies decaying organic matter in stagnant water.",
        "limitation": "Optical DO sensors are expensive; galvanic probes need frequent maintenance.",
    },
}

WATER_SENSORS = ["ph", "water_temp", "turbidity", "water_depth", "stagnation", "conductivity", "dissolved_oxygen"]
AIR_SENSORS = ["air_temp", "humidity", "rainfall"]
SITE_SENSORS = ["light", "sunlight_hours", "soil_moisture", "uv_index"]

DEVICE_TYPE_SENSORS: dict[str, list[str]] = {
    "water_sentinel": ["ph", "water_temp", "turbidity", "water_depth", "stagnation", "conductivity", "air_temp", "humidity", "rainfall"],
    "vision_node": ["air_temp", "humidity", "light", "sunlight_hours", "uv_index"],
    "hybrid_station": [
        "ph", "water_temp", "air_temp", "humidity", "turbidity", "water_depth", "light",
        "sunlight_hours", "rainfall", "soil_moisture", "stagnation", "uv_index", "dissolved_oxygen",
    ],
}

DEVICE_TYPE_LABELS = {
    "water_sentinel": "Water Sentinel (ESP32 + water sensors)",
    "vision_node": "Vision Node (ESP32-CAM)",
    "hybrid_station": "Hybrid Station (sensors + camera)",
}
