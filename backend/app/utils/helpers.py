"""Small shared helpers: time handling and deterministic pseudo-randomness."""

import hashlib
import random
from datetime import datetime, timedelta, timezone


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def ago(days: float = 0, hours: float = 0, minutes: float = 0, seconds: float = 0) -> datetime:
    return utcnow() - timedelta(days=days, hours=hours, minutes=minutes, seconds=seconds)


def stable_hash(*parts: object) -> int:
    """Deterministic integer hash (Python's hash() is salted per process)."""
    raw = "|".join(str(p) for p in parts).encode()
    return int(hashlib.sha256(raw).hexdigest()[:12], 16)


def stable_unit(*parts: object) -> float:
    """Deterministic float in [0, 1)."""
    return (stable_hash(*parts) % 1_000_000) / 1_000_000


def stable_random(*parts: object) -> random.Random:
    return random.Random(stable_hash(*parts))


def clamp(value: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, value))
