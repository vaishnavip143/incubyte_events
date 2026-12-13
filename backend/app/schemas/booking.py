"""Pydantic schemas for bookings.

Validates request and response data for ticket bookings.
"""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class BookingBase(BaseModel):
    """Shared booking fields."""

    tickets: int = Field(..., ge=1, description="Number of tickets (must be at least 1)")


class BookingCreate(BookingBase):
    """Request schema for creating a booking."""


class BookingOut(BookingBase):
    """Response schema for booking data."""

    id: int
    user_id: int
    event_id: int
    total_price: float
    status: str
    booked_at: datetime
    created_at: datetime
    updated_at: Optional[datetime] = None
    event_name: Optional[str] = None
    event_venue: Optional[str] = None
    event_datetime: Optional[datetime] = None

    model_config = {"from_attributes": True}


class BookingCancelResponse(BaseModel):
    """Response schema for booking cancellation."""

    message: str
    booking_id: int
    status: str
    seats_restored: int
