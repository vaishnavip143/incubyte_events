"""Password reset repository for database operations.

Handles all database queries related to password reset tokens.
"""

from datetime import datetime, timezone
from typing import Optional

from sqlalchemy.orm import Session

from app.models import PasswordReset


class PasswordResetRepository:
    """Repository for PasswordReset database operations."""

    def __init__(self, db: Session):
        self.db = db

    def create(
        self, user_id: int, token: str, expires_at: datetime
    ) -> PasswordReset:
        """Create a new password reset token."""
        password_reset = PasswordReset(
            user_id=user_id,
            token=token,
            expires_at=expires_at,
        )
        self.db.add(password_reset)
        self.db.commit()
        self.db.refresh(password_reset)
        return password_reset

    def get_by_token(self, token: str) -> Optional[PasswordReset]:
        """Get a password reset record by token."""
        return (
            self.db.query(PasswordReset)
            .filter(PasswordReset.token == token)
            .first()
        )

    def mark_as_used(self, password_reset: PasswordReset) -> None:
        """Mark a password reset token as used."""
        password_reset.used = True
        self.db.commit()
        self.db.refresh(password_reset)

    def delete_expired(self) -> int:
        """Delete all expired password reset tokens. Returns count deleted."""
        now = datetime.now(timezone.utc)
        deleted = (
            self.db.query(PasswordReset)
            .filter(PasswordReset.expires_at < now)
            .delete(synchronize_session=False)
        )
        self.db.commit()
        return deleted
