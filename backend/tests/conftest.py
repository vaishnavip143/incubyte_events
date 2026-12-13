"""Pytest configuration and fixtures for the Event Ticket Booking System.

Uses a separate PostgreSQL test database isolated from development data.
Each test runs in a transaction that is rolled back afterwards.
"""

import asyncio
import os
from typing import AsyncGenerator, Generator

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.main import app
from app.database import Base, SessionLocal, engine as dev_engine
from app.core.config import get_settings
from app.models import User, Event, Booking  # noqa: F401  register models

# Use a separate test database
settings = get_settings()
TEST_DATABASE_URL = settings.database_url.replace("events_db", "events_db_test")

test_engine = create_engine(TEST_DATABASE_URL, pool_pre_ping=True)
TestSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


@pytest.fixture(scope="session")
def event_loop() -> Generator:
    """Create an event loop for the test session."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


@pytest.fixture(scope="session", autouse=True)
def setup_test_database() -> Generator:
    """Create test database tables before all tests, drop after."""
    Base.metadata.create_all(bind=test_engine)
    yield
    Base.metadata.drop_all(bind=test_engine)


@pytest.fixture
def db_session() -> Generator[Session, None, None]:
    """Provide a database session for each test with rollback isolation."""
    connection = test_engine.connect()
    transaction = connection.begin()
    session = TestSessionLocal(bind=connection)

    yield session

    session.close()
    transaction.rollback()
    connection.close()


@pytest.fixture
def client(db_session: Session) -> AsyncGenerator[AsyncClient, None]:
    """Provide an HTTPX test client with dependency override for DB session."""

    def override_get_db():
        yield db_session

    app.dependency_overrides[__import__("app.database", fromlist=["get_db"]).get_db] = (
        override_get_db
    )

    transport = ASGITransport(app=app)
    with AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac

    app.dependency_overrides.clear()


@pytest.fixture
def test_user(db_session: Session) -> User:
    """Create a test user in the database."""
    import bcrypt

    user = User(
        name="Test User",
        email="test@example.com",
        password_hash=bcrypt.hashpw(b"testpassword123", bcrypt.gensalt()).decode(
            "utf-8"
        ),
        role="USER",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture
def test_admin(db_session: Session) -> User:
    """Create a test admin user in the database."""
    import bcrypt

    admin = User(
        name="Admin User",
        email="admin@example.com",
        password_hash=bcrypt.hashpw(b"adminpassword123", bcrypt.gensalt()).decode(
            "utf-8"
        ),
        role="ADMIN",
    )
    db_session.add(admin)
    db_session.commit()
    db_session.refresh(admin)
    return admin


@pytest.fixture
def auth_headers_client(client: AsyncClient, test_user: User) -> AsyncClient:
    """Create a client authenticated as a regular user."""
    from app.core.security import create_access_token

    token = create_access_token(
        data={"sub": str(test_user.id), "role": test_user.role.value}
    )
    client.headers.update({"Authorization": f"Bearer {token}"})
    return client


@pytest.fixture
def admin_headers_client(client: AsyncClient, test_admin: User) -> AsyncClient:
    """Create a client authenticated as an admin."""
    from app.core.security import create_access_token

    token = create_access_token(
        data={"sub": str(test_admin.id), "role": test_admin.role.value}
    )
    client.headers.update({"Authorization": f"Bearer {token}"})
    return client


@pytest.fixture
def test_event(db_session: Session) -> Event:
    """Create a test event in the database."""
    from datetime import datetime, timedelta, timezone

    event = Event(
        event_code="TEST001",
        name="Test Event",
        venue="Test Venue",
        category="Music",
        event_datetime=datetime.now(timezone.utc) + timedelta(days=7),
        ticket_price=50.00,
        total_seats=100,
        available_seats=100,
    )
    db_session.add(event)
    db_session.commit()
    db_session.refresh(event)
    return event


@pytest.fixture
def test_past_event(db_session: Session) -> Event:
    """Create a past event for testing that past events can't be booked."""
    from datetime import datetime, timedelta, timezone

    event = Event(
        event_code="PAST001",
        name="Past Event",
        venue="Test Venue",
        category="Music",
        event_datetime=datetime.now(timezone.utc) - timedelta(days=7),
        ticket_price=30.00,
        total_seats=50,
        available_seats=50,
    )
    db_session.add(event)
    db_session.commit()
    db_session.refresh(event)
    return event
