"""In-memory data store: real records plus (optionally) demo records.

All services read and mutate this single store so that devices, breeding
sites, detections, alerts and analytics stay consistent with each other.
It is a stand-in for a future PostgreSQL repository layer: swap the methods
here for database queries without touching routes or schemas.

Real and demo records
---------------------
Records entered through the app (citizen reports, registered sites, added devices, inspections,
their alerts and detections) are REAL. With DATABASE_URL they are saved (services/persistence.py).

With DEMO_DATA=true the store also holds DEMO records so every page has data to show. Each demo
record carries ``"demo": True``; it is rebuilt from the seed on every start and is NEVER saved,
so it can never overwrite or mix with real data. Demo IDs cannot collide with real IDs: demo
detections and alerts use their own prefixes (DET-D…, ALT-D…), and new real sites skip the
demo site numbers. Anything derived from a demo record (a detection or alert about a demo site
or device) is a demo record too.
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
DEMO_SITE_IDS = frozenset(s["id"] for s in BREEDING_SITES)
DEMO_DEVICE_IDS = frozenset(d["id"] for d in DEVICES)


def is_demo(record: dict | None) -> bool:
    return bool(record and record.get("demo"))


class DemoStore:
    def __init__(self, seed: int) -> None:
        self.seed = seed
        self.reset()

    # ------------------------------------------------------------------ setup
    def reset(self) -> None:
        """Start with no real records (they are loaded from the database) plus the demo records."""
        now = utcnow()
        self.started_at = now
        self.devices: dict[str, dict] = {}
        self.sites: dict[str, dict] = {}
        self.detections: list[dict] = []
        self.alerts: list[dict] = []
        self.alert_counter = 5000
        self.detection_counter = 0
        self.last_alert_generated: datetime = now
        self.uploads: "OrderedDict[str, dict]" = OrderedDict()
        self.analyses: dict[str, dict] = {}
        self.device_counter = 100
        # Citizen crowdsourced reports: tracking ID -> site ID, plus reporter contact details.
        # Contacts are kept apart from site records and are never returned by any API response.
        self.citizen_counter = 10000
        self.citizen_reports: dict[str, str] = {}
        self.citizen_contacts: dict[str, dict] = {}
        self.add_demo_records()

    # ------------------------------------------------------------------ demo records
    def add_demo_records(self) -> None:
        """Add the demo devices, sites and detection history (marked ``demo``), when DEMO_DATA is on.

        Real records are never replaced: a demo record whose ID is already used by a real record
        is left out, together with the demo detections that belong to it.
        """
        self.demo_alerts_seeded = False  # demo alerts are built by the alerts service
        self.demo_alert_counter = 0
        if not get_settings().demo_data:
            return
        now = utcnow()
        for d in DEVICES:
            if d["id"] in self.devices:
                continue
            rec = copy.deepcopy(d)
            rec["installed_at"] = now - timedelta(days=d["installed_days_ago"])
            rec["offline_since"] = now - timedelta(hours=d["offline_hours"]) if d.get("offline_hours") else None
            rec["is_demo_added"] = False
            rec["sensors"] = list(DEVICE_TYPE_SENSORS[rec["type"]])
            rec["demo"] = True
            self.devices[rec["id"]] = rec

        new_sites: list[dict] = []
        for s in BREEDING_SITES:
            if s["id"] in self.sites:
                continue
            rec = copy.deepcopy(s)
            if rec["device_id"] and not is_demo(self.devices.get(rec["device_id"])):
                rec["device_id"] = None  # never link a demo site to a real device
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
            rec["demo"] = True
            self.sites[rec["id"]] = rec
            new_sites.append(rec)

        self.detections.extend(self._generate_detections(now, new_sites))
        self.detections.sort(key=lambda r: r["timestamp"], reverse=True)

    def remove_demo_records(self) -> None:
        """Drop every demo record; real records are untouched."""
        self.devices = {k: v for k, v in self.devices.items() if not is_demo(v)}
        self.sites = {k: v for k, v in self.sites.items() if not is_demo(v)}
        self.detections = [d for d in self.detections if not is_demo(d)]
        self.alerts = [a for a in self.alerts if not is_demo(a)]
        self.analyses = {k: v for k, v in self.analyses.items() if not is_demo(v)}
        fo = getattr(self, "field_ops", None)
        if fo:
            fo["assignments"] = {k: v for k, v in fo["assignments"].items() if k in self.sites}

    def reset_demo(self) -> None:
        """Rebuild the demo records from the seed. Real records (and their changes) are kept."""
        self.remove_demo_records()
        self.add_demo_records()
        fo = getattr(self, "field_ops", None)
        if fo:
            fo["history"] = None  # rebuilt by the field-ops service

    def origin_counts(self) -> dict:
        def count(items) -> dict:
            items = list(items)
            demo = sum(1 for i in items if is_demo(i))
            return {"real": len(items) - demo, "demo": demo}
        return {"devices": count(self.devices.values()), "breeding_sites": count(self.sites.values()),
                "detections": count(self.detections), "alerts": count(self.alerts),
                "citizen_reports": {"real": len(self.citizen_reports), "demo": 0}}

    def _generate_detections(self, now: datetime, sites: list[dict]) -> list[dict]:
        """Demo detection history for the given demo sites."""
        rng = stable_random(self.seed, "detections")
        records: list[dict] = []
        counter = 1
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
                    "id": f"DET-D{counter:05d}", "demo": True,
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
        return records

    # ---------------------------------------------------------------- helpers
    @staticmethod
    def location(location_id: str) -> dict:
        return LOCATION_BY_ID[location_id]

    @staticmethod
    def locations() -> list[dict]:
        return LOCATIONS

    def nearby_detection_count(self, location_id: str, days: int = 14, demo: bool | None = None) -> int:
        """Recent larvae detections at a location. ``demo`` limits the count to demo (True) or real
        (False) detections, so a real site's risk is never raised by demo data."""
        cutoff = utcnow() - timedelta(days=days)
        return sum(1 for d in self.detections if d["location_id"] == location_id and d["larvae_detected"] and d["timestamp"] >= cutoff
                   and (demo is None or is_demo(d) == demo))

    def next_detection_id(self) -> str:
        used = {d["id"] for d in self.detections}
        self.detection_counter += 1
        while f"DET-{self.detection_counter:05d}" in used:  # never reuse a saved ID
            self.detection_counter += 1
        return f"DET-{self.detection_counter:05d}"

    def next_tracking_id(self) -> str:
        self.citizen_counter += 1
        return f"CR-{self.citizen_counter}"

    def next_site_id(self) -> str:
        """ID for a new real site; demo site numbers are skipped even when demo data is off."""
        n = 1000 + len(self.sites) + 1
        while f"BS-{n}" in self.sites or f"BS-{n}" in DEMO_SITE_IDS:
            n += 1
        return f"BS-{n}"

    def next_alert_id(self, demo: bool = False) -> str:
        if demo:
            self.demo_alert_counter += 1
            return f"ALT-D{self.demo_alert_counter:04d}"
        used = {a["id"] for a in self.alerts}
        self.alert_counter += 1
        while f"ALT-{self.alert_counter}" in used:  # never reuse a saved ID
            self.alert_counter += 1
        return f"ALT-{self.alert_counter}"


_store: DemoStore | None = None


def get_store() -> DemoStore:
    global _store
    if _store is None:
        _store = DemoStore(get_settings().demo_seed)
    return _store
