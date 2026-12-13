"""Pydantic schemas for events.

Validates request and response data for event management.
"""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class EventBase(BaseModel):
    """Shared event fields."""

    event_code: str = Field(..., min_length=1, max_length=50, description="Unique event code")
    name: str = Field(..., min_length=1, max_length=200, description="Event name")
    venue: str = Field(..., min_length=1, max_length=200, description="Event venue")
    category: str = Field(..., min_length=1, max_length=100, description="Event category")
    event_datetime: datetime = Field(..., description="Event date and time (UTC)")
    ticket_price: float = Field(..., ge=0, description="Ticket price (must be non-negative)")
    total_seats: int = Field(..., gt=0, description="Total seats (must be positive)")


class EventCreate(EventBase):
    """Request schema for creating an event."""


class EventUpdate(BaseModel):
    """Request schema for updating an event (all fields optional)."""

    event_code: Optional[str] = Field(None, min_length=1, max_length=50)
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    venue: Optional[str] = Field(None, min_length=1, max_length=200)
    category: Optional[str] = Field(None, min_length=1, max_length=100)
    event_datetime: Optional[datetime] = None
    ticket_price: Optional[float] = Field(None, ge=0)
    total_seats: Optional[int] = Field(None, gt=0)


class EventOut(EventBase):
    """Response schema for event data."""

    id: int
    available_seats: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class AddSeatsRequest(BaseModel):
    """Request schema for adding seats to an event."""

    seats: int = Field(..., gt=0, description="Number of seats to add (must be positive)")


class EventListResponse(BaseModel):
    """Paginated event list response."""

    events: list[EventOut]
    total: int
    page: int
    page_size: int
