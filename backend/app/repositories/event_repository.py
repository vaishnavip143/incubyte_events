"""Event repository for database operations.

Handles all database queries related to the Event entity.
"""

from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import and_, or_
from sqlalchemy.orm import Session

from app.models import Event


class EventRepository:
    """Repository for Event database operations."""

    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, event_id: int) -> Optional[Event]:
        """Get an event by its ID."""
        return self.db.query(Event).filter(Event.id == event_id).first()

    def get_by_event_code(self, event_code: str) -> Optional[Event]:
        """Get an event by its unique event code."""
        return self.db.query(Event).filter(Event.event_code == event_code).first()

    def get_all(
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
        """Get events with optional filtering, sorting, and pagination.

        Returns a tuple of (events_list, total_count).
        """
        query = self.db.query(Event)

        if upcoming_only:
            query = query.filter(Event.event_datetime > datetime.now(timezone.utc))

        # Search by name or venue or category (case-insensitive)
        if search:
            search_term = f"%{search}%"
            query = query.filter(
                or_(
                    Event.name.ilike(search_term),
                    Event.venue.ilike(search_term),
                    Event.category.ilike(search_term),
                )
            )

        if venue:
            query = query.filter(Event.venue.ilike(f"%{venue}%"))

        if category:
            query = query.filter(Event.category.ilike(f"%{category}%"))

        if start_date:
            query = query.filter(Event.event_datetime >= start_date)

        if end_date:
            query = query.filter(Event.event_datetime <= end_date)

        if min_price is not None:
            query = query.filter(Event.ticket_price >= min_price)

        if max_price is not None:
            query = query.filter(Event.ticket_price <= max_price)

        total = query.count()

        # Sorting
        sort_column = getattr(Event, sort_by, Event.event_datetime)
        if sort_order == "desc":
            query = query.order_by(sort_column.desc())
        else:
            query = query.order_by(sort_column.asc())

        events = query.offset(skip).limit(limit).all()
        return events, total

    def create(
        self,
        event_code: str,
        name: str,
        venue: str,
        category: str,
        event_datetime: datetime,
        ticket_price: float,
        total_seats: int,
    ) -> Event:
        """Create a new event."""
        event = Event(
            event_code=event_code,
            name=name,
            venue=venue,
            category=category,
            event_datetime=event_datetime,
            ticket_price=ticket_price,
            total_seats=total_seats,
            available_seats=total_seats,
        )
        self.db.add(event)
        self.db.commit()
        self.db.refresh(event)
        return event

    def update(self, event: Event, update_data: dict) -> Event:
        """Update an event with the given data."""
        for key, value in update_data.items():
            setattr(event, key, value)
        self.db.commit()
        self.db.refresh(event)
        return event

    def delete(self, event: Event) -> None:
        """Delete an event."""
        self.db.delete(event)
        self.db.commit()

    def add_seats(self, event: Event, seats: int) -> Event:
        """Add seats to an event (increases both total and available seats)."""
        event.total_seats += seats
        event.available_seats += seats
        self.db.commit()
        self.db.refresh(event)
        return event
