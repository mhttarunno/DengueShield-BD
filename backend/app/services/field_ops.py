"""Field operations: routing breeding sites to field teams, response deadlines, inspections
with proof of clearance, and response-performance metrics for a pilot.

The point of the platform is not the detection itself but how fast a reported site is
visited and cleared. This module tracks that:

* every open site is assigned to the field team for its location (automatically for new
  citizen reports) with a deadline set by its risk level;
* an inspection records what the officer found (containers checked/positive, premises
  checked/positive), the outcome, and proof of clearance (a photo, or a written reason);
* performance metrics (time to first visit, time to clearance, share within deadline,
  standard entomological indices) are computed per location so a pilot ward can be
  compared with the rest.

Historical tasks before the current records are simulated deterministically when demo data
is on. They are marked ``demo``, rebuilt on every start and never saved; assignments of demo
sites are not saved either.
"""

from datetime import datetime, timedelta
from statistics import median

from app.config import get_settings
from app.mock_data.teams import CITIZEN_MAX_HOURS, FOLLOW_UP_HOURS, RESPONSE_SLA_HOURS, TEAM_BY_ID, TEAM_BY_LOCATION, TEAMS
from app.services import breeding_sites, uploads
from app.services.devices import NotFoundError
from app.services.store import SEASONALITY, get_store, is_demo
from app.utils.helpers import stable_random, utcnow

OPEN_STATUSES = {"active", "under_inspection", "follow_up"}
RESPONSE_ACTIONS = {"inspected", "verify", "reject", "cleaned", "resolved", "follow_up", "field_inspection"}
CLEAR_ACTIONS = {"cleaned", "resolved", "reject"}
OUTCOMES = ("source_removed", "larvae_treated", "no_breeding_found", "needs_follow_up")
CLEARING_OUTCOMES = {"source_removed", "larvae_treated"}
MIN_PROOF_NOTE = 15
HISTORY_DAYS = 180


class FieldOpsError(ValueError):
    pass


# ------------------------------------------------------------------ state
def _state() -> dict:
    """Field-ops state lives on the demo store and is rebuilt whenever the store is reset."""
    store = get_store()
    st = getattr(store, "field_ops", None)
    if st is None or st["seeded_for"] != store.started_at:
        st = {"seeded_for": store.started_at, "assignments": {}, "history": None}
        store.field_ops = st
    if st.get("history") is None:
        st["history"] = _simulate_history(store, utcnow())
    _sync_assignments(st)
    return st


def _is_open(site: dict) -> bool:
    return site["status"] in OPEN_STATUSES and site.get("verification_status") != "rejected"


def _team_for(location_id: str) -> dict:
    return TEAM_BY_LOCATION.get(location_id) or TEAMS[0]


def _sync_assignments(st: dict) -> None:
    """Route every open site that has no assignment to its location's team (auto-routing)."""
    store = get_store()
    for site in store.sites.values():
        if not _is_open(site) or site["id"] in st["assignments"]:
            continue
        team = _team_for(site["location_id"])
        level = breeding_sites.site_risk(site)["level"]
        visits = [h["timestamp"] for h in site["history"] if h["action"] in RESPONSE_ACTIONS]
        if visits:
            # Already visited but still open: the next visit is a follow-up.
            start = max(visits)
            sla = FOLLOW_UP_HOURS
        else:
            start = site["first_detected"]
            sla = RESPONSE_SLA_HOURS[level]
            if site.get("source") == "citizen_report":
                sla = min(sla, CITIZEN_MAX_HOURS)
        officers = team["officers"]
        st["assignments"][site["id"]] = {
            "team_id": team["id"], "assignee": officers[stable_random(site["id"]).randrange(len(officers))],
            "assigned_at": start, "due_at": start + timedelta(hours=sla), "sla_hours": sla, "auto": True,
        }


