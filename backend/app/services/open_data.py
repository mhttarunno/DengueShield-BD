"""Open data context: daily rainfall (BMD) and reported dengue cases (DGHS) per area.

Neither agency offers a stable public API, so the platform takes their published numbers
as CSV (date, area, value). Until a file is imported, each area shows a clearly-labelled
simulated series. Imported values replace simulated ones for the same date and area and
are kept in memory until the backend restarts or the import is cleared.

The lag analysis correlates weekly rainfall with weekly cases some weeks later. Dengue
cases usually rise a few weeks after heavy rain; on simulated data the lag is built into
the generator, so the analysis only means something once real data is imported.
"""

import csv
import io
import math
from datetime import date, timedelta

from app.mock_data.locations import AREAS
from app.services.store import SEASONALITY, get_store
from app.utils.helpers import stable_random, utcnow

DATASETS = {
    "rainfall": {
        "label": "Daily rainfall", "unit": "mm", "publisher": "Bangladesh Meteorological Department (BMD)",
        "url": "https://www.bmd.gov.bd", "max_value": 1000,
        "how": "Download daily rainfall per station or district from BMD and save it as date, area, value (mm).",
    },
    "cases": {
        "label": "Reported dengue cases", "unit": "cases", "publisher": "Directorate General of Health Services (DGHS)",
        "url": "https://dghs.gov.bd", "max_value": 100000,
        "how": "Copy daily new hospitalised dengue cases per district from the DGHS dengue press releases or dashboard as date, area, value.",
    },
}
HISTORY_DAYS = 180
MAX_ROWS = 20000
MAX_BYTES = 2 * 1024 * 1024
SIM_LAG_DAYS = 21
AREA_SCALE = {"Dhaka": 1.0, "Chattogram": 0.45, "Gazipur": 0.3, "Narayanganj": 0.25, "Savar": 0.15, "Cumilla": 0.12}


class OpenDataError(ValueError):
    pass


def _today() -> date:
    return utcnow().date()


def _state() -> dict:
    store = get_store()
    st = getattr(store, "open_data", None)
    if st is None or st["seeded_for"] != store.started_at:
        st = {"seeded_for": store.started_at, "simulated": _simulate(store.seed),
              "imported": {k: {} for k in DATASETS}, "imports": {k: None for k in DATASETS}}
        store.open_data = st
    return st


def _simulate(seed: int) -> dict:
    today = _today()
    days = [today - timedelta(days=i) for i in range(HISTORY_DAYS + SIM_LAG_DAYS, -1, -1)]
    out: dict[str, dict] = {"rainfall": {}, "cases": {}}
    for area in AREAS:
        rng = stable_random(seed, "open-data", area)
        rain: dict[date, float] = {}
        for d in days:
            season = SEASONALITY[d.month]
            wet = rng.random() < 0.15 + 0.6 * season
            rain[d] = round(rng.expovariate(1 / (4 + 26 * season)), 1) if wet else 0.0
        cases: dict[date, float] = {}
        scale = AREA_SCALE.get(area, 0.1)
        for d in days:
            window = [rain.get(d - timedelta(days=SIM_LAG_DAYS + k), 0.0) for k in range(14)]
            expected = scale * (2 + 0.9 * sum(window) / 14 * (0.4 + SEASONALITY[d.month]))
            cases[d] = float(max(0, round(rng.gauss(expected, math.sqrt(expected + 1)))))
        out["rainfall"][area] = rain
        out["cases"][area] = cases
    return out


def _value(st: dict, dataset: str, area: str, d: date) -> tuple[float | None, bool]:
    imp = st["imported"][dataset].get(area, {})
    if d in imp:
        return imp[d], True
    return st["simulated"][dataset].get(area, {}).get(d), False


