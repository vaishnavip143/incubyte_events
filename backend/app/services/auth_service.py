"""Authentication service.

Implements password hashing, user registration, authentication,
and password reset business logic using bcrypt directly.
"""

import uuid
from datetime import datetime, timedelta, timezone

import bcrypt
from fastapi import HTTPException, status

from app.models import PasswordReset
from app.repositories.password_reset_repository import PasswordResetRepository
from app.repositories.user_repository import UserRepository

RESET_TOKEN_EXPIRE_MINUTES = 60  # Password reset tokens expire after 1 hour


def hash_password(password: str) -> str:
    """Hash a plain-text password using bcrypt.

    Returns the hash as a UTF-8 string.
    """
    pw_bytes = password.encode("utf-8")
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(pw_bytes, salt)
    return hashed.decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain-text password against a bcrypt hash."""
    pw_bytes = plain_password.encode("utf-8")
    hash_bytes = hashed_password.encode("utf-8")
    return bcrypt.checkpw(pw_bytes, hash_bytes)


class AuthService:
    """Authentication business logic service."""

    def __init__(self, user_repo: UserRepository, password_reset_repo: PasswordResetRepository):
        self.user_repo = user_repo
        self.password_reset_repo = password_reset_repo

    def register_user(self, name: str, email: str, password: str):
        """Register a new user.

        Users are always created with the USER role. ADMIN role can only
        be assigned through database migrations or admin scripts, never
        through public registration.

        Raises:
            ValueError: If email is already registered.
        """
        if self.user_repo.get_by_email(email):
            raise ValueError("Email already registered")

        password_hash = hash_password(password)
        # Role is always USER for self-registration
        return self.user_repo.create(name=name, email=email, password_hash=password_hash)

    def authenticate_user(self, email: str, password: str):
        """Authenticate a user by email and password.

        Returns the User object if credentials are valid, None otherwise.
        """
        user = self.user_repo.get_by_email(email)
        if not user:
            return None
        if not verify_password(password, user.password_hash):
            return None
        return user

    def forgot_password(self, email: str) -> bool:
        """Request a password reset.

        Generates a reset token and stores it in the database. In production,
        this token would be emailed to the user. For security, we always
        return True even if the email doesn't exist (to prevent email
        enumeration attacks).

        Args:
            email: User's email address.

        Returns:
            True always (to prevent email enumeration).
        """
        user = self.user_repo.get_by_email(email)
        if not user:
            return True  # Don't reveal whether email exists

        # Generate a secure random token
        token = str(uuid.uuid4())
        expires_at = datetime.now(timezone.utc) + timedelta(
            minutes=RESET_TOKEN_EXPIRE_MINUTES
        )

        self.password_reset_repo.create(
            user_id=user.id,
            token=token,
            expires_at=expires_at,
        )

        # In production, send an email with the reset link here
        # For development, log the token
        import logging

        logging.info(f"Password reset token for {email}: {token}")

        return True

    def reset_password(self, token: str, new_password: str) -> bool:
        """Reset a user's password using a valid reset token.

        Args:
            token: The reset token.
            new_password: The new password to set.

        Returns:
            True if the password was reset successfully.

        Raises:
            HTTPException: If token is invalid, expired, or already used.
        """
        password_reset = self.password_reset_repo.get_by_token(token)

        if not password_reset:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired reset token",
            )

        if not password_reset.is_valid():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Token is expired or has already been used",
            )

        # Update user's password
        user = self.user_repo.get_by_id(password_reset.user_id)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found",
            )

        user.password_hash = hash_password(new_password)
        self.user_repo.db.commit()

        # Mark token as used
        self.password_reset_repo.mark_as_used(password_reset)

        return True
