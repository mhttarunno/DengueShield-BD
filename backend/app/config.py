"""Application configuration loaded from environment variables / .env."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "DengueShield BD API"
    app_env: str = "development"
    app_version: str = "0.1.0"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    max_upload_mb: int = 8
    demo_seed: int = 2024
    alert_simulation_interval: int = 75
    # true = show demo records next to the real ones so every page has data. Demo records are
    # marked ("demo": true) and never saved, so real data is never replaced. false = real data only.
    demo_data: bool = True

    # PostgreSQL (for example Supabase). When set, the data store is saved there and loaded on start.
    database_url: str | None = None
    # Seconds between background saves (changes made while reading, e.g. simulated alerts).
    save_interval: int = 5

    # Supabase project URL. When set, every API route except the public ones needs a valid
    # Supabase sign-in token (checked with the project's public signing keys).
    supabase_url: str | None = None
    # Supabase secret (or legacy service_role) key, backend only. When set, uploaded photos are kept
    # in a private Supabase Storage bucket; otherwise they are held in memory only.
    supabase_secret_key: str | None = None
    storage_bucket: str = "uploads"

    # Integration switches (only "mock" is implemented at this stage)
    vision_provider: str = "mock"
    assistant_provider: str = "mock"
    sensor_source: str = "simulated"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def auth_enabled(self) -> bool:
        return bool(self.supabase_url)

    @property
    def storage_enabled(self) -> bool:
        return bool(self.supabase_url and self.supabase_secret_key)

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()
