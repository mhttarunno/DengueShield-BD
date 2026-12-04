"""Seed IoT monitoring devices.

``profile`` holds per-sensor offsets that make each simulated device behave
differently (e.g. a shaded construction site reads warmer and more stagnant).
``site_context`` describes the physical setting the device is watching.
"""

DEVICES: list[dict] = [
    {
        "id": "DSB-DHK-001", "name": "Mirpur Rooftop Sentinel", "type": "hybrid_station", "location_id": "LOC-DHK-MIR",
        "status": "online", "battery": 86, "signal": 78, "camera_status": "active", "firmware": "1.4.2", "installed_days_ago": 142,
        "profile": {"stagnation": 5.5, "water_temp": 1.5, "humidity": 6, "turbidity": -3},
        "site_context": {"placement": "outdoor", "covered": False, "sun_exposure": "partial shade", "drainage": "poor",
                          "stagnation_status": "stagnant", "container_material": "plastic drum", "water_accumulation": "high"},
    },
    {
        "id": "DSB-DHK-002", "name": "Dhanmondi Lake Water Probe", "type": "water_sentinel", "location_id": "LOC-DHK-DHN",
        "status": "online", "battery": 64, "signal": 71, "camera_status": "not_installed", "firmware": "1.4.2", "installed_days_ago": 210,
        "profile": {"turbidity": 6, "conductivity": 120, "water_depth": 30, "stagnation": -1},
        "site_context": {"placement": "outdoor", "covered": False, "sun_exposure": "direct sunlight", "drainage": "moderate",
                          "stagnation_status": "slow-moving", "container_material": "natural pond edge", "water_accumulation": "moderate"},
    },
    {
        "id": "DSB-DHK-003", "name": "Uttara Garden Vision Node", "type": "vision_node", "location_id": "LOC-DHK-UTT",
        "status": "online", "battery": 92, "signal": 88, "camera_status": "active", "firmware": "1.3.9", "installed_days_ago": 95,
        "profile": {"light": 4000, "humidity": -6},
        "site_context": {"placement": "outdoor", "covered": False, "sun_exposure": "direct sunlight", "drainage": "good",
                          "stagnation_status": "flowing", "container_material": "ceramic flower pots", "water_accumulation": "low"},
    },
    {
        "id": "DSB-DHK-004", "name": "Mohammadpur Courtyard Station", "type": "hybrid_station", "location_id": "LOC-DHK-MHP",
        "status": "online", "battery": 41, "signal": 59, "camera_status": "active", "firmware": "1.4.0", "installed_days_ago": 120,
        "profile": {"stagnation": 3.5, "water_temp": 1.0, "light": -5000, "sunlight_hours": -1.8},
        "site_context": {"placement": "outdoor", "covered": False, "sun_exposure": "shaded", "drainage": "poor",
                          "stagnation_status": "stagnant", "container_material": "cement water tank", "water_accumulation": "high"},
    },
    {
        "id": "DSB-DHK-005", "name": "Lalbagh Alley Sentinel", "type": "water_sentinel", "location_id": "LOC-DHK-LAL",
        "status": "online", "battery": 23, "signal": 47, "camera_status": "not_installed", "firmware": "1.3.7", "installed_days_ago": 260,
        "profile": {"stagnation": 7.5, "turbidity": 28, "conductivity": 700, "ph": -0.9, "water_temp": 2.0},
        "site_context": {"placement": "outdoor", "covered": False, "sun_exposure": "shaded", "drainage": "blocked",
                          "stagnation_status": "stagnant", "container_material": "open drain", "water_accumulation": "high"},
    },
    {
        "id": "DSB-DHK-006", "name": "Badda Construction Cam", "type": "hybrid_station", "location_id": "LOC-DHK-BAD",
        "status": "online", "battery": 74, "signal": 66, "camera_status": "active", "firmware": "1.4.2", "installed_days_ago": 60,
        "profile": {"stagnation": 6.0, "water_depth": 4, "water_temp": 2.2, "light": -3000},
        "site_context": {"placement": "outdoor", "covered": False, "sun_exposure": "partial shade", "drainage": "poor",
                          "stagnation_status": "stagnant", "container_material": "curing tank / tyres", "water_accumulation": "high"},
    },
    {
        "id": "DSB-DHK-007", "name": "Mirpur Indoor Tank Monitor", "type": "water_sentinel", "location_id": "LOC-DHK-MIR",
        "status": "maintenance", "battery": 55, "signal": 62, "camera_status": "not_installed", "firmware": "1.3.9", "installed_days_ago": 180,
        "profile": {"water_depth": 40, "turbidity": -5, "air_temp": -2, "rainfall": -9},
        "site_context": {"placement": "indoor", "covered": True, "sun_exposure": "shaded", "drainage": "not applicable",
                          "stagnation_status": "stored water", "container_material": "plastic overhead tank", "water_accumulation": "moderate"},
    },
    {
        "id": "DSB-SAV-001", "name": "Savar Market Drain Sentinel", "type": "water_sentinel", "location_id": "LOC-SAV-BZR",
        "status": "online", "battery": 68, "signal": 54, "camera_status": "not_installed", "firmware": "1.4.1", "installed_days_ago": 75,
        "profile": {"turbidity": 18, "stagnation": 1.0, "conductivity": 300},
        "site_context": {"placement": "outdoor", "covered": False, "sun_exposure": "partial shade", "drainage": "moderate",
                          "stagnation_status": "slow-moving", "container_material": "concrete drain", "water_accumulation": "moderate"},
    },
    {
        "id": "DSB-NGJ-001", "name": "Narayanganj Riverside Station", "type": "hybrid_station", "location_id": "LOC-NGJ-RVR",
        "status": "offline", "battery": 8, "signal": 0, "camera_status": "error", "firmware": "1.3.5", "installed_days_ago": 300, "offline_hours": 14,
        "profile": {"turbidity": 12, "stagnation": 2.5, "humidity": 5},
        "site_context": {"placement": "outdoor", "covered": False, "sun_exposure": "partial shade", "drainage": "poor",
                          "stagnation_status": "stagnant", "container_material": "discarded containers", "water_accumulation": "high"},
    },
    {
        "id": "DSB-GZP-001", "name": "Tongi Factory Yard Cam", "type": "vision_node", "location_id": "LOC-GZP-TNG",
        "status": "online", "battery": 81, "signal": 73, "camera_status": "active", "firmware": "1.4.2", "installed_days_ago": 48,
        "profile": {"light": -2000, "humidity": 3},
        "site_context": {"placement": "outdoor", "covered": False, "sun_exposure": "partial shade", "drainage": "poor",
                          "stagnation_status": "stagnant", "container_material": "discarded tyres", "water_accumulation": "high"},
    },
    {
        "id": "DSB-GZP-002", "name": "Chowrasta School Sentinel", "type": "water_sentinel", "location_id": "LOC-GZP-CHW",
        "status": "offline", "battery": 0, "signal": 0, "camera_status": "not_installed", "firmware": "1.3.2", "installed_days_ago": 340, "offline_hours": 52,
        "profile": {"stagnation": -2.0, "turbidity": -4},
        "site_context": {"placement": "outdoor", "covered": True, "sun_exposure": "direct sunlight", "drainage": "good",
                          "stagnation_status": "flowing", "container_material": "covered cistern", "water_accumulation": "low"},
    },
    {
        "id": "DSB-CTG-001", "name": "Agrabad Office Rooftop", "type": "hybrid_station", "location_id": "LOC-CTG-AGR",
        "status": "online", "battery": 77, "signal": 69, "camera_status": "active", "firmware": "1.4.2", "installed_days_ago": 110,
        "profile": {"rainfall": 14, "humidity": 8, "stagnation": 2.0},
        "site_context": {"placement": "outdoor", "covered": False, "sun_exposure": "direct sunlight", "drainage": "moderate",
                          "stagnation_status": "stagnant", "container_material": "rooftop planters", "water_accumulation": "moderate"},
    },
    {
        "id": "DSB-CTG-002", "name": "Halishahar Lane Sentinel", "type": "water_sentinel", "location_id": "LOC-CTG-HAL",
        "status": "online", "battery": 58, "signal": 51, "camera_status": "not_installed", "firmware": "1.4.0", "installed_days_ago": 132,
        "profile": {"stagnation": 4.5, "rainfall": 12, "water_temp": 1.0},
        "site_context": {"placement": "outdoor", "covered": False, "sun_exposure": "shaded", "drainage": "poor",
                          "stagnation_status": "stagnant", "container_material": "clay pots and drums", "water_accumulation": "high"},
    },
    {
        "id": "DSB-CML-001", "name": "Kandirpar Community Node", "type": "vision_node", "location_id": "LOC-CML-KDP",
        "status": "online", "battery": 95, "signal": 82, "camera_status": "inactive", "firmware": "1.4.1", "installed_days_ago": 30,
        "profile": {"light": 5000, "humidity": -8},
        "site_context": {"placement": "outdoor", "covered": True, "sun_exposure": "direct sunlight", "drainage": "good",
                          "stagnation_status": "flowing", "container_material": "community water point", "water_accumulation": "low"},
    },
]
