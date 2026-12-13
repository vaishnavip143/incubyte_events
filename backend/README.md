# Event Ticket Booking System - Backend

Production-quality REST API built with FastAPI, PostgreSQL, and SQLAlchemy.
Follows Test-Driven Development (TDD) with a clean layered architecture.

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Database Schema](#database-schema)
- [API Endpoints](#api-endpoints)
- [Setup Instructions](#setup-instructions)
- [Running Tests](#running-tests)
- [Test Coverage](#test-coverage)
- [Security](#security)
- [Concurrency Handling](#concurrency-handling)

## Overview

The backend provides a complete event ticket booking system with:

- User registration and authentication (JWT-based)
- Role-based access control (USER / ADMIN)
- Event management (CRUD + search + seat management)
- Ticket booking with concurrency protection
- Booking cancellation with seat restoration

## Architecture

The backend uses a clean layered architecture with separation of concerns:

```
backend/app/
├── main.py              # FastAPI application entry point
├── database.py          # SQLAlchemy engine, session factory, Base
├── core/
│   ├── config.py        # Pydantic-settings configuration
│   └── security.py      # JWT token creation and verification
├── dependencies.py      # Auth dependencies (get_current_user, get_current_admin_user)
├── models/              # SQLAlchemy ORM models (User, Event, Booking)
├── repositories/        # Database query layer (UserRepository, EventRepository, BookingRepository)
├── services/            # Business logic layer (AuthService, EventService, BookingService)
├── routes/              # HTTP route handlers (auth, events, bookings)
└── schemas/             # Pydantic request/response schemas
```

### Design Principles

- **SOLID**: Single responsibility, open/closed, Liskov substitution, interface segregation, dependency inversion
- **DRY**: No duplicated logic; shared services and repositories
- **Dependency Injection**: FastAPI Depends for database sessions and services
- **Environment Configuration**: All secrets in `.env`, never hardcoded
- **UTC Datetimes**: All timestamps stored as timezone-aware UTC
- **Numeric for Money**: `Numeric(10, 2)` for ticket prices and totals (no floating-point errors)

## Technology Stack

| Component | Version | Purpose |
|-----------|---------|---------|
| Python | 3.11 | Runtime |
| FastAPI | 0.115.0 | Web framework |
| SQLAlchemy | 2.0.36 | ORM |
| PostgreSQL | 16+ | Database |
| Psycopg2-binary | 2.9.10 | PostgreSQL driver |
| Alembic | 1.13.1 | Database migrations |
| Pydantic-settings | 2.4.0 | Configuration management |
| bcrypt | 4.2.0 | Password hashing |
| python-jose | 3.3.0 | JWT tokens |
| email-validator | 2.2.0 | Email validation |
| Pytest | 8.3.3 | Testing framework |
| HTTPX / TestClient | 0.27.2 | API testing |
| Pytest-cov | 5.0.0 | Coverage reporting |

## Database Schema

### Users Table

| Column | Type | Constraints |
|--------|------|-------------|
| id | Integer | Primary Key |
| name | String(100) | Not Null |
| email | String(255) | Unique, Not Null, Indexed |
| password_hash | String(255) | Not Null |
| role | Enum(USER, ADMIN) | Default USER, Not Null |
| created_at | DateTime(TZ) | Server default now() |
| updated_at | DateTime(TZ) | Server default now(), onupdate now() |

### Events Table

| Column | Type | Constraints |
|--------|------|-------------|
| id | Integer | Primary Key |
| event_code | String(50) | Unique, Not Null, Indexed |
| name | String(200) | Not Null |
| venue | String(200) | Not Null |
| category | String(100) | Not Null |
| event_datetime | DateTime(TZ) | Not Null |
| ticket_price | Numeric(10,2) | Not Null |
| total_seats | Integer | Not Null |
| available_seats | Integer | Not Null |
| created_at | DateTime(TZ) | Server default now() |
| updated_at | DateTime(TZ) | Server default now(), onupdate now() |

### Bookings Table

| Column | Type | Constraints |
|--------|------|-------------|
| id | Integer | Primary Key |
| user_id | Integer | FK → users.id, CASCADE, Indexed |
| event_id | Integer | FK → events.id, CASCADE, Indexed |
| tickets | Integer | Not Null |
| total_price | Numeric(10,2) | Not Null |
| status | Enum(CONFIRMED, CANCELLED) | Default CONFIRMED, Not Null |
| booked_at | DateTime(TZ) | Server default now() |
| created_at | DateTime(TZ) | Server default now() |
| updated_at | DateTime(TZ) | Server default now(), onupdate now() |

## API Endpoints

### Authentication

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Register new user (USER role) | None |
| POST | `/api/auth/login` | Login and receive JWT token | None |

### Events

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/events` | Create event | Admin |
| GET | `/api/events` | List events (paginated, sortable) | None |
| GET | `/api/events/search` | Search/filter events | None |
| GET | `/api/events/{id}` | Get event by ID | None |
| PUT | `/api/events/{id}` | Update event | Admin |
| DELETE | `/api/events/{id}` | Delete event (blocked if bookings exist) | Admin |
| POST | `/api/events/{id}/add-seats` | Add seats to event | Admin |

### Bookings

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/bookings/events/{id}/book` | Book tickets | User |
| GET | `/api/bookings/me` | Get user's bookings | User |
| POST | `/api/bookings/{id}/cancel` | Cancel booking | User (owner only) |

## Setup Instructions

### Prerequisites

- Python 3.11+
- PostgreSQL 16+
- pip

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/vaishnavip143/incubyte_events.git
   cd incubyte_events/backend
   ```

2. Create and activate a virtual environment:
   ```bash
   python -m venv venv
   .\venv\Scripts\Activate.ps1  # Windows
   source venv/bin/activate     # Linux/Mac
   ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Configure environment:
   ```bash
   cp .env.example .env
   # Edit .env with your database credentials
   ```

5. Create the database:
   ```sql
   CREATE DATABASE events_db;
   CREATE DATABASE events_db_test;
   ```

6. Run migrations:
   ```bash
   alembic upgrade head
   ```

7. Start the server:
   ```bash
   uvicorn app.main:app --reload
   ```

8. Access API documentation:
   - Swagger UI: http://localhost:8000/docs
   - ReDoc: http://localhost:8000/redoc

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| DATABASE_URL | postgresql+psycopg2://postgres:postgres@localhost:5432/events_db | Database connection string |
| SECRET_KEY | change-me-in-production | JWT signing secret |
| ALGORITHM | HS256 | JWT algorithm |
| ACCESS_TOKEN_EXPIRE_MINUTES | 30 | Token expiry in minutes |
| APP_ENV | development | Application environment |
| DEBUG | true | Debug mode |

## Running Tests

```bash
cd backend

# Run all tests
pytest

# Run with coverage
pytest --cov=app --cov-report=term --cov-report=html

# Run specific test file
pytest tests/test_auth.py
pytest tests/test_events.py
pytest tests/test_bookings.py
```

### Test Configuration

Tests use a separate PostgreSQL test database (`events_db_test`) isolated from development data. Each test runs in a transaction that is rolled back afterwards, ensuring test isolation.

### Test Files

| File | Description |
|------|-------------|
| `tests/conftest.py` | Database fixtures, test clients, authentication helpers |
| `tests/test_auth.py` | Registration, login, password hashing, JWT, authorization |
| `tests/test_events.py` | Event CRUD, search, filtering, validation, authorization |
| `tests/test_bookings.py` | Booking rules, cancellation, concurrency |

## Test Coverage

| Metric | Value |
|--------|-------|
| Total tests | 53 |
| Passing | 53 |
| Overall coverage | 91% |

Coverage by module:
- `app/models/__init__.py`: 100%
- `app/schemas/auth.py`: 100%
- `app/schemas/booking.py`: 100%
- `app/schemas/event.py`: 100%
- `app/services/auth_service.py`: 100%
- `app/routes/auth.py`: 100%
- `app/repositories/user_repository.py`: 100%
- `app/core/config.py`: 100%

## Security

- Passwords hashed with bcrypt (never stored in plain text)
- JWT access tokens with configurable expiry
- Role-based access control (USER vs ADMIN)
- Users cannot self-register as ADMIN
- Protected routes require valid JWT tokens
- Booking cancellation restricted to booking owner
- Event modification restricted to ADMIN role
- No secrets hardcoded in source code

## Concurrency Handling

The system prevents overselling using PostgreSQL row-level locking:

- **SELECT FOR UPDATE**: Event rows are locked during booking to prevent concurrent overselling
- **Atomic transactions**: Seat reduction and booking creation happen in a single transaction
- **Atomic cancellation**: Seat restoration and booking cancellation happen atomically
- **Seat restoration cap**: Cancellation never increases available seats beyond total seats

### Booking Flow

1. Lock event row with `SELECT FOR UPDATE`
2. Validate event exists and is in the future
3. Validate requested tickets <= available seats
4. Calculate total price using ticket price at booking time
5. Decrement available seats atomically
6. Create booking record with CONFIRMED status
7. Commit transaction

### Cancellation Flow

1. Lock booking row with `SELECT FOR UPDATE`
2. Validate booking exists and belongs to requesting user
3. Validate booking is not already cancelled
4. Lock event row with `SELECT FOR UPDATE`
5. Validate event hasn't started
6. Restore seats (capped at total_seats)
7. Mark booking as CANCELLED
8. Commit transaction

## License

MIT
