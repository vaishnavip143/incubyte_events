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


class TestPasswordReset:
    """Tests for forgot-password and reset-password endpoints."""

    def test_forgot_password_existing_user_creates_token(self, client, db_session, test_user):
        """Requesting password reset for an existing email creates a valid token."""
        from app.models import PasswordReset

        response = client.post(
            "/api/auth/forgot-password",
            json={"email": test_user.email},
        )
        assert response.status_code == 200
        assert "message" in response.json()

        reset_record = (
            db_session.query(PasswordReset)
            .filter(PasswordReset.user_id == test_user.id)
            .first()
        )
        assert reset_record is not None
        assert reset_record.used == 0
        assert reset_record.is_valid() is True

    def test_forgot_password_nonexistent_email_still_returns_200(self, client, db_session):
        """Unknown email returns 200 to prevent email enumeration."""
        from app.models import PasswordReset

        response = client.post(
            "/api/auth/forgot-password",
            json={"email": "nobody@example.com"},
        )
        assert response.status_code == 200
        assert db_session.query(PasswordReset).count() == 0

    def test_reset_password_success_and_token_single_use(self, client, db_session, test_user):
        """Valid reset token updates password, allows new login, and cannot be reused."""
        from app.models import PasswordReset

        client.post("/api/auth/forgot-password", json={"email": test_user.email})
        reset_record = (
            db_session.query(PasswordReset)
            .filter(PasswordReset.user_id == test_user.id)
            .first()
        )
        assert reset_record is not None

        reset_resp = client.post(
            "/api/auth/reset-password",
            json={"token": reset_record.token, "new_password": "newSecurePass123"},
        )
        assert reset_resp.status_code == 200

        # Old password no longer works
        old_login = client.post(
            "/api/auth/login",
            json={"email": test_user.email, "password": "testpassword123"},
        )
        assert old_login.status_code == 401

        # New password works
        new_login = client.post(
            "/api/auth/login",
            json={"email": test_user.email, "password": "newSecurePass123"},
        )
        assert new_login.status_code == 200
        assert "access_token" in new_login.json()

        # Reusing the same token is rejected
        reuse_resp = client.post(
            "/api/auth/reset-password",
            json={"token": reset_record.token, "new_password": "anotherPass123"},
        )
        assert reuse_resp.status_code == 400

    def test_reset_password_expired_token_rejected(self, client, db_session, test_user):
        """Expired reset tokens are rejected with 400."""
        from datetime import datetime, timedelta, timezone
        from app.models import PasswordReset

        expired_record = PasswordReset(
            user_id=test_user.id,
            token="expired-token-123",
            expires_at=datetime.now(timezone.utc) - timedelta(minutes=5),
            used=0,
        )
        db_session.add(expired_record)
        db_session.flush()

        response = client.post(
            "/api/auth/reset-password",
            json={"token": "expired-token-123", "new_password": "newSecurePass123"},
        )
        assert response.status_code == 400

    def test_reset_password_invalid_token_and_short_password(self, client):
        """Invalid token returns 400 and short password returns 422."""
        bad_token = client.post(
            "/api/auth/reset-password",
            json={"token": "does-not-exist", "new_password": "newSecurePass123"},
        )
        assert bad_token.status_code == 400

        short_pw = client.post(
            "/api/auth/reset-password",
            json={"token": "any-token", "new_password": "short"},
        )
        assert short_pw.status_code == 422