def sources() -> list[dict]:
    st = _state()
    out = []
    for key, meta in DATASETS.items():
        imp = st["imports"][key]
        rows = sum(len(v) for v in st["imported"][key].values())
        out.append({"key": key, **{k: meta[k] for k in ("label", "unit", "publisher", "url", "how")},
                    "status": "imported" if rows else "simulated", "rows": rows,
                    "areas": sorted(a for a, v in st["imported"][key].items() if v),
                    "last_import": imp})
    return out


def _pearson(xs: list[float], ys: list[float]) -> float | None:
    n = len(xs)
    if n < 6:
        return None
    mx, my = sum(xs) / n, sum(ys) / n
    sx = math.sqrt(sum((x - mx) ** 2 for x in xs))
    sy = math.sqrt(sum((y - my) ** 2 for y in ys))
    if sx == 0 or sy == 0:
        return None
    return sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / (sx * sy)


def series(area: str = "Dhaka", days: int = 90) -> dict:
    if area not in AREAS:
        raise OpenDataError(f"Unknown area {area}. Use one of: {', '.join(AREAS)}.")
    st = _state()
    today = _today()
    daily = []
    for i in range(days - 1, -1, -1):
        d = today - timedelta(days=i)
        rain, rain_imp = _value(st, "rainfall", area, d)
        cases, cases_imp = _value(st, "cases", area, d)
        daily.append({"date": d.isoformat(), "rainfall_mm": rain, "cases": cases, "rainfall_imported": rain_imp, "cases_imported": cases_imp})

    # Weekly totals over the whole stored history, for the lag analysis.
    weeks = []
    for w in range(HISTORY_DAYS // 7 - 1, -1, -1):
        end = today - timedelta(days=7 * w)
        span = [end - timedelta(days=k) for k in range(7)]
        r = [_value(st, "rainfall", area, d)[0] for d in span]
        c = [_value(st, "cases", area, d)[0] for d in span]
        weeks.append({"week_end": end.isoformat(),
                      "rainfall_mm": round(sum(v for v in r if v is not None), 1) if any(v is not None for v in r) else None,
                      "cases": sum(v for v in c if v is not None) if any(v is not None for v in c) else None})
    lags = []
    for lag in range(0, 9):
        pairs = [(weeks[i]["rainfall_mm"], weeks[i + lag]["cases"]) for i in range(len(weeks) - lag)
                 if weeks[i]["rainfall_mm"] is not None and weeks[i + lag]["cases"] is not None]
        corr = _pearson([p[0] for p in pairs], [p[1] for p in pairs])
        lags.append({"lag_weeks": lag, "correlation": round(corr, 2) if corr is not None else None, "weeks_used": len(pairs)})
    best = max((l for l in lags if l["correlation"] is not None), key=lambda l: l["correlation"], default=None)

    def total(key: str, start: int, end: int) -> float | None:
        vals = [p[key] for p in daily[len(daily) - start: len(daily) - end or None] if p[key] is not None]
        return round(sum(vals), 1) if vals else None

    rain_14 = total("rainfall_mm", 14, 0)
    cases_7 = total("cases", 7, 0)
    cases_prev = total("cases", 14, 7)
    any_imported = any(p["rainfall_imported"] or p["cases_imported"] for p in daily)
    return {
        "area": area, "days": days, "daily": daily, "weekly": weeks[-(days // 7 + 1):],
        "lag_analysis": lags, "best_lag": best,
        "summary": {
            "rainfall_last_14d_mm": rain_14, "cases_last_7d": cases_7, "cases_prev_7d": cases_prev,
            "cases_change_pct": round(100 * (cases_7 - cases_prev) / cases_prev, 1) if cases_7 is not None and cases_prev else None,
        },
        "data_status": "imported" if all(p["rainfall_imported"] and p["cases_imported"] for p in daily) else "mixed" if any_imported else "simulated",
        "notes": [
            "Simulated values are generated for the demo; dengue cases in the simulation are derived from rainfall about three weeks earlier, "
            "so the lag analysis on simulated data only shows that the method works.",
            "Correlation is not causation, and reported cases depend on testing and hospital reporting. Use this as context, not as a forecast.",
        ],
        "areas": AREAS,
    }


def template(dataset: str) -> str:
    if dataset not in DATASETS:
        raise OpenDataError(f"Dataset must be one of: {', '.join(DATASETS)}.")
    today = _today()
    rows = ["date,area,value"]
    example = {"rainfall": ["12.4", "0", "36.0"], "cases": ["41", "37", "52"]}[dataset]
    for i, v in enumerate(example):
        rows.append(f"{(today - timedelta(days=3 - i)).isoformat()},Dhaka,{v}")
    return "\n".join(rows) + "\n"


def import_csv(dataset: str, filename: str, data: bytes) -> dict:
    """Import date,area,value rows. All rows are checked first; nothing is stored if any row is invalid."""
    if dataset not in DATASETS:
        raise OpenDataError(f"Dataset must be one of: {', '.join(DATASETS)}.")
    if not data:
        raise OpenDataError("The file is empty.")
    if len(data) > MAX_BYTES:
        raise OpenDataError("File is too large (max 2 MB).")
    if not filename.lower().endswith(".csv"):
        raise OpenDataError("Upload a .csv file.")
    try:
        text = data.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise OpenDataError("The file must be UTF-8 encoded text.")
    reader = csv.reader(io.StringIO(text))
    header = [h.strip().lower() for h in next(reader, [])]
    if header[:3] != ["date", "area", "value"]:
        raise OpenDataError("The first row must be the header: date,area,value")
    area_lookup = {a.lower(): a for a in AREAS}
    meta = DATASETS[dataset]
    parsed: list[tuple[str, date, float]] = []
    errors: list[str] = []
    for n, row in enumerate(reader, start=2):
        if not row or all(not c.strip() for c in row):
            continue
        if len(parsed) >= MAX_ROWS:
            raise OpenDataError(f"Too many rows (max {MAX_ROWS}).")
        if len(row) < 3:
            errors.append(f"Row {n}: expected 3 columns.")
            continue
        raw_date, raw_area, raw_value = (c.strip() for c in row[:3])
        try:
            d = date.fromisoformat(raw_date)
        except ValueError:
            errors.append(f"Row {n}: date '{raw_date}' is not YYYY-MM-DD.")
            continue
        if d > _today():
            errors.append(f"Row {n}: date {raw_date} is in the future.")
            continue
        area = area_lookup.get(raw_area.lower())
        if not area:
            errors.append(f"Row {n}: unknown area '{raw_area}'. Use one of: {', '.join(AREAS)}.")
            continue
        try:
            value = float(raw_value)
        except ValueError:
            errors.append(f"Row {n}: value '{raw_value}' is not a number.")
            continue
        if not 0 <= value <= meta["max_value"] or math.isnan(value):
            errors.append(f"Row {n}: value {raw_value} is outside 0-{meta['max_value']}.")
            continue
        parsed.append((area, d, value))
        if len(errors) >= 10:
            break
    if errors:
        raise OpenDataError("Nothing was imported. " + " ".join(errors[:10]))
    if not parsed:
        raise OpenDataError("No data rows found under the header.")
    st = _state()
    for area, d, value in parsed:
        st["imported"][dataset].setdefault(area, {})[d] = value
    info = {"filename": filename[:120], "imported_at": utcnow(), "rows": len(parsed),
            "areas": sorted({p[0] for p in parsed}),
            "from": min(p[1] for p in parsed).isoformat(), "to": max(p[1] for p in parsed).isoformat()}
    st["imports"][dataset] = info
    return info


def clear_import(dataset: str) -> dict:
    if dataset not in DATASETS:
        raise OpenDataError(f"Dataset must be one of: {', '.join(DATASETS)}.")
    st = _state()
    removed = sum(len(v) for v in st["imported"][dataset].values())
    st["imported"][dataset] = {}
    st["imports"][dataset] = None
    return {"dataset": dataset, "removed_rows": removed}
