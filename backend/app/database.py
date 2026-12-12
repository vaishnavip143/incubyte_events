"""Database configuration and session management.

Creates the SQLAlchemy engine, session factory, and declarative base.
Provides the get_db dependency used by route dependencies to obtain
a database session per request.
"""

from typing import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, declarative_base, sessionmaker

from app.core.config import get_settings

settings = get_settings()

# SQLAlchemy engine. pool_pre_ping helps recover from stale connections.
engine = create_engine(
    settings.database_url,
    pool_pre_ping=True,
)

# Session factory used to create database sessions.
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)

# Declarative base for all ORM models.
Base = declarative_base()


def create_tables() -> None:
    """Create all database tables defined in the models.

    Importing the models module registers all entity classes
    with Base.metadata before create_all() is called.
    """
    import app.models  # noqa: F401  registers models with Base.metadata
    Base.metadata.create_all(bind=engine)


def get_db() -> Generator[Session, None, None]:
    """Yield a database session and ensure it is closed afterwards.

    Used as a FastAPI dependency so each request gets its own session
    that is reliably closed when the request finishes.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
