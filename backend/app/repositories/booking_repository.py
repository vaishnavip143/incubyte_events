"""Booking repository for database operations.

Handles all database queries related to the Booking entity.
"""

from typing import Optional

from sqlalchemy.orm import Session, joinedload

from app.models import Booking


class BookingRepository:
    """Repository for Booking database operations."""

    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, booking_id: int) -> Optional[Booking]:
        """Get a booking by its ID."""
        return self.db.query(Booking).filter(Booking.id == booking_id).first()

    def get_by_user(
        self, user_id: int, skip: int = 0, limit: int = 20
    ):
        """Get bookings for a user."""
        query = (
            self.db.query(Booking)
            .options(joinedload(Booking.event))
            .filter(Booking.user_id == user_id)
            .order_by(Booking.booked_at.desc())
        )
        total = query.count()
        bookings = query.offset(skip).limit(limit).all()
        return bookings, total

    def create(
        self,
        user_id: int,
        event_id: int,
        tickets: int,
        total_price: float,
        status: str = "CONFIRMED",
    ) -> Booking:
        """Create a new booking."""
        booking = Booking(
            user_id=user_id,
            event_id=event_id,
            tickets=tickets,
            total_price=total_price,
            status=status,
        )
        self.db.add(booking)
        self.db.commit()
        self.db.refresh(booking)
        return booking

    def update(self, booking: Booking, update_data: dict) -> Booking:
        """Update a booking with the given data."""
        for key, value in update_data.items():
            setattr(booking, key, value)
        self.db.commit()
        self.db.refresh(booking)
        return booking

    def delete(self, booking: Booking) -> None:
        """Delete a booking."""
        self.db.delete(booking)
        self.db.commit()
