"""Application configuration loaded from environment variables."""

from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "TACTIX API"
    environment: str = "development"
    jwt_secret_key: str = "tactix-dev-secret-key-change-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440

    # Turso DB (libSQL): set TURSO_DATABASE_URL & TURSO_AUTH_TOKEN for cloud sync;
    # falls back automatically to local SQLite file (turso_local_db_path) when empty.
    turso_database_url: str = ""
    turso_auth_token: str = ""
    turso_local_db_path: str = "backend/tactix.db"
    turso_replica_db_path: str = "backend/tactix_turso.db"

    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    coach_timeout_seconds: float = 15.0
    coach_rate_limit_per_minute: int = 20

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
