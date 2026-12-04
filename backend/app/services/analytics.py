"""Environmental analytics aggregation over the demo data."""

from collections import Counter
from datetime import timedelta

from app.mock_data.locations import AREAS
from app.mock_data.species import SPECIES
from app.services.breeding_sites import list_sites
from app.services.devices import get_device_detail
from app.services.risk import FACTORS
from app.services.sensors import daily_average
from app.services.store import get_store
from app.utils.helpers import utcnow


def overview(days: int = 30, area: str | None = None) -> dict:
    store = get_store()
    now = utcnow()
    start = now - timedelta(days=days)
    det = [d for d in store.detections if d["timestamp"] >= start and (not area or d["area"] == area)]
    devices = [d for d in store.devices.values() if not area or store.location(d["location_id"])["area"] == area]

    # Daily larvae trend
    step = 1 if days <= 31 else 7
    larvae_trend = []
    for i in range(days, -1, -step):
        day = (now - timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
        nxt = day + timedelta(days=step)
        bucket = [d for d in det if day <= d["timestamp"] < nxt]
        larvae_trend.append({
            "date": day.date().isoformat(),
            "detections": sum(1 for d in bucket if d["larvae_detected"]),
            "larvae": sum(d["larva_count"] for d in bucket),
            "inspections": len(bucket),
        })

    species = Counter(d["species"] for d in det if d["species"])
    species_distribution = [{"key": k, "name": SPECIES[k]["name"], "count": v, "dengue_vector": SPECIES[k]["dengue_vector"]}
                            for k, v in species.most_common()]

    sources = Counter(d["container"] for d in det if d["larvae_detected"])
    source_distribution = [{"name": k, "count": v} for k, v in sources.most_common()]

    # Environmental daily averages across active water/air devices
    env_devices = [d for d in devices if d["status"] != "offline"]
    env_step = max(1, days // 30)
    environment_trend = []
    for i in range(days, -1, -env_step):
        day = (now - timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
        row = {"date": day.date().isoformat()}
        for key in ("air_temp", "humidity", "ph", "turbidity", "rainfall"):
            vals = [daily_average(d, key, day, samples=4) for d in env_devices if key in d["sensors"]]
            row[key] = round(sum(vals) / len(vals), 2) if vals else None
        environment_trend.append(row)

    sites = list_sites(area=area)
    risk_distribution = [{"level": k, "count": v} for k, v in sites["by_risk"].items()]

    device_activity = []
    for d in devices:
        detail = get_device_detail(d["id"])
        device_activity.append({"device_id": d["id"], "name": d["name"], "uptime": detail["uptime_pct"],
                                "detections": sum(1 for x in det if x["device_id"] == d["id"]), "status": d["status"]})

    loc_counter = Counter((d["location_name"], d["area"]) for d in det if d["larvae_detected"])
    location_detections = [{"location": k[0], "area": k[1], "count": v} for k, v in loc_counter.most_common(10)]

    monthly = []
    for m in range(5, -1, -1):
        y, mo = now.year, now.month - m
        while mo <= 0:
            mo, y = mo + 12, y - 1
        ref = now.replace(year=y, month=mo, day=1)
        bucket = [d for d in store.detections if d["timestamp"].year == ref.year and d["timestamp"].month == ref.month
                  and (not area or d["area"] == area)]
        monthly.append({"month": ref.strftime("%b %Y"), "inspections": len(bucket),
                        "larvae": sum(1 for d in bucket if d["larvae_detected"]),
                        "aedes": sum(1 for d in bucket if d["species"] in ("aedes_aegypti", "aedes_albopictus"))})

    area_comparison = []
    for a in ([area] if area else AREAS):
        ds = [d for d in store.devices.values() if store.location(d["location_id"])["area"] == a and d["status"] != "offline"]
        today = now.replace(hour=0, minute=0, second=0, microsecond=0)
        row = {"area": a}
        for key in ("air_temp", "humidity", "ph", "stagnation"):
            vals = [daily_average(d, key, today, 4) for d in ds if key in d["sensors"]]
            row[key] = round(sum(vals) / len(vals), 1) if vals else None
        row["detections"] = sum(1 for d in det if d["area"] == a and d["larvae_detected"])
        area_comparison.append(row)

    return {
        "days": days, "area": area, "simulated": True, "larvae_trend": larvae_trend,
        "species_distribution": species_distribution, "source_distribution": source_distribution,
        "environment_trend": environment_trend, "risk_distribution": risk_distribution,
        "device_activity": device_activity, "location_detections": location_detections, "monthly": monthly,
        "area_comparison": area_comparison,
        "totals": {
            "inspections": len(det), "larvae_detections": sum(1 for d in det if d["larvae_detected"]),
            "larvae_counted": sum(d["larva_count"] for d in det),
            "aedes_detections": sum(1 for d in det if d["species"] in ("aedes_aegypti", "aedes_albopictus")),
        },
    }


def risk_model() -> list[dict]:
    return [{"key": f["key"], "label": f["label"], "weight": f["weight"], "description": f["description"]} for f in FACTORS]
