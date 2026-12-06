"""In-memory demo data store.

All services read and mutate this single store so that devices, breeding
sites, detections, alerts and analytics stay consistent with each other.
It is a stand-in for a future PostgreSQL repository layer: swap the methods
here for database queries without touching routes or schemas.
Without DATABASE_URL, data resets whenever the backend restarts (see services/persistence.py).
With DEMO_DATA=false the store starts empty instead of with demo records.
"""

import copy
from collections import OrderedDict
from datetime import datetime, timedelta

from app.config import get_settings
from app.mock_data.breeding_sites import BREEDING_SITES, CATEGORY_LABELS
from app.mock_data.devices import DEVICES
from app.mock_data.locations import LOCATION_BY_ID, LOCATIONS
from app.mock_data.sensors_catalog import DEVICE_TYPE_SENSORS
from app.mock_data.species import SPECIES
from app.utils.helpers import stable_random, utcnow

# Rough seasonal pattern of Aedes activity in Bangladesh (monsoon peak).
SEASONALITY = {1: 0.2, 2: 0.15, 3: 0.2, 4: 0.3, 5: 0.45, 6: 0.65, 7: 0.85, 8: 1.0, 9: 1.0, 10: 0.9, 11: 0.6, 12: 0.4}
HISTORY_DAYS = 180

# How each seed site entered the system. Sites with a monitoring device were flagged by IoT
# sensors; a few were first flagged by (simulated) image analysis; the rest were logged manually.
AI_DETECTED_SEED_SITES = {"BS-1007", "BS-1015"}


