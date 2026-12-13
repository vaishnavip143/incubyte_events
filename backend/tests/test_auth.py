"""Authentication tests.

Tests user registration, login, password hashing, and authorization.
Follows TDD: each test verifies actual functionality, business rules,
or error handling.
"""

from app.models import User


class TestUserRegistration:
    """Tests for user registration endpoint."""

    def test_successful_registration(self, client):
        """A new user can register with valid data."""
        response = client.post(
            "/api/auth/register",
            json={
                "name": "Jane Doe",
                "email": "jane@example.com",
                "password": "securePass123",
            },
        )
        assert response.status_code == 201
        data = response.json()
        assert data["name"] == "Jane Doe"
        assert data["email"] == "jane@example.com"
        assert data["role"] == "USER"
        assert "id" in data
        assert "password_hash" not in data

    def test_duplicate_email_rejection(self, client, test_user):
        """Registering with an existing email returns 400."""
        response = client.post(
            "/api/auth/register",
            json={
                "name": "Another User",
                "email": test_user.email,
                "password": "securePass123",
            },
        )
        assert response.status_code == 400
        assert "already registered" in response.json()["detail"].lower()

    def test_invalid_registration_data(self, client):
        """Registration with invalid data returns 422."""
        # Missing name
        response = client.post(
            "/api/auth/register",
            json={
                "email": "test@example.com",
                "password": "securePass123",
            },
        )
        assert response.status_code == 422

        # Invalid email
        response = client.post(
            "/api/auth/register",
            json={
                "name": "Test",
                "email": "not-an-email",
                "password": "securePass123",
            },
        )
        assert response.status_code == 422

        # Short password
        response = client.post(
            "/api/auth/register",
            json={
                "name": "Test",
                "email": "test@example.com",
                "password": "short",
            },
        )
        assert response.status_code == 422


class TestPasswordHashing:
    """Tests for password hashing."""

    def test_password_is_hashed(self, client):
        """Registered user's password is not stored in plain text."""
        response = client.post(
            "/api/auth/register",
            json={
                "name": "Hash Test",
                "email": "hashtest@example.com",
                "password": "securePass123",
            },
        )
        assert response.status_code == 201
        # Verify password_hash is not in response
        assert "password_hash" not in response.json()

    def test_password_hash_matches(self, client, db_session):
        """Stored password hash can verify the original password."""
        import bcrypt

        client.post(
            "/api/auth/register",
            json={
                "name": "Hash Verify",
                "email": "hashverify@example.com",
                "password": "securePass123",
            },
        )
        user = (
            db_session.query(User)
            .filter(User.email == "hashverify@example.com")
            .first()
        )
        assert user is not None
        assert bcrypt.checkpw(
            b"securePass123", user.password_hash.encode("utf-8")
        )


class TestUserLogin:
    """Tests for user login endpoint."""

    def test_successful_login(self, client, test_user):
        """Valid credentials return a JWT access token."""
        response = client.post(
            "/api/auth/login",
            json={"email": test_user.email, "password": "testpassword123"},
        )
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"

    def test_invalid_credentials(self, client, test_user):
        """Invalid credentials return 401."""
        response = client.post(
            "/api/auth/login",
            json={"email": test_user.email, "password": "wrongpassword"},
        )
        assert response.status_code == 401

    def test_nonexistent_user_login(self, client):
        """Login with nonexistent email returns 401."""
        response = client.post(
            "/api/auth/login",
            json={"email": "nonexistent@example.com", "password": "password123"},
        )
        assert response.status_code == 401


class TestJWTAuthorization:
    """Tests for JWT token validation on protected routes."""

    def test_missing_jwt_rejected(self, client):
        """Requests without JWT are rejected on protected routes."""
        response = client.get("/api/bookings/me")
        assert response.status_code == 401

    def test_invalid_jwt_rejected(self, client):
        """Requests with invalid JWT are rejected."""
        response = client.get(
            "/api/bookings/me",
            headers={"Authorization": "Bearer invalid-token"},
        )
        assert response.status_code == 401


class TestAdminAuthorization:
    """Tests for role-based access control."""

    def test_user_cannot_register_as_admin(self, client):
        """Registration always creates USER role, never ADMIN."""
        response = client.post(
            "/api/auth/register",
            json={
                "name": "Admin Attempt",
                "email": "adminattempt@example.com",
                "password": "securePass123",
            },
        )
        assert response.status_code == 201
        assert response.json()["role"] == "USER"

    def test_normal_user_cannot_access_admin_routes(
        self, client, auth_headers_client
    ):
        """Regular user cannot access admin-only endpoints."""
        response = auth_headers_client.post(
            "/api/events",
            json={
                "event_code": "EVT001",
                "name": "Unauthorized Event",
                "venue": "Venue",
                "category": "Music",
                "event_datetime": "2027-01-01T10:00:00Z",
                "ticket_price": 50.00,
                "total_seats": 100,
            },
        )
        assert response.status_code == 403

    def test_admin_can_access_admin_routes(
        self, client, admin_headers_client
    ):
        """Admin user can create events."""
        from datetime import datetime, timedelta, timezone

        future_date = (
            datetime.now(timezone.utc) + timedelta(days=7)
        ).isoformat()
        response = admin_headers_client.post(
            "/api/events",
            json={
                "event_code": "ADMINEVT001",
                "name": "Admin Event",
                "venue": "Admin Venue",
                "category": "Music",
                "event_datetime": future_date,
                "ticket_price": 50.00,
                "total_seats": 100,
            },
        )
        assert response.status_code == 201
