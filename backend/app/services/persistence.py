"""Saves the data store to PostgreSQL and loads it back when the backend starts.

The services keep working on the in-memory store (services/store.py); this module makes that
data permanent. Each part of the store is a table with one row per record (id + JSONB data),
so records can be browsed in the Supabase Table Editor:

    devices, breeding_sites, detections, alerts, analyses, citizen_reports,
    citizen_contacts, field_assignments, and app_state (counters and other settings)

When it saves:
- right after every request that changes data (POST, PUT, PATCH, DELETE), and
- every few seconds, for changes made while reading (for example simulated alerts), and
- when the backend shuts down.
Only rows that changed since the last save are written.

Only REAL records are saved. Demo records (``demo: True``: the demo devices, sites, detections,
alerts and field-task history, and anything derived from them) are rebuilt from the seed on every
start and are never written, so they cannot overwrite or delete real rows. On start the saved
real records are loaded first and the demo records are added around them; a demo record whose
ID is taken by a real record is left out. Uploaded image bytes are not saved here (they go to
Supabase Storage when it is configured).

Row Level Security is switched on for every table without any policies, so the public
(publishable/anon) key used by the website cannot read or change these tables through the
Supabase Data API. The backend connects as the database owner, which is not affected.
"""

import json
import logging
import re
import threading
from collections.abc import Callable
from datetime import date, datetime

from app import db
from app.services import alerts, field_ops, open_data
from app.services.store import DemoStore, get_store, is_demo

log = logging.getLogger("dengueshield.persistence")

META_ATTRS = ("started_at", "seed", "alert_counter", "detection_counter", "device_counter",
              "citizen_counter", "last_alert_generated")


# ------------------------------------------------------------------ encoding
# JSON has no date types, so dates are written as ISO strings and turned back into
# date/datetime objects when loaded (including dates used as dictionary keys).
_DATETIME = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?\+00:00$")
_DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
# Text that looks like a date (for example a note that is just "2026-12-01") is written with this
# prefix so it is loaded back as text, not as a date.
_TEXT = "~"


def _enc_str(v: str) -> str:
    return _TEXT + v if v.startswith(_TEXT) or _DATETIME.match(v) or _DATE.match(v) else v


def _enc(v):
    if isinstance(v, (datetime, date)):
        return v.isoformat()
    if isinstance(v, str):
        return _enc_str(v)
    if isinstance(v, dict):
        return {(k.isoformat() if isinstance(k, (datetime, date)) else _enc_str(k) if isinstance(k, str) else k): _enc(x)
                for k, x in v.items()}
    if isinstance(v, (list, tuple)):
        return [_enc(x) for x in v]
    return v


def _dec(v):
    if isinstance(v, str):
        if v.startswith(_TEXT):
            return v[len(_TEXT):]
        if _DATETIME.match(v):
            return datetime.fromisoformat(v)
        if _DATE.match(v):
            return date.fromisoformat(v)
        return v
    if isinstance(v, dict):
        return {_dec(k): _dec(x) for k, x in v.items()}
    if isinstance(v, list):
        return [_dec(x) for x in v]
    return v


def _dumps(v) -> str:
    return json.dumps(_enc(v), sort_keys=True, ensure_ascii=False, allow_nan=False)


# ------------------------------------------------------------------ tables
def _by_id(items: list[dict]) -> dict[str, dict]:
    return {i["id"]: i for i in items}


def _real(rows: dict[str, dict]) -> dict[str, dict]:
    """Leave out demo records: they are never saved."""
    return {k: v for k, v in rows.items() if not is_demo(v)}


def _real_site(store: DemoStore, site_id: str) -> bool:
    return not is_demo(store.sites.get(site_id))


def _meta(store: DemoStore) -> dict:
    return {a: getattr(store, a) for a in META_ATTRS if hasattr(store, a)}


def _app_state(store: DemoStore) -> dict:
    fo = store.field_ops
    od = store.open_data
    return {
        "meta": _meta(store),
        # Assignments are their own table; the simulated task history is demo data and is rebuilt.
        "field_ops": {k: v for k, v in fo.items() if k not in ("assignments", "history")},
        # Simulated open data is recreated from the seed; only imported data is saved.
        "open_data": {k: v for k, v in od.items() if k != "simulated"},
    }


