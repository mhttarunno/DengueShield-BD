"""Simulated sensor data source.

``SensorDataSource`` is the integration boundary for real IoT hardware: an
MQTT/HTTP ingestion service for ESP32 devices can implement the same interface
and the rest of the application keeps working unchanged.
"""

from datetime import datetime, timedelta
from math import pi, sin
from typing import Protocol

from app.mock_data.sensors_catalog import SENSOR_CATALOG
from app.utils.helpers import clamp, stable_unit, utcnow

LIVE_BUCKET_SECONDS = 5

# Approximate Bangladesh climate seasonality (offsets from the catalog base values).
# Cool dry winter (Dec-Feb), hot pre-monsoon (Apr-May), wet monsoon (Jun-Sep).
TEMP_SEASON = {1: -7, 2: -4, 3: 0, 4: 2, 5: 2, 6: 1, 7: 0, 8: 0, 9: 0, 10: -1, 11: -4, 12: -6}
HUMIDITY_SEASON = {1: -8, 2: -12, 3: -12, 4: -5, 5: 0, 6: 6, 7: 8, 8: 8, 9: 6, 10: 2, 11: -4, 12: -6}
RAIN_MULT = {1: 0.05, 2: 0.15, 3: 0.3, 4: 0.7, 5: 1.2, 6: 2.0, 7: 2.2, 8: 2.0, 9: 1.6, 10: 0.9, 11: 0.2, 12: 0.05}


def _monthly(table: dict[int, float], at: datetime) -> float:
    """Interpolate a mid-month table by day so values change smoothly across month boundaries."""
    pos = at.month + (at.day - 15) / 30.0
    lo = int(pos // 1)
    frac = pos - lo
    a = table[(lo - 1) % 12 + 1]
    b = table[lo % 12 + 1]
    return a + (b - a) * frac


def _seasonal(key: str, base: float, at: datetime) -> float:
    if key == "air_temp":
        return base + _monthly(TEMP_SEASON, at)
    if key == "water_temp":
        return base + _monthly(TEMP_SEASON, at) * 0.7
    if key == "humidity":
        return base + _monthly(HUMIDITY_SEASON, at)
    if key == "rainfall":
        return base * _monthly(RAIN_MULT, at)
    return base


class SensorDataSource(Protocol):
    def value(self, device: dict, key: str, at: datetime) -> float: ...


def reading_status(key: str, value: float) -> str:
    spec = SENSOR_CATALOG[key]
    lo, hi = spec["normal"]
    if lo <= value <= hi:
        return "normal"
    wlo, whi = spec["warning"]
    if wlo <= value <= whi:
        return "warning"
    return "critical"


class SimulatedSensorSource:
    """Deterministic, time-driven simulation: diurnal cycle + slow drift + noise."""

    def value(self, device: dict, key: str, at: datetime) -> float:
        spec = SENSOR_CATALOG[key]
        t = at.timestamp()
        phase = stable_unit(device["id"], key, "phase") * 2 * pi
        # Bangladesh local time is UTC+6; diurnal peak around mid-afternoon.
        local_hours = ((t / 3600) + 6) % 24
        diurnal = sin(2 * pi * (local_hours - 9) / 24)
        drift = sin(2 * pi * t / (3 * 3600) + phase) * 0.35
        bucket = int(t // LIVE_BUCKET_SECONDS)
        noise = (stable_unit(device["id"], key, bucket) - 0.5) * 2 * spec["noise"]
        base = _seasonal(key, spec["base"] + device.get("profile", {}).get(key, 0.0), at)
        # Multi-day "weather" swings so daily averages vary from day to day.
        synoptic = sin(2 * pi * t / (6.3 * 86400) + phase) * 0.6 + sin(2 * pi * t / (2.7 * 86400) + phase * 1.7) * 0.4

        if key == "rainfall":
            rain = _monthly(RAIN_MULT, at)
            raw = max(0.0, base + spec["amp"] * rain * (synoptic * 1.2 + drift)) + abs(noise) * rain
        elif key in ("light", "uv_index"):
            # Light follows the sun: zero at night.
            daylight = max(0.0, sin(2 * pi * (local_hours - 6) / 24))
            raw = (base + spec["amp"]) * daylight + noise * daylight
        elif key == "stagnation":
            # Grows slowly through the week then resets (simulated emptying cycle).
            cycle_days = 14
            days = (t / 86400 + stable_unit(device["id"], "stag") * cycle_days) % cycle_days
            raw = max(0.0, base * 0.4 + days * 0.6) + noise
        else:
            raw = base + spec["amp"] * (diurnal * 0.65 + drift + synoptic * 0.8) + noise

        value = clamp(raw, spec["min"], spec["max"])
        return round(value, spec["decimals"])


_source: SensorDataSource = SimulatedSensorSource()


def get_sensor_source() -> SensorDataSource:
    return _source


def device_reference_time(device: dict) -> datetime:
    """Offline devices stop reporting: their readings freeze at last contact."""
    if device["status"] == "offline" and device.get("offline_since"):
        return device["offline_since"]
    return utcnow()


def build_reading(device: dict, key: str) -> dict:
    src = get_sensor_source()
    ref = device_reference_time(device)
    ref = ref.replace(second=(ref.second // LIVE_BUCKET_SECONDS) * LIVE_BUCKET_SECONDS, microsecond=0)
    value = src.value(device, key, ref)
    trend = [src.value(device, key, ref - timedelta(minutes=5 * i)) for i in range(11, -1, -1)]
    previous = src.value(device, key, ref - timedelta(minutes=30))
    spec = SENSOR_CATALOG[key]
    if device["status"] == "offline":
        sensor_status = "no_signal"
    elif device["status"] == "maintenance":
        sensor_status = "calibration_due"
    else:
        sensor_status = "ok"
    return {
        "key": key,
        "label": spec["label"],
        "unit": spec["unit"],
        "value": value,
        "status": reading_status(key, value),
        "sensor_status": sensor_status,
        "updated_at": ref,
        "trend": trend,
        "change": round(value - previous, spec["decimals"]),
    }


def build_history(device: dict, key: str, hours: int, points: int) -> dict:
    src = get_sensor_source()
    end = device_reference_time(device)
    step = timedelta(seconds=hours * 3600 / max(points - 1, 1))
    series = [
        {"timestamp": end - step * i, "value": src.value(device, key, end - step * i)}
        for i in range(points - 1, -1, -1)
    ]
    values = [p["value"] for p in series]
    spec = SENSOR_CATALOG[key]
    return {
        "key": key,
        "label": spec["label"],
        "unit": spec["unit"],
        "points": series,
        "min": min(values),
        "max": max(values),
        "avg": round(sum(values) / len(values), spec["decimals"]),
        "normal": spec["normal"],
    }


def daily_average(device: dict, key: str, day_start: datetime, samples: int = 6) -> float:
    src = get_sensor_source()
    vals = [src.value(device, key, day_start + timedelta(hours=24 * i / samples)) for i in range(samples)]
    return round(sum(vals) / len(vals), SENSOR_CATALOG[key]["decimals"])
