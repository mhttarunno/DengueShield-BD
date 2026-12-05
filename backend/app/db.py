"""PostgreSQL connection (for example Supabase). Used only when DATABASE_URL is set."""

import psycopg

from app.config import get_settings


def database_url() -> str | None:
    url = get_settings().database_url
    if not url:
        return None
    # The same URL format works for SQLAlchemy ("postgresql+psycopg://"); psycopg wants plain "postgresql://".
    return url.replace("postgresql+psycopg://", "postgresql://", 1)


def connect() -> psycopg.Connection:
    # prepare_threshold=None: no server-side prepared statements, so connection poolers
    # (Supabase's session or transaction pooler) work too.
    return psycopg.connect(database_url(), connect_timeout=15, prepare_threshold=None)
