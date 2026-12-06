from datetime import datetime
from typing import Literal

from pydantic import BaseModel

from .common import ReadingStatus, TimePoint


class SensorDefinition(BaseModel):
    key: str
    label: str
    short: str
    unit: str
    category: str
    icon: str
    normal: list[float]
    warning: list[float]
    description: str
    importance: str
    limitation: str


class SensorReading(BaseModel):
    key: str
    label: str
    unit: str
    value: float
    status: ReadingStatus
    sensor_status: Literal["ok", "stale", "no_signal", "calibration_due"]
    updated_at: datetime
    trend: list[float]
    change: float


class DeviceLiveReadings(BaseModel):
    device_id: str
    device_name: str
    demo: bool = False
    device_type: str
    status: str
    location_id: str
    location_name: str
    area: str
    last_seen: datetime
    readings: list[SensorReading]
    warnings: int


class LiveMonitoringResponse(BaseModel):
    generated_at: datetime
    simulated: bool = True
    devices: list[DeviceLiveReadings]


class SensorHistory(BaseModel):
    key: str
    label: str
    unit: str
    points: list[TimePoint]
    min: float
    max: float
    avg: float
    normal: list[float]


class HistoryResponse(BaseModel):
    device_id: str
    hours: int
    simulated: bool = True
    series: list[SensorHistory]
