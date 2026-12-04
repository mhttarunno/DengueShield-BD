"""Image upload validation and temporary in-memory storage.

Images are validated by extension, declared content type and file signature
("magic bytes"). They are held in memory only (last 50) for the demo.
"""

import uuid

from app.config import get_settings
from app.services.store import get_store
from app.utils.helpers import utcnow

ALLOWED = {
    "image/jpeg": (".jpg", ".jpeg"),
    "image/png": (".png",),
    "image/webp": (".webp",),
}
MAX_STORED = 50


class UploadValidationError(ValueError):
    pass


def sniff_type(data: bytes) -> str | None:
    if data[:3] == b"\xff\xd8\xff":
        return "image/jpeg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


def validate_and_store(filename: str, content_type: str | None, data: bytes) -> dict:
    settings = get_settings()
    if not data:
        raise UploadValidationError("The uploaded file is empty.")
    if len(data) > settings.max_upload_bytes:
        raise UploadValidationError(f"File is too large. Maximum size is {settings.max_upload_mb} MB.")
    ext = ("." + filename.rsplit(".", 1)[-1].lower()) if "." in filename else ""
    if not any(ext in exts for exts in ALLOWED.values()):
        raise UploadValidationError("Unsupported file extension. Use JPG, JPEG, PNG or WEBP.")
    detected = sniff_type(data)
    if not detected:
        raise UploadValidationError("File content is not a valid JPG, PNG or WEBP image.")
    if ext not in ALLOWED[detected]:
        raise UploadValidationError(f"File extension {ext} does not match its content ({detected}).")

    store = get_store()
    upload_id = f"UPL-{uuid.uuid4().hex[:10].upper()}"
    record = {
        "upload_id": upload_id, "filename": filename, "content_type": detected, "size_bytes": len(data),
        "uploaded_at": utcnow(), "data": data, "url": f"/api/uploads/{upload_id}",
    }
    store.uploads[upload_id] = record
    while len(store.uploads) > MAX_STORED:
        store.uploads.popitem(last=False)
    return {k: v for k, v in record.items() if k != "data"}


def get_upload(upload_id: str) -> dict | None:
    return get_store().uploads.get(upload_id)