# table name -> function returning {row id: value} from the store
TABLES: dict[str, Callable[[DemoStore], dict]] = {
    "app_state": _app_state,
    "devices": lambda s: _real(s.devices),
    "breeding_sites": lambda s: _real(s.sites),
    "detections": lambda s: _real(_by_id(s.detections)),
    "alerts": lambda s: _real(_by_id(s.alerts)),
    "analyses": lambda s: _real(s.analyses),
    "citizen_reports": lambda s: {k: {"site_id": v} for k, v in s.citizen_reports.items() if _real_site(s, v)},
    "citizen_contacts": lambda s: {k: v for k, v in s.citizen_contacts.items() if _real_site(s, s.citizen_reports.get(k, ""))},
    "field_assignments": lambda s: {k: v for k, v in s.field_ops["assignments"].items() if _real_site(s, k)},
}


def _restore(store: DemoStore, rows: dict[str, dict[str, object]]) -> None:
    """Load the saved real records, then add the demo records around them."""
    state = rows["app_state"]
    for k, v in state["meta"].items():
        setattr(store, k, v)
    store.devices = _real(rows["devices"])
    store.sites = _real(rows["breeding_sites"])
    store.detections = sorted(_real(rows["detections"]).values(), key=lambda d: (d["timestamp"], d["id"]), reverse=True)
    store.alerts = sorted(_real(rows["alerts"]).values(), key=lambda a: (a["created_at"], a["id"]), reverse=True)
    store.analyses = _real(rows["analyses"])
    store.citizen_reports = {k: v["site_id"] for k, v in rows["citizen_reports"].items()}
    store.citizen_contacts = rows["citizen_contacts"]
    fo = {k: v for k, v in state["field_ops"].items() if k != "history"}
    store.field_ops = {**fo, "history": None, "assignments": rows["field_assignments"]}
    store.open_data = {**state["open_data"], "simulated": open_data._simulate(store.seed)}
    store.add_demo_records()  # skips any ID already used by a real record


def _materialize() -> None:
    """Create the parts of the store that services otherwise build on first use, so they get saved."""
    store = get_store()
    if not getattr(store, "demo_alerts_seeded", False):
        alerts.ensure_alerts()
    field_ops._state()
    open_data._state()


# ------------------------------------------------------------------ database
_lock = threading.Lock()
_conn = None
_saved: dict[str, dict[str, str]] = {}  # table -> row id -> JSON text last written


def enabled() -> bool:
    return db.database_url() is not None


def _connection():
    global _conn
    if _conn is None or _conn.closed or _conn.broken:
        _conn = db.connect()
    return _conn


def _ensure_schema(conn) -> None:
    with conn.transaction(), conn.cursor() as cur:
        for t in TABLES:
            cur.execute(f"create table if not exists {t} (id text primary key, data jsonb not null, "
                        f"updated_at timestamptz not null default now())")
            cur.execute(f"alter table {t} enable row level security")


def _snapshot() -> dict[str, dict[str, str]]:
    store = get_store()
    return {t: {str(k): _dumps(v) for k, v in rows(store).items()} for t, rows in TABLES.items()}


def save() -> int:
    """Write rows that changed since the last save. Returns the number of rows written or deleted."""
    global _saved
    if not enabled():
        return 0
    with _lock:
        _materialize()
        snap = _snapshot()
        conn = _connection()
        n = 0
        with conn.transaction(), conn.cursor() as cur:
            for t, rows in snap.items():
                old = _saved.get(t, {})
                changed = [(k, v) for k, v in rows.items() if old.get(k) != v]
                gone = [k for k in old if k not in rows]
                if changed:
                    cur.executemany(f"insert into {t} (id, data) values (%s, %s::jsonb) on conflict (id) "
                                    f"do update set data = excluded.data, updated_at = now()", changed)
                if gone:
                    cur.execute(f"delete from {t} where id = any(%s)", (gone,))
                n += len(changed) + len(gone)
        _saved = snap
        return n


def save_safely() -> None:
    """save() for background use: logs problems instead of raising."""
    try:
        n = save()
        if n:
            log.info("Saved %d changed rows to the database.", n)
    except RuntimeError as e:
        # The store changed while it was being read (a request was running); the next save catches up.
        log.debug("Save skipped: %s", e)
    except Exception:
        log.exception("Saving to the database failed; will retry.")
        global _conn
        _conn = None


def load_or_seed() -> str:
    """Load saved data into the store, or save the starting data if the database is empty."""
    global _saved
    with _lock:
        conn = _connection()
        _ensure_schema(conn)
        with conn.cursor() as cur:
            cur.execute("select 1 from app_state where id = 'meta'")
            empty = cur.fetchone() is None
            if not empty:
                rows: dict[str, dict] = {}
                for t in TABLES:
                    cur.execute(f"select id, data::text from {t}")
                    rows[t] = {i: _dec(json.loads(d)) for i, d in cur.fetchall()}
        conn.commit()
        if not empty:
            _restore(get_store(), rows)
            _saved = _snapshot()
            return "loaded"
    save()
    return "seeded"