class DemoStore:
    def __init__(self, seed: int) -> None:
        self.seed = seed
        self.reset()

    # ------------------------------------------------------------------ setup
    def reset(self) -> None:
        now = utcnow()
        self.started_at = now
        self.devices: dict[str, dict] = {}
        for d in DEVICES:
            rec = copy.deepcopy(d)
            rec["installed_at"] = now - timedelta(days=d["installed_days_ago"])
            rec["offline_since"] = now - timedelta(hours=d["offline_hours"]) if d.get("offline_hours") else None
            rec["is_demo_added"] = False
            rec["sensors"] = list(DEVICE_TYPE_SENSORS[rec["type"]])
            self.devices[rec["id"]] = rec

        self.sites: dict[str, dict] = {}
        for s in BREEDING_SITES:
            rec = copy.deepcopy(s)
            rec["first_detected"] = now - timedelta(days=s["first_days_ago"], hours=stable_random(s["id"]).randint(1, 20))
            rec["last_inspected"] = now - timedelta(days=s["inspected_days_ago"], hours=stable_random(s["id"], "i").randint(0, 8))
            rec["history"] = [
                {"timestamp": rec["first_detected"], "action": "registered", "note": "Site registered from monitoring data.", "by": "System"},
                {"timestamp": rec["last_inspected"], "action": "inspected", "note": "Routine inspection.", "by": "Demo Inspector"},
            ]
            if rec["status"] in ("cleaned", "resolved"):
                rec["history"].append({"timestamp": rec["last_inspected"], "action": rec["status"], "note": "Containers emptied and scrubbed.", "by": "Demo Inspector"})
            if rec["status"] == "follow_up":
                rec["history"].append({"timestamp": rec["last_inspected"], "action": "follow_up", "note": "Re-inspection required within 7 days.", "by": "Demo Inspector"})
            rec["source"] = "iot_detected" if rec["device_id"] else "ai_detected" if rec["id"] in AI_DETECTED_SEED_SITES else "manual"
            if rec["source"] == "ai_detected":
                rec["history"][0]["note"] = "Site registered from an image analysis result (simulated)."
            rec["verification_status"] = "verified"  # seed sites have been inspected by a field officer
            rec["citizen"] = None
            self.sites[rec["id"]] = rec

        if not get_settings().demo_data:
            # DEMO_DATA=false: start empty so only real records (citizen reports, registered sites and
            # devices) are shown.
            self.devices, self.sites = {}, {}
        self.detections: list[dict] = self._generate_detections(now)
        self.alerts: list[dict] = []
        self.alert_counter = 5000
        self.last_alert_generated: datetime = now
        self.uploads: "OrderedDict[str, dict]" = OrderedDict()
        self.analyses: dict[str, dict] = {}
        self.device_counter = 100
        # Citizen crowdsourced reports: tracking ID -> site ID, plus reporter contact details.
        # Contacts are kept apart from site records and are never returned by any API response.
        self.citizen_counter = 10000
        self.citizen_reports: dict[str, str] = {}
        self.citizen_contacts: dict[str, dict] = {}
        # Alerts are seeded by the alerts service (needs risk + sensor services).

    def _generate_detections(self, now: datetime) -> list[dict]:
        rng = stable_random(self.seed, "detections")
        records: list[dict] = []
        counter = 1
        sites = list(self.sites.values())
        for day in range(HISTORY_DAYS, -1, -1):
            day_time = now - timedelta(days=day)
            season = SEASONALITY[day_time.month]
            for site in sites:
                loc = LOCATION_BY_ID[site["location_id"]]
                p = 0.03 + 0.14 * loc["risk_bias"] * season
                is_first = day == site["first_days_ago"]
                if not is_first and rng.random() > p:
                    continue
                # Sites that are cleaned/resolved stop producing larvae after inspection.
                resolved_after = site["status"] in ("cleaned", "resolved") and day < site["inspected_days_ago"]
                larvae = is_first and site["larvae_detected"] or (
                    not resolved_after and rng.random() < 0.25 + 0.55 * loc["risk_bias"] * season
                )
                species = None
                if larvae:
                    species = site["species"] or rng.choices(
                        ["aedes_aegypti", "aedes_albopictus", "culex", "unknown"], [0.45, 0.25, 0.22, 0.08]
                    )[0]
                source = "device_camera" if site["device_id"] and rng.random() < 0.7 else rng.choice(["field_inspection", "user_upload"])
                dtype = "larvae" if rng.random() < 0.6 else ("species" if larvae else "container")
                ts = day_time.replace(hour=rng.randint(0, 23), minute=rng.randint(0, 59), second=0, microsecond=0)
                if ts > now:
                    ts = now - timedelta(minutes=rng.randint(5, 120))
                count = max(1, int(site["larva_count"] * rng.uniform(0.4, 1.3))) if larvae and site["larva_count"] else (rng.randint(2, 25) if larvae else 0)
                records.append({
                    "id": f"DET-{counter:05d}",
                    "timestamp": ts,
                    "source": source,
                    "detection_type": dtype,
                    "device_id": site["device_id"] if source == "device_camera" else None,
                    "site_id": site["id"],
                    "location_id": loc["id"],
                    "location_name": loc["name"],
                    "area": loc["area"],
                    "larvae_detected": bool(larvae),
                    "larva_count": count,
                    "species": species,
                    "species_name": SPECIES[species]["name"] if species else None,
                    "container": CATEGORY_LABELS[site["category"]],
                    "confidence": round(rng.uniform(0.62, 0.97), 2),
                    "risk_level": "high" if larvae and species in ("aedes_aegypti", "aedes_albopictus") else ("moderate" if larvae else "low"),
                })
                counter += 1
        records.sort(key=lambda r: r["timestamp"], reverse=True)
        self.detection_counter = counter
        return records

    # ---------------------------------------------------------------- helpers
    @staticmethod
    def location(location_id: str) -> dict:
        return LOCATION_BY_ID[location_id]

    @staticmethod
    def locations() -> list[dict]:
        return LOCATIONS

    def nearby_detection_count(self, location_id: str, days: int = 14) -> int:
        cutoff = utcnow() - timedelta(days=days)
        return sum(1 for d in self.detections if d["location_id"] == location_id and d["larvae_detected"] and d["timestamp"] >= cutoff)

    def next_detection_id(self) -> str:
        self.detection_counter += 1
        return f"DET-{self.detection_counter:05d}"

    def next_tracking_id(self) -> str:
        self.citizen_counter += 1
        return f"CR-{self.citizen_counter}"

    def next_site_id(self) -> str:
        n = 1000 + len(self.sites) + 1
        while f"BS-{n}" in self.sites:
            n += 1
        return f"BS-{n}"

    def next_alert_id(self) -> str:
        self.alert_counter += 1
        return f"ALT-{self.alert_counter}"


_store: DemoStore | None = None


def get_store() -> DemoStore:
    global _store
    if _store is None:
        _store = DemoStore(get_settings().demo_seed)
    return _store
