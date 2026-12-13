"""Event management routes.

Handles CRUD operations for events. Only ADMIN can create, update,
delete events, and add seats. All users can view events.
"""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.dependencies import get_current_admin_user
from app.database import get_db
from app.models import User
from app.schemas.event import (
    EventCreate,
    EventOut,
    EventUpdate,
    AddSeatsRequest,
    EventListResponse,
)
from app.services.event_service import EventService

router = APIRouter(prefix="/api/events", tags=["Events"])


def get_event_service(db: Session = Depends(get_db)) -> EventService:
    """Dependency that provides an EventService."""
    return EventService(db)


@router.post(
    "",
    response_model=EventOut,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new event (Admin only)",
)
def create_event(
    event_in: EventCreate,
    service: EventService = Depends(get_event_service),
    admin_user: User = Depends(get_current_admin_user),
):
    """Create a new event. Requires ADMIN role."""
    return service.create_event(event_in)


@router.get(
    "",
    response_model=EventListResponse,
    summary="List events with filtering and pagination",
)
def list_events(
    service: EventService = Depends(get_event_service),
    skip: int = Query(0, ge=0, description="Number of items to skip"),
    limit: int = Query(20, ge=1, le=100, description="Number of items per page"),
    search: Optional[str] = Query(None, description="Search by name, venue, or category"),
    venue: Optional[str] = Query(None, description="Filter by venue"),
    category: Optional[str] = Query(None, description="Filter by category"),
    start_date: Optional[datetime] = Query(None, description="Filter events starting from this date"),
    end_date: Optional[datetime] = Query(None, description="Filter events up to this date"),
    min_price: Optional[float] = Query(None, ge=0, description="Minimum ticket price"),
    max_price: Optional[float] = Query(None, ge=0, description="Maximum ticket price"),
    sort_by: str = Query("event_datetime", description="Field to sort by"),
    sort_order: str = Query("asc", description="Sort order: asc or desc"),
):
    """List events with optional filtering, sorting, and pagination."""
    return service.list_events(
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
    )


@router.get(
    "/search",
    response_model=EventListResponse,
    summary="Search events",
)
def search_events(
    service: EventService = Depends(get_event_service),
    search: Optional[str] = Query(None, description="Search query"),
    venue: Optional[str] = Query(None, description="Filter by venue"),
    category: Optional[str] = Query(None, description="Filter by category"),
    start_date: Optional[datetime] = Query(None, description="Start date filter"),
    end_date: Optional[datetime] = Query(None, description="End date filter"),
    min_price: Optional[float] = Query(None, ge=0, description="Minimum price"),
    max_price: Optional[float] = Query(None, ge=0, description="Maximum price"),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
):
    """Search events by name, venue, category, date range, and price range."""
    return service.list_events(
        skip=skip,
        limit=limit,
        search=search,
        venue=venue,
        category=category,
        start_date=start_date,
        end_date=end_date,
        min_price=min_price,
        max_price=max_price,
    )


@router.get(
    "/{event_id}",
    response_model=EventOut,
    summary="Get event by ID",
)
def get_event(
    event_id: int,
    service: EventService = Depends(get_event_service),
):
    """Get a specific event by its ID."""
    return service.get_event(event_id)


@router.put(
    "/{event_id}",
    response_model=EventOut,
    summary="Update an event (Admin only)",
)
def update_event(
    event_id: int,
    event_in: EventUpdate,
    service: EventService = Depends(get_event_service),
    admin_user: User = Depends(get_current_admin_user),
):
    """Update an event. Requires ADMIN role."""
    return service.update_event(event_id, event_in)


@router.delete(
    "/{event_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete an event (Admin only)",
)
def delete_event(
    event_id: int,
    service: EventService = Depends(get_event_service),
    admin_user: User = Depends(get_current_admin_user),
):
    """Delete an event. Requires ADMIN role."""
    service.delete_event(event_id)


@router.post(
    "/{event_id}/add-seats",
    response_model=EventOut,
    summary="Add seats to an event (Admin only)",
)
def add_seats(
    event_id: int,
    seats_request: AddSeatsRequest,
    service: EventService = Depends(get_event_service),
    admin_user: User = Depends(get_current_admin_user),
):
    """Add seats to an event. Requires ADMIN role."""
    return service.add_seats(event_id, seats_request)
