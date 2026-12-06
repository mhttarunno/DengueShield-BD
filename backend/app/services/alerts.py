"""Alert generation and notification center.

Real alerts are raised by real events (for example a citizen report) and are saved.
Demo alerts (``demo: True``, never saved) are derived from the demo sites and devices, and,
when demo data is on, a new demo alert is simulated periodically so the UI shows live
notifications. A future implementation would raise alerts from real ingestion pipelines.
"""

from datetime import timedelta

from app.config import get_settings
from app.mock_data.species import SPECIES
from app.services.devices import NotFoundError
from app.services.risk import score_site
from app.services.sensors import build_reading
from app.services.store import get_store, is_demo
from app.utils.helpers import stable_random, utcnow

RISK_TO_SEVERITY = {"critical": "critical", "high": "high", "moderate": "moderate", "low": "low"}


MAX_DEMO_ALERTS = 200


def _alert(store, *, type_, title, description, location_id, severity, action, created_at, device_id=None, site_id=None, read=False,
           demo=False):
    loc = store.location(location_id)
    # An alert about a demo site or device is itself a demo alert.
    demo = bool(demo or is_demo(store.sites.get(site_id)) or is_demo(store.devices.get(device_id)))
    return {
        "id": store.next_alert_id(demo=demo), "demo": demo, "type": type_, "title": title, "description": description,
        "location_id": loc["id"], "location_name": loc["name"], "area": loc["area"], "device_id": device_id,
        "site_id": site_id, "severity": severity, "recommended_action": action, "created_at": created_at, "read": read,
    }


def _trim(store) -> None:
    """Keep the newest demo alerts only. Real alerts are never dropped."""
    demo = [a for a in store.alerts if is_demo(a)]
    if len(demo) > MAX_DEMO_ALERTS:
        drop = {id(a) for a in demo[MAX_DEMO_ALERTS:]}
        store.alerts = [a for a in store.alerts if id(a) not in drop]


def _seed(store) -> None:
    """Build the demo alerts from the demo sites and devices, next to the real alerts."""
    now = utcnow()
    rng = stable_random(store.seed, "alerts")
    alerts = []
    for s in (s for s in store.sites.values() if is_demo(s)):
        risk = score_site(s, store.nearby_detection_count(s["location_id"], demo=True))
        age = now - timedelta(hours=rng.randint(1, 72))
        if s["larvae_detected"] and s["status"] not in ("cleaned", "resolved"):
            sp = SPECIES[s["species"]]["name"] if s["species"] else "unidentified"
            alerts.append(_alert(store, type_="larvae_detected", title=f"Larvae detected at {s['name']}",
                                 description=f"About {s['larva_count']} larvae ({sp}) detected in {s['category'].replace('_', ' ')}. Risk score {risk['score']}.",
                                 location_id=s["location_id"], severity=RISK_TO_SEVERITY[risk["level"]],
                                 action="Empty and scrub the container, then re-inspect within 3 days.",
                                 created_at=age, device_id=s["device_id"], site_id=s["id"], read=rng.random() < 0.35))
        if s["status"] == "follow_up":
            alerts.append(_alert(store, type_="follow_up", title=f"Follow-up inspection due: {s['id']}",
                                 description=f"{s['name']} was flagged for re-inspection.", location_id=s["location_id"],
                                 severity="moderate", action="Schedule a field visit and update the site status.",
                                 created_at=now - timedelta(hours=rng.randint(2, 30)), device_id=s["device_id"], site_id=s["id"]))
        if s["species"] == "aedes_albopictus":
            alerts.append(_alert(store, type_="new_species", title="Aedes albopictus identified",
                                 description=f"Asian tiger mosquito identified at {s['name']}. This is a secondary dengue vector.",
                                 location_id=s["location_id"], severity="low", action="Remove natural containers such as coconut shells and tree holes nearby.",
                                 created_at=now - timedelta(hours=rng.randint(4, 90)), device_id=s["device_id"], site_id=s["id"], read=True))
        if s["first_days_ago"] <= 2:
            alerts.append(_alert(store, type_="breeding_site", title=f"New potential breeding site: {s['name']}",
                                 description=f"A {s['category'].replace('_', ' ')} holding water was registered.",
                                 location_id=s["location_id"], severity="moderate", action="Inspect and remove standing water.",
                                 created_at=s["first_detected"], device_id=s["device_id"], site_id=s["id"]))
    for d in (d for d in store.devices.values() if is_demo(d)):
        if d["status"] == "offline":
            alerts.append(_alert(store, type_="device_disconnected", title=f"{d['name']} disconnected",
                                 description=f"No data received since going offline. Battery was at {d['battery']}%.",
                                 location_id=d["location_id"], severity="high", action="Check power supply and network coverage on site.",
                                 created_at=d["offline_since"], device_id=d["id"]))
        elif d["status"] == "maintenance":
            alerts.append(_alert(store, type_="critical_reading", title=f"{d['name']} in maintenance mode",
                                 description="Sensors are due for calibration; readings may be inaccurate.", location_id=d["location_id"],
                                 severity="info", action="Calibrate pH and turbidity probes.", created_at=now - timedelta(hours=5), device_id=d["id"], read=True))
        else:
            for key in ("turbidity", "ph", "stagnation"):
                if key in d["sensors"]:
                    r = build_reading(d, key)
                    if r["status"] == "critical":
                        alerts.append(_alert(store, type_="abnormal_water" if key != "stagnation" else "high_risk_conditions",
                                             title=f"Abnormal {r['label'].lower()} at {d['name']}",
                                             description=f"{r['label']} reading of {r['value']} {r['unit']} is outside the expected range.",
                                             location_id=d["location_id"], severity="high" if key == "stagnation" else "moderate",
                                             action="Inspect the water source; empty or cover it if it is not needed.",
                                             created_at=now - timedelta(minutes=rng.randint(10, 600)), device_id=d["id"]))
    if get_settings().demo_data:  # a fixed demo alert; not shown when starting without demo data
        alerts.append(_alert(store, type_="high_risk_conditions", title="Heavy rainfall in Chattogram",
                             description="Simulated rainfall above 20 mm may refill containers across Agrabad and Halishahar.",
                             location_id="LOC-CTG-AGR", severity="high", action="Run a community container check within 48 hours.",
                             created_at=now - timedelta(hours=6), device_id="DSB-CTG-001", demo=True))
    for a in alerts:
        a["demo"] = True  # derived from demo records only
    real = [a for a in store.alerts if not is_demo(a)]
    store.alerts = sorted(real + alerts, key=lambda a: a["created_at"], reverse=True)
    store.demo_alerts_seeded = True


