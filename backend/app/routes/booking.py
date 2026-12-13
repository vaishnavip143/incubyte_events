"""Ticket booking routes.

Handles ticket booking and cancellation endpoints.
"""

from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.dependencies import get_current_user
from app.database import get_db
from app.models import User
from app.schemas.booking import (
    BookingCreate,
    BookingOut,
    BookingCancelResponse,
)
from app.services.booking_service import BookingService

router = APIRouter(prefix="/api/bookings", tags=["Bookings"])


def get_booking_service(db: Session = Depends(get_db)) -> BookingService:
    """Dependency that provides a BookingService."""
    return BookingService(db)


@router.post(
    "/events/{event_id}/book",
    response_model=BookingOut,
    status_code=status.HTTP_201_CREATED,
    summary="Book tickets for an event",
)
def book_tickets(
    event_id: int,
    booking_in: BookingCreate,
    service: BookingService = Depends(get_booking_service),
    current_user: User = Depends(get_current_user),
):
    """Book tickets for an event. Requires authentication."""
    return service.book_tickets(
        user_id=current_user.id,
        event_id=event_id,
        booking_in=booking_in,
    )


@router.get(
    "/me",
    response_model=dict,
    summary="Get current user's bookings",
)
def get_my_bookings(
    service: BookingService = Depends(get_booking_service),
    current_user: User = Depends(get_current_user),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
):
    """Get the current authenticated user's bookings."""
    return service.get_user_bookings(
        user_id=current_user.id, skip=skip, limit=limit
    )


@router.post(
    "/{booking_id}/cancel",
    response_model=BookingCancelResponse,
    summary="Cancel a booking",
)
def cancel_booking(
    booking_id: int,
    service: BookingService = Depends(get_booking_service),
    current_user: User = Depends(get_current_user),
):
    """Cancel a booking. Only the owner can cancel."""
    return service.cancel_booking(
        booking_id=booking_id, user_id=current_user.id
    )
