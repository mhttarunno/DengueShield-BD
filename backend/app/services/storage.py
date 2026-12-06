"""Uploaded images in a private Supabase Storage bucket (used when SUPABASE_SECRET_KEY is set).

The backend is the only client: it writes with the secret key and serves images through
GET /api/uploads/{id}, so the bucket itself stays private. Uses the Storage REST API directly.
"""

import json
import logging
import urllib.error
import urllib.request
from urllib.parse import quote

from app.config import get_settings

log = logging.getLogger("dengueshield.storage")


class StorageError(RuntimeError):
    pass


def enabled() -> bool:
    return get_settings().storage_enabled


def _request(method: str, path: str, body: bytes | None = None, content_type: str | None = None) -> bytes:
    s = get_settings()
    key = s.supabase_secret_key
    headers = {"apikey": key}
    # Legacy service_role keys are JWTs and also go in Authorization; new sb_secret_ keys go in apikey only.
    if not key.startswith("sb_"):
        headers["Authorization"] = f"Bearer {key}"
    if content_type:
        headers["Content-Type"] = content_type
    req = urllib.request.Request(f"{s.supabase_url.rstrip('/')}/storage/v1{path}", data=body, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        raise StorageError(f"Storage {method} {path} failed: HTTP {e.code} {e.read()[:300]!r}") from e
    except urllib.error.URLError as e:
        raise StorageError(f"Storage {method} {path} failed: {e.reason}") from e


def _object_path(object_id: str) -> str:
    return f"/object/{quote(get_settings().storage_bucket)}/{quote(object_id)}"


def ensure_bucket() -> None:
    """Create the private bucket if it does not exist yet."""
    bucket = get_settings().storage_bucket
    try:
        _request("GET", f"/bucket/{quote(bucket)}")
        return
    except StorageError as e:
        if "HTTP 400" not in str(e) and "HTTP 404" not in str(e):
            raise
    body = json.dumps({"id": bucket, "name": bucket, "public": False}).encode()
    _request("POST", "/bucket", body, "application/json")
    log.info("Created private Storage bucket %r.", bucket)


def put(object_id: str, data: bytes, content_type: str) -> None:
    _request("POST", _object_path(object_id), data, content_type)


def get(object_id: str) -> bytes | None:
    try:
        return _request("GET", _object_path(object_id))
    except StorageError as e:
        if "HTTP 400" in str(e) or "HTTP 404" in str(e):
            return None
        raise
