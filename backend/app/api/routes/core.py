"""Dashboard, devices and monitoring routes."""

from fastapi import APIRouter, HTTPException, Query, status

from app.mock_data.locations import AREAS, LOCATIONS
from app.schemas.common import Message
from app.schemas.device import Device, DeviceCreate, DeviceDetail, DeviceListResponse, DeviceUpdate
from app.schemas.misc import DashboardSummary
from app.schemas.monitoring import HistoryResponse, LiveMonitoringResponse, SensorDefinition
from app.services import dashboard, devices, monitoring
from app.services.devices import NotFoundError

dashboard_router = APIRouter(prefix="/dashboard", tags=["Dashboard"])
devices_router = APIRouter(prefix="/devices", tags=["Devices"])
monitoring_router = APIRouter(prefix="/monitoring", tags=["Monitoring"])


def not_found(e: Exception) -> HTTPException:
    return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@dashboard_router.get("/summary", response_model=DashboardSummary, summary="Overview dashboard statistics")
def get_summary():
    return dashboard.summary()


@devices_router.get("", response_model=DeviceListResponse, summary="List monitoring devices")
def list_devices(status: str | None = None, area: str | None = None, type: str | None = None, q: str | None = None):
    return devices.list_devices(status=status, area=area, device_type=type, q=q)


@devices_router.get("/meta/locations", summary="Monitoring locations and areas")
def locations():
    return {"areas": AREAS, "locations": [{k: v for k, v in l.items() if k != "risk_bias"} for l in LOCATIONS]}


@devices_router.get("/{device_id}", response_model=DeviceDetail, summary="Device details with readings and connectivity")
def get_device(device_id: str):
    try:
        return devices.get_device_detail(device_id)
    except NotFoundError as e:
        raise not_found(e)


@devices_router.post("", response_model=Device, status_code=201, summary="Add a demo device")
def create_device(payload: DeviceCreate):
    try:
        return devices.create_device(payload.model_dump())
    except NotFoundError as e:
        raise not_found(e)


@devices_router.put("/{device_id}", response_model=Device, summary="Edit device information")
def update_device(device_id: str, payload: DeviceUpdate):
    try:
        return devices.update_device(device_id, payload.model_dump(exclude_none=True))
    except NotFoundError as e:
        raise not_found(e)


@devices_router.delete("/{device_id}", response_model=Message, summary="Remove a demo device")
def delete_device(device_id: str):
    try:
        devices.delete_device(device_id)
    except NotFoundError as e:
        raise not_found(e)
    return {"message": f"Device {device_id} removed (demo store only)."}


@monitoring_router.get("/sensors", response_model=list[SensorDefinition], summary="Sensor parameter catalog")
def sensors():
    return monitoring.sensor_catalog()


@monitoring_router.get("/live", response_model=LiveMonitoringResponse, summary="Current simulated sensor readings")
def live(device_id: str | None = None, area: str | None = None, location_id: str | None = None, sensor: str | None = None):
    return monitoring.live(device_id=device_id, area=area, location_id=location_id, sensor=sensor)


@monitoring_router.get("/history", response_model=HistoryResponse, summary="Historical sensor readings")
def history(device_id: str, sensor: str | None = None, hours: int = Query(24, ge=1, le=720), points: int = Query(48, ge=6, le=240)):
    try:
        return monitoring.history(device_id, sensor, hours, points)
    except NotFoundError as e:
        raise not_found(e)
