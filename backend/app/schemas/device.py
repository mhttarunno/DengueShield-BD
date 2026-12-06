from datetime import datetime

from pydantic import BaseModel, Field

from .common import ActivityItem, CameraStatus, DeviceStatus, DeviceType
from .monitoring import SensorReading


class SiteContext(BaseModel):
    placement: str
    covered: bool
    sun_exposure: str
    drainage: str
    stagnation_status: str
    container_material: str
    water_accumulation: str
    last_rainfall: str | None = None


class Device(BaseModel):
    id: str
    name: str
    type: DeviceType
    type_label: str
    location_id: str
    location_name: str
    area: str
    lat: float
    lng: float
    status: DeviceStatus
    battery: int
    signal: int
    last_seen: datetime
    sensors: list[str]
    camera_status: CameraStatus
    firmware: str
    installed_at: datetime
    is_demo_added: bool = False
    demo: bool = False
    site_context: SiteContext
    linked_sites: list[str] = []


class ConnectivityPoint(BaseModel):
    timestamp: datetime
    online: bool
    signal: int
    battery: int


class DeviceDetail(Device):
    readings: list[SensorReading]
    connectivity: list[ConnectivityPoint]
    activity: list[ActivityItem]
    uptime_pct: float


class DeviceCreate(BaseModel):
    name: str = Field(min_length=3, max_length=60)
    type: DeviceType
    location_id: str
    camera_status: CameraStatus = "not_installed"
    sensors: list[str] | None = None
    firmware: str = "1.4.2"


class DeviceUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=3, max_length=60)
    location_id: str | None = None
    status: DeviceStatus | None = None
    camera_status: CameraStatus | None = None
    firmware: str | None = None


class DeviceListResponse(BaseModel):
    items: list[Device]
    total: int
    online: int
    offline: int
    maintenance: int
