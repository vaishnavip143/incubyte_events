"""Application configuration loaded from environment variables.

Uses pydantic-settings so all settings are typed, validated, and
sourced from the environment (or a .env file). Secrets are never
hardcoded in source code.
"""

from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings.

    Values are read from environment variables or the .env file.
    """

    # Application
    app_name: str = Field(default="Event Ticket Booking System")
    app_env: str = Field(default="development")
    debug: bool = Field(default=True)

    # Server
    host: str = Field(default="0.0.0.0")
    port: int = Field(default=8000)

    # Database
    database_url: str = Field(
        default="postgresql+psycopg2://postgres:postgres@localhost:5432/events_db"
    )

    # Security
    secret_key: str = Field(default="change-me-in-production")
    algorithm: str = Field(default="HS256")
    access_token_expire_minutes: int = Field(default=30)

    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
        "case_sensitive": False,
        "extra": "ignore",
    }


@lru_cache
def get_settings() -> Settings:
    """Return a cached Settings instance.

    Caching prevents re-reading environment variables on every request.
    """
    return Settings()
