"""Sign-in check for API routes, using Supabase Auth tokens.

When SUPABASE_URL is set, every /api route needs an "Authorization: Bearer <access token>" header
holding a token that Supabase issued to a signed-in user, except the public routes below.
The token's signature is checked against the project's public signing keys (JWKS), so no secret
is needed here. Without SUPABASE_URL the API stays open, as in the original demo.
"""

import re
from functools import lru_cache

import jwt
from fastapi import HTTPException, Request

from app.config import get_settings

# (method, path pattern) pairs anyone may call: the public citizen-report pages and the health check.
PUBLIC_ROUTES: list[tuple[str, re.Pattern[str]]] = [
    ("GET", re.compile(r"^/api/health$")),
    ("GET", re.compile(r"^/api/devices/meta/locations$")),
    ("POST", re.compile(r"^/api/breeding-sites/citizen-report$")),
    ("GET", re.compile(r"^/api/breeding-sites/citizen-report/[^/]+$")),
    # Images are shown with <img src>, which cannot send a token. Upload IDs are random.
    ("GET", re.compile(r"^/api/uploads/[^/]+$")),
]


def is_public(method: str, path: str) -> bool:
    return any(method == m and p.match(path) for m, p in PUBLIC_ROUTES)


@lru_cache
def _jwks_client() -> jwt.PyJWKClient:
    base = get_settings().supabase_url.rstrip("/")
    return jwt.PyJWKClient(f"{base}/auth/v1/.well-known/jwks.json", cache_keys=True, lifespan=3600, timeout=10)


def verify_token(token: str) -> dict:
    """Return the token's claims, or raise jwt.PyJWTError if it is invalid or expired."""
    base = get_settings().supabase_url.rstrip("/")
    key = _jwks_client().get_signing_key_from_jwt(token)
    return jwt.decode(token, key.key, algorithms=["ES256", "RS256"], audience="authenticated",
                      issuer=f"{base}/auth/v1", options={"require": ["exp", "sub"]})


def require_user(request: Request) -> dict | None:
    """FastAPI dependency: the signed-in user's token claims (None for public routes or when auth is off)."""
    if not get_settings().auth_enabled or is_public(request.method, request.url.path):
        return None
    header = request.headers.get("authorization", "")
    scheme, _, token = header.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(401, "Sign in to use this part of DengueShield BD.", headers={"WWW-Authenticate": "Bearer"})
    try:
        claims = verify_token(token)
    except jwt.PyJWKClientConnectionError:
        raise HTTPException(503, "Could not reach the sign-in service to check your session. Try again shortly.")
    except jwt.PyJWTError:
        raise HTTPException(401, "Your session has expired or is invalid. Sign in again.",
                            headers={"WWW-Authenticate": "Bearer"})
    request.state.user = claims
    return claims
