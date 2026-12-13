# Event Ticket Booking System

A production-quality full-stack Event Ticket Booking System built with FastAPI (backend) and React (frontend), following Test-Driven Development (TDD) principles and clean architecture.

## Table of Contents

1. [Project Overview](#project-overview)
2. [Features](#features)
3. [Technology Stack](#technology-stack)
4. [Architecture](#architecture)
5. [Database Schema](#database-schema)
6. [API Endpoints](#api-endpoints)
7. [Prerequisites](#prerequisites)
8. [Backend Setup](#backend-setup)
9. [PostgreSQL Configuration](#postgresql-configuration)
10. [Frontend Setup](#frontend-setup)
11. [Environment Variables](#environment-variables)
12. [Running Tests](#running-tests)
13. [Test Coverage](#test-coverage)
14. [Screenshots](#screenshots)
15. [Git Development Workflow](#git-development-workflow)
16. [My AI Usage](#my-ai-usage)

---

## Project Overview

The Event Ticket Booking System is a full-stack web application that allows users to browse events, book tickets, and manage their bookings. Administrators can create, update, and delete events, and manage seat inventory.

The system follows a clean layered architecture with proper separation of concerns, secure authentication with JWT, and robust business logic for booking and concurrency handling.

## Features

### Authentication
- User registration with secure password hashing (bcrypt)
- User login with JWT access tokens
- Password reset flow (`POST /api/auth/forgot-password`, `POST /api/auth/reset-password`) with single-use expiring tokens
- Role-based access control (USER / ADMIN)
- Users cannot self-register as ADMIN
- Protected routes require valid JWT tokens

### Event Management (Admin)
- Create, read, update, delete events
- Unique event codes with duplicate detection
- Search events by name, venue, category
- Filter by date range and price range
- Add seats to existing events
- Pagination and sorting for event listings
- Prevent deletion of events with confirmed bookings

### Ticket Booking (User)
- Book tickets for upcoming events
- Ticket count validation (whole number, >= 1, <= available seats)
- Past events cannot be booked
- Automatic seat deduction on booking
- Booking record with total price (price at booking time × quantity)
- Initial status: CONFIRMED

### Booking Cancellation (User)
- Only booking owner can cancel
- Cancellation only before event starts
- Cannot cancel twice
- Seats restored to event on cancellation
- Seats never exceed total seats

### Concurrency
- PostgreSQL row-level locking (SELECT FOR UPDATE) prevents overselling
- Atomic booking creation and seat reduction
- Atomic cancellation and seat restoration

## Technology Stack

### Backend
| Technology | Version | Purpose |
|------------|---------|---------|
| Python | 3.11 | Runtime |
| FastAPI | 0.115.0 | Web framework |
| SQLAlchemy | 2.0.36 | ORM |
| PostgreSQL | 16 | Database |
| Psycopg2-binary | 2.9.10 | DB driver |
| Alembic | 1.13.1 | Migrations |
| Pydantic-settings | 2.4.0 | Config |
| bcrypt | 4.2.0 | Password hashing |
| python-jose | 3.3.0 | JWT |
| Pytest | 8.3.3 | Testing |
| HTTPX / TestClient | 0.27.2 | API testing |
| Pytest-cov | 5.0.0 | Coverage |

### Frontend
| Technology | Version | Purpose |
|------------|---------|---------|
| React | 18 | UI framework |
| Vite | Latest | Build tool |
| JavaScript | ES6+ | Language |
| Tailwind CSS | 4 | Styling |
| React Router | Latest | Routing |
| Axios | Latest | HTTP client |

---

## Architecture

### Backend (Layered Architecture)

```
backend/app/
├── main.py              # FastAPI app entry point
├── database.py          # SQLAlchemy engine, session, Base
├── core/
│   ├── config.py        # Environment-based configuration
│   └── security.py      # JWT creation and verification
├── dependencies.py      # Auth dependencies
├── models/              # SQLAlchemy ORM models
├── repositories/        # Database query layer
├── services/            # Business logic layer
├── routes/              # HTTP route handlers
└── schemas/             # Pydantic validation schemas
```

**Layers:**
- **Routes**: Handle HTTP requests/responses, delegate to services
- **Schemas**: Pydantic models for request/response validation
- **Models**: SQLAlchemy ORM entities (User, Event, Booking)
- **Services**: Business logic (auth, events, bookings)
- **Repositories**: Database queries
- **Core**: Configuration, security
- **Dependencies**: Authentication, database sessions

### Frontend

```
frontend/src/
├── main.jsx              # Entry point
├── App.jsx               # Router configuration
├── components/
│   └── Navbar.jsx        # Shared navigation bar
├── context/
│   └── AuthContext.jsx   # Authentication state
├── services/
│   └── api.js            # Axios client with JWT interceptor
├── pages/
│   ├── Login.jsx
│   ├── Register.jsx
│   ├── ForgotPassword.jsx
│   ├── ResetPassword.jsx
│   ├── EventsHome.jsx
│   ├── EventDetails.jsx
│   ├── MyBookings.jsx
│   ├── AdminDashboard.jsx
│   ├── CreateEvent.jsx
│   └── UpdateEvent.jsx
├── tests/                # Vitest + React Testing Library unit tests
└── index.css             # Tailwind CSS v4 + glassmorphism/comic utilities
```

---

## Database Schema

### Users
| Column | Type | Constraints |
|--------|------|-------------|
| id | Integer | PK |
| name | String(100) | Not Null |
| email | String(255) | Unique, Not Null |
| password_hash | String(255) | Not Null |
| role | Enum(USER, ADMIN) | Default USER |
| created_at | DateTime(TZ) | Default now() |
| updated_at | DateTime(TZ) | Default now() |

### Events
| Column | Type | Constraints |
|--------|------|-------------|
| id | Integer | PK |
| event_code | String(50) | Unique, Not Null |
| name | String(200) | Not Null |
| venue | String(200) | Not Null |
| category | String(100) | Not Null |
| event_datetime | DateTime(TZ) | Not Null |
| ticket_price | Numeric(10,2) | Not Null |
| total_seats | Integer | Not Null |
| available_seats | Integer | Not Null |
| created_at | DateTime(TZ) | Default now() |
| updated_at | DateTime(TZ) | Default now() |

### Bookings
| Column | Type | Constraints |
|--------|------|-------------|
| id | Integer | PK |
| user_id | Integer | FK → users.id |
| event_id | Integer | FK → events.id |
| tickets | Integer | Not Null |
| total_price | Numeric(10,2) | Not Null |
| status | Enum(CONFIRMED, CANCELLED) | Default CONFIRMED |
| booked_at | DateTime(TZ) | Default now() |
| created_at | DateTime(TZ) | Default now() |
| updated_at | DateTime(TZ) | Default now() |

---

## API Endpoints

### Authentication
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Register user | None |
| POST | `/api/auth/login` | Login, get JWT | None |
| POST | `/api/auth/forgot-password` | Request password reset token | None |
| POST | `/api/auth/reset-password` | Reset password using token | None |

### Events
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/events` | Create event | Admin |
| GET | `/api/events` | List events (`upcoming_only` optional) | None |
| GET | `/api/events/search` | Search/filter | None |
| GET | `/api/events/{id}` | Get event | None |
| PUT | `/api/events/{id}` | Update event | Admin |
| DELETE | `/api/events/{id}` | Delete event | Admin |
| POST | `/api/events/{id}/add-seats` | Add seats | Admin |
| POST | `/api/events/{id}/book` | Book tickets | User |

### Bookings
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/bookings/events/{id}/book` | Book tickets (alias) | User |
| GET | `/api/bookings/me` | My bookings | User |
| POST | `/api/bookings/{id}/cancel` | Cancel booking | User |

---

## Prerequisites

- Python 3.11+
- Node.js 18+ and npm
- PostgreSQL 16+
- Git

---

## Backend Setup

```bash
# Clone repository
git clone https://github.com/vaishnavip143/incubyte_events.git
cd incubyte_events/backend

# Create virtual environment
python -m venv venv
.\venv\Scripts\Activate.ps1  # Windows
source venv/bin/activate     # Linux/Mac

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your database credentials

# Create PostgreSQL databases
createdb events_db
createdb events_db_test

# Run migrations
alembic upgrade head

# Start server
uvicorn app.main:app --reload

# Access Swagger UI: http://localhost:8000/docs
```

---

## PostgreSQL Configuration

The backend connects to PostgreSQL using SQLAlchemy with psycopg2 driver.

### Connection String Format
```
DATABASE_URL=postgresql+psycopg2://username:password@host:port/database
```

### Example .env
```
DATABASE_URL=postgresql+psycopg2://postgres:postgres@localhost:5432/events_db
SECRET_KEY=your-secret-key-change-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

---

## Frontend Setup

```bash
cd incubyte_events/frontend

# Install dependencies
npm install

# Start development server
npm run dev

# Access frontend: http://localhost:5173
```

### Frontend Environment
Create `frontend/.env`:
```
VITE_API_URL=http://localhost:8000
```

---

## Environment Variables

### Backend (.env)
| Variable | Default | Description |
|----------|---------|-------------|
| DATABASE_URL | postgresql+psycopg2://postgres:postgres@localhost:5432/events_db | Database URL |
| SECRET_KEY | change-me-in-production | JWT signing secret |
| ALGORITHM | HS256 | JWT algorithm |
| ACCESS_TOKEN_EXPIRE_MINUTES | 30 | Token expiry |
| APP_ENV | development | Environment |
| DEBUG | true | Debug mode |

### Frontend (.env)
| Variable | Default | Description |
|----------|---------|-------------|
| VITE_API_URL | http://localhost:8000 | Backend API URL |

---

## Running Tests

### Backend Tests (Pytest)
```bash
cd backend

# Run all tests
pytest

# Run with coverage report
pytest --cov=app --cov-report=term --cov-report=html

# Run specific test file
pytest tests/test_auth.py
pytest tests/test_events.py
pytest tests/test_bookings.py
```

### Frontend Tests (Vitest)
```bash
cd frontend

# Run UI unit tests
npm test

# Run linter and production build
npm run lint
npm run build
```

### Test Files
| File | Tests |
|------|-------|
| `backend/tests/conftest.py` | Database fixtures, test clients, auth helpers |
| `backend/tests/test_auth.py` | Registration, login, password reset, password hashing, JWT, authorization |
| `backend/tests/test_events.py` | Event CRUD, search, filtering, booking alias, validation, authorization |
| `backend/tests/test_bookings.py` | Booking rules, cancellation, concurrency |
| `frontend/src/tests/*.test.jsx` | Login, Register, ForgotPassword, ResetPassword, AdminDashboard, MyBookings UI tests |

---

## Test Coverage

**Backend: 61 tests passing, 91% overall coverage.**
**Frontend: 6 test files, 17 tests passing (`vitest run`).**

| Module | Coverage |
|--------|----------|
| app/models/__init__.py | 100% |
| app/models/password_reset.py | 100% |
| app/schemas/auth.py | 100% |
| app/schemas/booking.py | 100% |
| app/schemas/event.py | 100% |
| app/services/auth_service.py | 98% |
| app/routes/auth.py | 100% |
| app/routes/event.py | 97% |
| app/routes/booking.py | 95% |
| app/repositories/user_repository.py | 100% |
| app/core/config.py | 100% |
| app/services/booking_service.py | 88% |
| app/services/event_service.py | 77% |

---

## Screenshots

Genuine screenshots of the running application are in the `screenshots/` directory:

- ![Login Page](screenshots/login-page.png)
- ![Register Page](screenshots/register-page.png)
- ![Forgot Password](screenshots/forgot-password.png)
- ![Reset Password](screenshots/reset-password.png)
- ![Events Homepage](screenshots/events-homepage.png)
- ![Event Details](screenshots/event-details.png)
- ![My Bookings](screenshots/my-bookings.png)
- ![Admin Dashboard](screenshots/admin-dashboard.png)
- ![Create Event](screenshots/create-event.png)
- ![Update Event](screenshots/update-event.png)

---

## Git Development Workflow

The project follows Test-Driven Development (TDD) with a feature branch workflow:

1. Create feature branch: `git checkout -b feature/phase-X-description`
2. Write tests first (RED phase)
3. Commit failing tests
4. Implement feature (GREEN phase)
5. Commit implementation
6. Refactor
7. Run full test suite
8. Merge to main after verification

### Commit History

```
c6835db feat: add React frontend with Tailwind CSS
0f99531 docs: add backend README with architecture, API docs, and setup instructions
f173e94 test: fix test database session handling and booking URL paths
c3c6677 feat: implement authentication, events, bookings, and full test suite
4b3fbf3 feat: add database models and Alembic migrations
9b8436f feat: add database configuration and SQLAlchemy setup
883a51a chore: initialize backend project structure
```

Each feature commit includes an AI co-author trailer where AI contributed.

---

## My AI Usage

### AI Tools Used
- **OpenCode (Nemotron 3.5 Super VL Free)**: Primary AI assistant for initial backend/frontend generation, TDD test suites, and debugging.
- **Google Antigravity (Gemini)**: Used to resolve Vite JSX/TS parse errors, fix `EventService` naive-vs-aware datetime handling, complete the password reset & admin delete/add-seats UI, add Vitest UI tests, capture live screenshots, and export raw session history.

Raw, unedited chat exports for both tools are stored in `prompts/` (`prompts/opencode_sessions.json` and `prompts/antigravity_session.jsonl`).

### What Each Tool Helped With

**OpenCode / Nemotron:**
- Backend project structure and FastAPI initialization
- SQLAlchemy model design (User, Event, Booking with relationships)
- Alembic migration creation
- Pydantic schema design for all request/response models
- Service layer business logic (auth, events, bookings)
- Repository layer database queries
- JWT security implementation (token creation, verification)
- FastAPI route handlers with dependency injection
- Pytest test suites (auth, events, bookings - 53 tests)
- Test fixtures with transaction rollback isolation
- Concurrency handling with SELECT FOR UPDATE
- React frontend with Vite, Tailwind CSS, React Router, Axios
- Auth context for frontend state management
- All 8 frontend pages (Login, Register, Events, Event Details, My Bookings, Admin Dashboard, Create Event, Update Event)
- Backend README.md documentation
- Root README.md documentation
- Git commit messages with AI co-author trailers
- Debugging dependency compatibility issues (passlib → bcrypt, AsyncClient → TestClient)

### How AI-Generated Suggestions Were Reviewed and Tested

1. **Code Review**: Every AI-generated code block was reviewed for correctness, security, and adherence to the assessment requirements before being committed
2. **Testing**: All backend code was tested via pytest (53 tests, all passing). Frontend was tested by running the dev server and verifying it compiles
3. **Iterative Fixes**: When AI suggestions had issues (e.g., passlib/bcrypt compatibility, AsyncClient context manager, Alembic database connection), they were identified through testing and fixed
4. **Security Review**: Password hashing, JWT handling, and authorization logic were carefully reviewed for security best practices

### What I Implemented or Modified Myself

- **PostgreSQL Installation**: Attempted multiple methods to install PostgreSQL (enterpriseDB installer, binary zip, portable versions) - ultimately installed a portable PostgreSQL 16 instance on a user-writable directory since admin privileges were unavailable
- **Database Setup**: Created `events_db` and `events_db_test` databases manually
- **Environment Configuration**: Created `.env` files with correct connection strings for the local PostgreSQL instance
- **Test Execution**: Ran all 53 backend tests and verified they pass with 91% coverage
- **Frontend Dev Server**: Verified the React frontend compiles and runs on port 5173
- **Git Workflow**: Managed all commits, branches, merges, and pushes to GitHub under the vaishnavip143 profile
- **Documentation**: Wrote the root README.md and backend README.md

### What I Learned from AI-Assisted Development

- AI is excellent at generating boilerplate code and standard patterns (CRUD operations, authentication flows, form validation)
- AI can make mistakes with library compatibility (passlib 1.7.4 doesn't work with bcrypt 5.x - needed to switch to bcrypt directly)
- AI-generated test fixtures need careful review for transaction management (commit vs flush in SQLAlchemy sessions)
- AI suggestions should always be verified by actually running the code and tests, not just reading them
- The TDD process (tests first, then implementation) works well with AI assistance - AI can generate both tests and implementation

### Limitations or Mistakes Identified in AI-Generated Suggestions

1. **passlib/bcrypt incompatibility**: AI suggested passlib[bcrypt]==1.1.7 which doesn't exist, and passlib 1.7.4 is incompatible with bcrypt 5.x. Fixed by using bcrypt directly.
2. **AsyncClient context manager**: AI suggested using httpx.AsyncClient as a sync context manager, which doesn't work. Fixed by using starlette TestClient.
3. **SQLAlchemy session commit in fixtures**: AI suggested using `db_session.commit()` in test fixtures, which ends the transaction and causes ObjectDeletedError. Fixed by using `flush()` instead.
4. **Alembic database connection**: Alembic requires a running PostgreSQL server for autogenerate. Created migration manually instead.
5. **Frontend backend URL**: The frontend needs `VITE_API_URL` environment variable to connect to the backend, which wasn't initially suggested by AI.

---

*Built as part of the Incubyte Technical Assessment*
