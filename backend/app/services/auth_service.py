"""Authentication service.

Implements password hashing, user registration, and authentication
business logic using bcrypt directly.
"""

import bcrypt

from app.repositories.user_repository import UserRepository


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

    def __init__(self, user_repo: UserRepository):
        self.user_repo = user_repo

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