SIMULATED_TEMPLATES = [
    ("larvae_detected", "high", "Camera detected larvae", "Vision model placeholder flagged wriggling larvae in a monitored container.", "Empty and scrub the container today."),
    ("critical_reading", "moderate", "Water temperature rising", "Water temperature entered the range that speeds up larval development.", "Shade or cover the container if possible."),
    ("abnormal_water", "moderate", "Turbidity spike", "A sudden increase in turbidity was recorded.", "Check for debris or organic matter entering the water."),
    ("high_risk_conditions", "high", "Standing water for over 7 days", "Water level has not changed for more than a week.", "Empty the container to break the mosquito life cycle."),
    ("breeding_site", "moderate", "Possible container detected", "A water-holding object was detected near the device.", "Inspect and remove or cover the object."),
]


def _maybe_generate(store) -> None:
    interval = get_settings().alert_simulation_interval
    if interval <= 0 or not get_settings().demo_data:
        return
    now = utcnow()
    if (now - store.last_alert_generated).total_seconds() < interval:
        return
    store.last_alert_generated = now
    online = [d for d in store.devices.values() if d["status"] == "online" and is_demo(d)]
    if not online:
        return
    rng = stable_random(now.isoformat())
    d = rng.choice(online)
    type_, sev, title, desc, action = rng.choice(SIMULATED_TEMPLATES)
    loc = store.location(d["location_id"])
    store.alerts.insert(0, _alert(store, type_=type_, title=f"{title} - {loc['zone']}", description=f"{desc} (Device {d['id']}, simulated)",
                                  location_id=d["location_id"], severity=sev, action=action, created_at=now, device_id=d["id"], demo=True))
    _trim(store)


def ensure_alerts() -> list[dict]:
    store = get_store()
    if not getattr(store, "demo_alerts_seeded", False):
        _seed(store)
    _maybe_generate(store)
    return store.alerts


def raise_alert(*, type_: str, title: str, description: str, location_id: str, severity: str, action: str,
                site_id: str | None = None, device_id: str | None = None) -> dict:
    """Create a new unread alert immediately (used by event-driven workflows such as citizen reports)."""
    store = get_store()
    ensure_alerts()
    alert = _alert(store, type_=type_, title=title, description=description, location_id=location_id, severity=severity,
                   action=action, created_at=utcnow(), device_id=device_id, site_id=site_id)
    store.alerts.insert(0, alert)
    _trim(store)
    return alert


def list_alerts(severity: str | None = None, type_: str | None = None, read: bool | None = None,
                area: str | None = None, q: str | None = None, limit: int = 100) -> dict:
    alerts = ensure_alerts()
    items = [a for a in alerts
             if (not severity or a["severity"] == severity)
             and (not type_ or a["type"] == type_)
             and (read is None or a["read"] == read)
             and (not area or a["area"] == area)
             and (not q or q.lower() in f"{a['title']} {a['description']} {a['location_name']} {a['device_id']}".lower())]
    by_sev: dict[str, int] = {}
    for a in alerts:
        if not a["read"]:
            by_sev[a["severity"]] = by_sev.get(a["severity"], 0) + 1
    return {"items": items[:limit], "total": len(items), "unread": sum(1 for a in alerts if not a["read"]), "by_severity": by_sev}


def set_read(alert_id: str, read: bool = True) -> dict:
    for a in ensure_alerts():
        if a["id"] == alert_id:
            a["read"] = read
            return a
    raise NotFoundError(f"Alert {alert_id} not found")


def mark_all_read() -> int:
    n = 0
    for a in ensure_alerts():
        if not a["read"]:
            a["read"] = True
            n += 1
    return n
