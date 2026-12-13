"""Booking service.

Implements ticket booking and cancellation business logic with
concurrency control using PostgreSQL row-level locking.

Key business rules:
1. User must be authenticated to book
2. Ticket count must be a whole number >= 1
3. Ticket count must not exceed available seats
4. Past events cannot be booked
5. Available seats decrease after successful booking
6. A booking record is created for every successful booking
7. Total price = ticket price at booking time * quantity
8. Booking date/time is stored
9. Initial status is CONFIRMED

Cancellation rules:
1. Only the booking owner can cancel
2. Cancellation must be before the event starts
3. A booking cannot be cancelled twice
4. Status is marked CANCELLED
5. Booked tickets are returned to available seats
6. Cancellation never increases seats beyond total seats
"""

from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models import Booking, Event
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository
from app.schemas.booking import (
    BookingCreate,
    BookingOut,
    BookingCancelResponse,
)


class BookingService:
    """Booking business logic service with concurrency control."""

    def __init__(self, db: Session):
        self.db = db
        self.booking_repo = BookingRepository(db)
        self.event_repo = EventRepository(db)

    def book_tickets(
        self, user_id: int, event_id: int, booking_in: BookingCreate
    ) -> BookingOut:
        """Book tickets for an event.

        Uses PostgreSQL row-level locking (SELECT FOR UPDATE) to prevent
        overselling when multiple users book simultaneously.

        Business rules:
        - Event must exist
        - Event must not be in the past
        - Ticket count must not exceed available seats
        - Available seats are atomically decremented
        - Booking record is created atomically with seat reduction
        """
        # Lock the event row to prevent concurrent overselling
        event = (
            self.db.query(Event)
            .filter(Event.id == event_id)
            .with_for_update()
            .first()
        )

        if not event:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found",
            )

        # Check event is not in the past
        now = datetime.now(timezone.utc)
        event_dt = event.event_datetime
        if event_dt.tzinfo is None:
            event_dt = event_dt.replace(tzinfo=timezone.utc)
        if event_dt <= now:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot book tickets for a past event",
            )

        # Check available seats
        tickets_requested = booking_in.tickets
        if tickets_requested > event.available_seats:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Only {event.available_seats} seat(s) available, "
                    f"requested {tickets_requested}"
                ),
            )

        # Calculate total price using ticket price at booking time
        total_price = float(event.ticket_price) * tickets_requested

        # Atomically: reduce available seats and create booking
        event.available_seats -= tickets_requested

        booking = self.booking_repo.create(
            user_id=user_id,
            event_id=event_id,
            tickets=tickets_requested,
            total_price=total_price,
            status="CONFIRMED",
        )

        self.db.commit()
        self.db.refresh(booking)
        return BookingOut.model_validate(booking)

    def get_user_bookings(self, user_id: int, skip: int = 0, limit: int = 20):
        """Get bookings for a user."""
        bookings, total = self.booking_repo.get_by_user(
            user_id=user_id, skip=skip, limit=limit
        )
        return {
            "bookings": [BookingOut.model_validate(b) for b in bookings],
            "total": total,
        }

    def cancel_booking(
        self, booking_id: int, user_id: int
    ) -> BookingCancelResponse:
        """Cancel a booking.

        Business rules:
        - Only the booking owner can cancel
        - Cancellation must be before the event starts
        - A booking cannot be cancelled twice
        - Seats are restored atomically
        - Cancellation never increases seats beyond total seats
        """
        # Lock both booking and event rows
        booking = (
            self.db.query(Booking)
            .filter(Booking.id == booking_id)
            .with_for_update()
            .first()
        )

        if not booking:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Booking not found",
            )

        # Check ownership
        if booking.user_id != user_id:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only the booking owner can cancel this booking",
            )

        # Check not already cancelled
        if booking.status.value == "CANCELLED":
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Booking is already cancelled",
            )

        # Lock the event row
        event = (
            self.db.query(Event)
            .filter(Event.id == booking.event_id)
            .with_for_update()
            .first()
        )

        if not event:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found",
            )

        # Check event hasn't started
        now = datetime.now(timezone.utc)
        event_dt = event.event_datetime
        if event_dt.tzinfo is None:
            event_dt = event_dt.replace(tzinfo=timezone.utc)
        if event_dt <= now:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot cancel booking for an event that has already started",
            )

        # Atomically restore seats (never exceed total seats)
        seats_to_restore = booking.tickets
        new_available = min(event.total_seats, event.available_seats + seats_to_restore)
        event.available_seats = new_available

        # Mark booking as cancelled
        booking.status = "CANCELLED"

        self.db.commit()
        self.db.refresh(booking)

        return BookingCancelResponse(
            message="Booking cancelled successfully",
            booking_id=booking.id,
            status=booking.status.value,
            seats_restored=seats_to_restore,
        )