# ------------------------------------------------------------------ simulated history
def _simulate_history(store, now: datetime | None = None) -> list[dict]:
    """Demo field tasks over the past six months, so performance metrics have a baseline (none when demo data is off)."""
    if not get_settings().demo_data:
        return []
    now = now or store.started_at
    tasks: list[dict] = []
    n = 0
    for loc in store.locations():
        team = _team_for(loc["id"])
        rng = stable_random(store.seed, "field-history", loc["id"])
        # Each team has its own typical response speed (hours to first visit).
        typical_response = 10 + 50 * stable_random(store.seed, "team-speed", team["id"]).random()
        for day in range(HISTORY_DAYS, 3, -1):
            when = now - timedelta(days=day)
            expected = (0.12 + 0.55 * loc["risk_bias"]) * SEASONALITY[when.month]
            count = int(expected) + (1 if rng.random() < expected - int(expected) else 0)
            for _ in range(count):
                n += 1
                source = rng.choices(["citizen_report", "iot_detected", "ai_detected", "manual"], [0.45, 0.25, 0.1, 0.2])[0]
                level = rng.choices(["critical", "high", "moderate", "low"],
                                    [0.1 + 0.2 * loc["risk_bias"], 0.3, 0.35, 0.25 - 0.15 * loc["risk_bias"]])[0]
                reported = when.replace(hour=rng.randint(6, 21), minute=rng.randint(0, 59), second=0, microsecond=0)
                response_h = max(1.0, rng.lognormvariate(0, 0.6) * typical_response * (0.7 if level == "critical" else 1.0))
                outcome = rng.choices(list(OUTCOMES), [0.35, 0.3, 0.35 if source == "citizen_report" else 0.2, 0.1])[0]
                clear_h = response_h if outcome == "no_breeding_found" else None
                if outcome in CLEARING_OUTCOMES:
                    clear_h = response_h + rng.uniform(0, 6)
                elif outcome == "needs_follow_up":
                    clear_h = response_h + rng.uniform(48, 9 * 24)
                checked = rng.randint(2, 18)
                positive = 0 if outcome == "no_breeding_found" else rng.randint(1, max(1, checked // 3))
                premises = rng.randint(1, 6)
                tasks.append({
                    "id": f"FT-{n:05d}", "demo": True, "site_id": None, "location_id": loc["id"], "team_id": team["id"], "source": source,
                    "risk_level": level, "reported_at": reported,
                    "sla_hours": min(RESPONSE_SLA_HOURS[level], CITIZEN_MAX_HOURS) if source == "citizen_report" else RESPONSE_SLA_HOURS[level],
                    "first_response_at": reported + timedelta(hours=response_h),
                    "cleared_at": reported + timedelta(hours=clear_h) if clear_h is not None else None,
                    "outcome": outcome, "containers_checked": checked, "containers_positive": positive,
                    "premises_checked": premises, "premises_positive": min(premises, positive and rng.randint(1, premises)),
                    "photo_proof": outcome in CLEARING_OUTCOMES and rng.random() < 0.7,
                })
    return tasks


# ------------------------------------------------------------------ queue
def _task_from_site(site: dict, assignment: dict | None) -> dict:
    """Describe a current demo site as a field task (for the performance metrics)."""
    reported = site["first_detected"]
    hist = sorted(site["history"], key=lambda h: h["timestamp"])
    first_resp = next((h["timestamp"] for h in hist if h["action"] in RESPONSE_ACTIONS and h["timestamp"] >= reported), None)
    cleared = next((h["timestamp"] for h in hist if h["action"] in CLEAR_ACTIONS and h["timestamp"] >= reported), None)
    inspections = [h["inspection"] for h in hist if h.get("inspection")]
    last = inspections[-1] if inspections else None
    level = breeding_sites.site_risk(site)["level"]
    return {
        "id": site["id"], "demo": is_demo(site), "site_id": site["id"], "location_id": site["location_id"],
        "team_id": (assignment or {}).get("team_id") or _team_for(site["location_id"])["id"],
        "source": site.get("source", "manual"), "risk_level": level, "reported_at": reported,
        "sla_hours": (assignment or {}).get("sla_hours") or RESPONSE_SLA_HOURS[level],
        "first_response_at": first_resp, "cleared_at": cleared if not _is_open(site) else None,
        "outcome": last["outcome"] if last else None,
        "containers_checked": sum(i["containers_checked"] for i in inspections),
        "containers_positive": sum(i["containers_positive"] for i in inspections),
        "premises_checked": sum(i.get("premises_checked") or 0 for i in inspections),
        "premises_positive": sum(i.get("premises_positive") or 0 for i in inspections),
        "photo_proof": any(i.get("photo_url") for i in inspections),
        "has_inspection_record": bool(inspections),
    }


def _assignment_public(a: dict) -> dict:
    team = TEAM_BY_ID[a["team_id"]]
    return {"team_id": team["id"], "team_name": team["name"], "assignee": a.get("assignee"), "assigned_at": a["assigned_at"],
            "due_at": a["due_at"], "sla_hours": a["sla_hours"], "auto": a.get("auto", False)}


def teams() -> list[dict]:
    store = get_store()
    return [{"id": t["id"], "name": t["name"], "area": t["area"], "officers": t["officers"],
             "locations": [{"id": l, "name": store.location(l)["name"]} for l in t["locations"]]} for t in TEAMS]


def queue(team_id: str | None = None, area: str | None = None, due: str | None = None) -> dict:
    """Open sites with their team, officer and deadline; most urgent first."""
    st = _state()
    store = get_store()
    now = utcnow()
    items = []
    for site in store.sites.values():
        if not _is_open(site):
            continue
        a = st["assignments"][site["id"]]
        s = breeding_sites.serialize(site)
        hours_left = (a["due_at"] - now).total_seconds() / 3600
        items.append({
            "site_id": s["id"], "name": s["name"], "location_id": s["location_id"], "location_name": s["location_name"],
            "area": s["area"], "category": s["category"], "category_label": s["category_label"], "status": s["status"],
            "source": s["source"], "verification_status": s["verification_status"], "risk": s["risk"],
            "larvae_detected": s["larvae_detected"], "reported_at": s["first_detected"],
            "tracking_id": s["citizen"]["tracking_id"] if s["citizen"] else None, "demo": s["demo"],
            "assignment": _assignment_public(a), "hours_left": round(hours_left, 1), "overdue": hours_left < 0,
        })
    counts = {
        "open": len(items), "overdue": sum(1 for i in items if i["overdue"]),
        "due_24h": sum(1 for i in items if 0 <= i["hours_left"] <= 24),
        "citizen": sum(1 for i in items if i["source"] == "citizen_report"),
    }
    by_team: dict[str, dict] = {t["id"]: {"team_id": t["id"], "team_name": t["name"], "open": 0, "overdue": 0} for t in TEAMS}
    for i in items:
        row = by_team[i["assignment"]["team_id"]]
        row["open"] += 1
        row["overdue"] += i["overdue"]
    if team_id:
        items = [i for i in items if i["assignment"]["team_id"] == team_id]
    if area:
        items = [i for i in items if i["area"] == area]
    if due == "overdue":
        items = [i for i in items if i["overdue"]]
    elif due == "due_24h":
        items = [i for i in items if 0 <= i["hours_left"] <= 24]
    items.sort(key=lambda i: (not i["overdue"], i["hours_left"], -i["risk"]["score"]))
    return {"items": items, "total": len(items), "counts": counts, "by_team": [r for r in by_team.values() if r["open"]],
            "sla_policy": [{"risk_level": k, "hours": v} for k, v in RESPONSE_SLA_HOURS.items()], "follow_up_hours": FOLLOW_UP_HOURS,
            "citizen_max_hours": CITIZEN_MAX_HOURS}


def assign(site_id: str, team_id: str, assignee: str | None) -> dict:
    st = _state()
    site = breeding_sites._raw(site_id)
    if not _is_open(site):
        raise FieldOpsError(f"{site['id']} is closed; only open sites can be assigned.")
    team = TEAM_BY_ID.get(team_id)
    if not team:
        raise NotFoundError(f"Team {team_id} not found")
    assignee = (assignee or "").strip() or None
    if assignee and len(assignee) > 80:
        raise FieldOpsError("Officer name is too long.")
    a = st["assignments"][site["id"]]
    a.update({"team_id": team["id"], "assignee": assignee, "auto": False})
    who = f"{team['name']}" + (f" ({assignee})" if assignee else "")
    site["history"].append({"timestamp": utcnow(), "action": "assigned", "note": f"Assigned to {who}. Due {a['due_at']:%d %b %H:%M} UTC.", "by": "Health office"})
    return {**breeding_sites.get_site(site["id"]), "assignment": _assignment_public(a)}


def record_inspection(site_id: str, *, outcome: str, containers_checked: int, containers_positive: int,
                      premises_checked: int | None, premises_positive: int | None, note: str | None,
                      officer: str | None, photo: tuple[str, str | None, bytes] | None) -> dict:
    st = _state()
    site = breeding_sites._raw(site_id)
    if not _is_open(site):
        raise FieldOpsError(f"{site['id']} is already closed.")
    if outcome not in OUTCOMES:
        raise FieldOpsError(f"Outcome must be one of: {', '.join(OUTCOMES)}.")
    if not 0 <= containers_checked <= 500 or not 0 <= containers_positive <= containers_checked:
        raise FieldOpsError("Positive containers must be between 0 and the number of containers checked (max 500).")
    if (premises_checked is None) != (premises_positive is None):
        raise FieldOpsError("Give premises checked together with premises positive.")
    if premises_checked is not None:
        if not 0 <= premises_checked <= 200 or not 0 <= (premises_positive or 0) <= premises_checked:
            raise FieldOpsError("Positive premises must be between 0 and the number of premises checked (max 200).")
    if outcome == "no_breeding_found" and containers_positive:
        raise FieldOpsError("Containers with larvae were recorded, so the outcome cannot be 'no breeding found'.")
    note = (note or "").strip() or None
    if note and len(note) > 500:
        raise FieldOpsError("Note is too long (max 500 characters).")
    officer = (officer or "").strip()[:80] or None

    photo_url = None
    if photo is not None:
        photo_url = uploads.validate_and_store(*photo)["url"]  # raises UploadValidationError -> 400
    if outcome in CLEARING_OUTCOMES and not photo_url and len(note or "") < MIN_PROOF_NOTE:
        raise FieldOpsError(f"Proof of clearance is required: attach a photo, or explain in the note why there is none (at least {MIN_PROOF_NOTE} characters).")

    citizen_unverified = site.get("source") == "citizen_report" and site.get("verification_status") in ("pending", "under_review")
    action = {"source_removed": "resolved", "larvae_treated": "cleaned", "needs_follow_up": "follow_up"}.get(outcome)
    if outcome == "no_breeding_found":
        action = "reject" if citizen_unverified else "resolved"
    summary = f"Field inspection: {containers_checked} containers checked, {containers_positive} with larvae."
    breeding_sites.apply_action(site["id"], action, f"{summary} {note}" if note else summary)
    if outcome == "needs_follow_up":
        site["larvae_detected"] = containers_positive > 0
    entry = site["history"][-1]
    entry["by"] = officer or st["assignments"][site["id"]].get("assignee") or "Field officer"
    entry["inspection"] = {
        "outcome": outcome, "containers_checked": containers_checked, "containers_positive": containers_positive,
        "premises_checked": premises_checked, "premises_positive": premises_positive, "photo_url": photo_url,
    }
    a = st["assignments"][site["id"]]
    if outcome == "needs_follow_up":
        now = utcnow()
        a.update({"assigned_at": now, "due_at": now + timedelta(hours=FOLLOW_UP_HOURS), "sla_hours": FOLLOW_UP_HOURS})
    else:
        st["assignments"].pop(site["id"], None)
    return breeding_sites.get_site(site["id"])


# ------------------------------------------------------------------ performance
def _hours(a: datetime | None, b: datetime | None) -> float | None:
    return (b - a).total_seconds() / 3600 if a and b else None


def _metrics(tasks: list[dict], now: datetime) -> dict:
    resp = [h for t in tasks if (h := _hours(t["reported_at"], t["first_response_at"])) is not None]
    clear = [h for t in tasks if (h := _hours(t["reported_at"], t["cleared_at"])) is not None]
    judged = [t for t in tasks if t["first_response_at"] or t["reported_at"] + timedelta(hours=t["sla_hours"]) < now]
    on_time = sum(1 for t in judged if t["first_response_at"] and _hours(t["reported_at"], t["first_response_at"]) <= t["sla_hours"])
    cleared_by_officer = [t for t in tasks if t["outcome"] in CLEARING_OUTCOMES]
    inspected = [t for t in tasks if t["containers_checked"]]
    checked = sum(t["containers_checked"] for t in inspected)
    positive = sum(t["containers_positive"] for t in inspected)
    prem = sum(t["premises_checked"] or 0 for t in inspected)
    prem_pos = sum(t["premises_positive"] or 0 for t in inspected)
    open_tasks = [t for t in tasks if not t["cleared_at"]]

    def r(v: float | None, d: int = 1) -> float | None:
        return round(v, d) if v is not None else None

    return {
        "reports": len(tasks),
        "citizen_reports": sum(1 for t in tasks if t["source"] == "citizen_report"),
        "responded": len(resp),
        "cleared": len(clear),
        "open": len(open_tasks),
        "overdue": sum(1 for t in open_tasks if not t["first_response_at"] and t["reported_at"] + timedelta(hours=t["sla_hours"]) < now),
        "median_response_hours": r(median(resp)) if resp else None,
        "median_clear_hours": r(median(clear)) if clear else None,
        "within_sla_pct": r(100 * on_time / len(judged)) if judged else None,
        "photo_proof_pct": r(100 * sum(1 for t in cleared_by_officer if t["photo_proof"]) / len(cleared_by_officer)) if cleared_by_officer else None,
        "containers_checked": checked,
        "container_index": r(100 * positive / checked) if checked else None,
        "house_index": r(100 * prem_pos / prem) if prem else None,
        "breteau_index": r(100 * positive / prem) if prem else None,
    }


def _all_tasks(st: dict) -> list[dict]:
    store = get_store()
    current = [_task_from_site(s, st["assignments"].get(s["id"])) for s in store.sites.values()]
    return st["history"] + current


def performance(days: int = 90, pilot: str | None = None, area: str | None = None) -> dict:
    st = _state()
    store = get_store()
    now = utcnow()
    start = now - timedelta(days=days)
    tasks = [t for t in _all_tasks(st) if t["reported_at"] >= start]
    if area:
        tasks = [t for t in tasks if store.location(t["location_id"])["area"] == area]
    pilot_loc = store.location(pilot) if pilot and pilot in {l["id"] for l in store.locations()} else None

    by_location = []
    for loc in store.locations():
        lt = [t for t in tasks if t["location_id"] == loc["id"]]
        if not lt:
            continue
        team = _team_for(loc["id"])
        by_location.append({"location_id": loc["id"], "location_name": loc["name"], "area": loc["area"], "zone": loc["zone"],
                            "team_id": team["id"], "team_name": team["name"], "is_pilot": bool(pilot_loc and loc["id"] == pilot_loc["id"]),
                            "metrics": _metrics(lt, now)})
    by_location.sort(key=lambda r: (not r["is_pilot"], r["metrics"]["median_response_hours"] or 1e9))

    weekly = []
    week0 = (start - timedelta(days=start.weekday())).replace(hour=0, minute=0, second=0, microsecond=0)
    w = week0
    while w <= now:
        wt = [t for t in tasks if w <= t["reported_at"] < w + timedelta(days=7)]
        entry = {"week_start": w.date().isoformat(), "reports": len(wt)}
        for key, subset in (("all", wt), ("pilot", [t for t in wt if pilot_loc and t["location_id"] == pilot_loc["id"]])):
            m = _metrics(subset, now) if subset else None
            entry[f"{key}_median_response_hours"] = m["median_response_hours"] if m else None
            entry[f"{key}_within_sla_pct"] = m["within_sla_pct"] if m else None
        weekly.append(entry)
        w += timedelta(days=7)

    pilot_block = None
    if pilot_loc:
        pt = [t for t in tasks if t["location_id"] == pilot_loc["id"]]
        rest = [t for t in tasks if t["location_id"] != pilot_loc["id"]]
        pilot_block = {"location_id": pilot_loc["id"], "location_name": pilot_loc["name"], "area": pilot_loc["area"],
                       "team_name": _team_for(pilot_loc["id"])["name"], "metrics": _metrics(pt, now), "rest": _metrics(rest, now)}

    return {
        "generated_at": now, "period_days": days, "simulated": any(t.get("demo") for t in tasks),
        "real_tasks": sum(1 for t in tasks if not t.get("demo")), "demo_tasks": sum(1 for t in tasks if t.get("demo")),
        "overall": _metrics(tasks, now), "pilot": pilot_block, "by_location": by_location, "weekly": weekly,
        "sla_policy": [{"risk_level": k, "hours": v} for k, v in RESPONSE_SLA_HOURS.items()],
        "notes": [
            "Demo tasks (the simulated six-month history and the demo sites) are included so the page has data; their response times, "
            "outcomes and container counts are not real field data. Real sites and inspections are counted alongside them.",
            "Container Index = containers with larvae per 100 containers inspected. House Index = premises with larvae per 100 premises inspected. "
            "Breteau Index = containers with larvae per 100 premises inspected.",
            "Response deadlines are placeholder pilot targets; a partner health office would set the real ones.",
        ],
    }


CSV_COLUMNS = [
    ("location_id", "Location ID"), ("location_name", "Location"), ("area", "Area"), ("team_name", "Field team"), ("is_pilot", "Pilot"),
    ("reports", "Reports"), ("citizen_reports", "Citizen reports"), ("responded", "Visited"), ("cleared", "Closed"), ("open", "Open"),
    ("overdue", "Overdue"), ("median_response_hours", "Median hours to first visit"), ("median_clear_hours", "Median hours to close"),
    ("within_sla_pct", "% visited within deadline"), ("photo_proof_pct", "% clearances with photo"), ("containers_checked", "Containers checked"),
    ("container_index", "Container Index"), ("house_index", "House Index"), ("breteau_index", "Breteau Index"),
]


def performance_csv(days: int = 90, pilot: str | None = None, area: str | None = None) -> str:
    import csv
    import io

    rep = performance(days, pilot, area)
    buf = io.StringIO()
    writer = csv.writer(buf)
    mix = (f"{rep['real_tasks']} real and {rep['demo_tasks']} demo tasks - demo tasks are simulated, not real field records."
           if rep["demo_tasks"] else f"{rep['real_tasks']} real tasks.")
    writer.writerow([f"# DengueShield BD field response performance, last {days} days. {mix}"])
    writer.writerow([label for _, label in CSV_COLUMNS])
    rows = rep["by_location"] + [{"location_id": "ALL", "location_name": "All locations", "area": area or "All", "team_name": "", "is_pilot": "",
                                  "metrics": rep["overall"]}]
    for row in rows:
        flat = {**row, **row["metrics"]}
        writer.writerow(["" if flat.get(k) is None else ("yes" if flat.get(k) is True else "" if flat.get(k) is False else flat.get(k)) for k, _ in CSV_COLUMNS])
    return buf.getvalue()
