"""Event service.

Implements event management business logic including:
- Creating events (admin only)
- Listing and searching events
- Updating and deleting events
- Adding seats
- Validation of event data and seat consistency
"""

from datetime import datetime, timezone
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.repositories.event_repository import EventRepository
from app.schemas.event import (
    EventCreate,
    EventOut,
    EventUpdate,
    AddSeatsRequest,
)


class EventService:
    """Event business logic service."""

    def __init__(self, db: Session):
        self.repo = EventRepository(db)

    @staticmethod
    def _ensure_utc(dt: datetime) -> datetime:
        """Normalize naive datetimes to UTC so comparisons never raise TypeError."""
        if dt.tzinfo is None:
            return dt.replace(tzinfo=timezone.utc)
        return dt

    def create_event(self, event_in: EventCreate) -> EventOut:
        """Create a new event.

        Validates:
        - Event code is unique
        - Event date is in the future
        - Ticket price and seats are valid
        """
        # Check for duplicate event code
        if self.repo.get_by_event_code(event_in.event_code):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Event code '{event_in.event_code}' already exists",
            )

        # Validate event date is in the future
        event_dt = self._ensure_utc(event_in.event_datetime)
        if event_dt <= datetime.now(timezone.utc):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Event date must be in the future",
            )

        event = self.repo.create(
            event_code=event_in.event_code,
            name=event_in.name,
            venue=event_in.venue,
            category=event_in.category,
            event_datetime=event_dt,
            ticket_price=event_in.ticket_price,
            total_seats=event_in.total_seats,
        )
        return EventOut.model_validate(event)

    def get_event(self, event_id: int) -> EventOut:
        """Get an event by ID."""
        event = self.repo.get_by_id(event_id)
        if not event:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found",
            )
        return EventOut.model_validate(event)

    def list_events(
        self,
        skip: int = 0,
        limit: int = 20,
        search: Optional[str] = None,
        venue: Optional[str] = None,
        category: Optional[str] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        min_price: Optional[float] = None,
        max_price: Optional[float] = None,
        sort_by: str = "event_datetime",
        sort_order: str = "asc",
        upcoming_only: bool = False,
    ):
        """List events with filtering, sorting, and pagination."""
        events, total = self.repo.get_all(
            skip=skip,
            limit=limit,
            search=search,
            venue=venue,
            category=category,
            start_date=start_date,
            end_date=end_date,
            min_price=min_price,
            max_price=max_price,
            sort_by=sort_by,
            sort_order=sort_order,
            upcoming_only=upcoming_only,
        )
        return {
            "events": [EventOut.model_validate(e) for e in events],
            "total": total,
            "page": (skip // limit) + 1 if limit else 1,
            "page_size": limit,
        }

    def update_event(self, event_id: int, event_in: EventUpdate) -> EventOut:
        """Update an event.

        Validates:
        - Event exists
        - New event code is unique (if changing)
        - New event date is in the future (if changing)
        - Available seats don't drop below existing bookings (if reducing total_seats)
        """
        event = self.repo.get_by_id(event_id)
        if not event:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found",
            )

        update_data = event_in.model_dump(exclude_unset=True)

        # Check duplicate event code
        if "event_code" in update_data:
            existing = self.repo.get_by_event_code(update_data["event_code"])
            if existing and existing.id != event_id:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Event code '{update_data['event_code']}' already exists",
                )

        # Validate event date
        if "event_datetime" in update_data:
            event_dt = self._ensure_utc(update_data["event_datetime"])
            if event_dt <= datetime.now(timezone.utc):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Event date must be in the future",
                )
            update_data["event_datetime"] = event_dt

        # Prevent reducing total_seats below booked seats
        if "total_seats" in update_data:
            booked_tickets = sum(
                b.tickets for b in event.bookings if b.status.value == "CONFIRMED"
            )
            if update_data["total_seats"] < booked_tickets:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=(
                        f"Cannot reduce total seats to {update_data['total_seats']}. "
                        f"{booked_tickets} seats are already booked."
                    ),
                )
            # Adjust available_seats proportionally
            seat_diff = update_data["total_seats"] - event.total_seats
            event.available_seats = max(0, event.available_seats + seat_diff)

        updated_event = self.repo.update(event, update_data)
        return EventOut.model_validate(updated_event)

    def delete_event(self, event_id: int) -> None:
        """Delete an event.

        Prevents deletion if the event has confirmed bookings.
        """
        event = self.repo.get_by_id(event_id)
        if not event:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found",
            )

        confirmed_bookings = [
            b for b in event.bookings if b.status.value == "CONFIRMED"
        ]
        if confirmed_bookings:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Cannot delete event with {len(confirmed_bookings)} "
                    "confirmed booking(s). Cancel bookings first."
                ),
            )

        self.repo.delete(event)

    def add_seats(self, event_id: int, seats_request: AddSeatsRequest) -> EventOut:
        """Add seats to an event.

        Validates:
        - Event exists
        - Seat count is positive
        """
        event = self.repo.get_by_id(event_id)
        if not event:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found",
            )

        updated_event = self.repo.add_seats(event, seats_request.seats)
        return EventOut.model_validate(updated_event)
