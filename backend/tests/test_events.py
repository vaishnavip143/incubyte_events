"""Event management tests.

Tests event creation, listing, searching, updating, deletion, and seat
management. Follows TDD principles.
"""

from datetime import datetime, timedelta, timezone


class TestEventCreation:
    """Tests for event creation endpoint."""

    def test_admin_can_create_event(self, client, admin_headers_client):
        """Admin can create a new event with valid data."""
        future = datetime.now(timezone.utc) + timedelta(days=7)
        response = client.post(
            "/api/events",
            json={
                "event_code": "CONCERT2024",
                "name": "Rock Concert",
                "venue": "City Stadium",
                "category": "Music",
                "event_datetime": future.isoformat(),
                "ticket_price": 75.00,
                "total_seats": 200,
            },
        )
        assert response.status_code == 201
        data = response.json()
        assert data["event_code"] == "CONCERT2024"
        assert data["name"] == "Rock Concert"
        assert data["available_seats"] == 200

    def test_admin_can_create_event_with_naive_datetime(
        self, client, admin_headers_client
    ):
        """Admin can create an event when datetime-local sends a naive ISO string."""
        future_naive = (datetime.now(timezone.utc) + timedelta(days=7)).strftime(
            "%Y-%m-%dT%H:%M"
        )
        response = client.post(
            "/api/events",
            json={
                "event_code": "NAIVE2026",
                "name": "Comedy Live",
                "venue": "Pune",
                "category": "Comedy",
                "event_datetime": future_naive,
                "ticket_price": 20.00,
                "total_seats": 100,
            },
        )
        assert response.status_code == 201
        assert response.json()["event_code"] == "NAIVE2026"

    def test_normal_user_cannot_create_event(
        self, client, auth_headers_client
    ):
        """Regular user cannot create events (403)."""
        future = datetime.now(timezone.utc) + timedelta(days=7)
        response = client.post(
            "/api/events",
            json={
                "event_code": "USER001",
                "name": "User Event",
                "venue": "Venue",
                "category": "Music",
                "event_datetime": future.isoformat(),
                "ticket_price": 50.00,
                "total_seats": 100,
            },
        )
        assert response.status_code == 403

    def test_duplicate_event_code_rejection(
        self, client, admin_headers_client, test_event
    ):
        """Creating an event with duplicate code returns 400."""
        future = datetime.now(timezone.utc) + timedelta(days=7)
        response = client.post(
            "/api/events",
            json={
                "event_code": test_event.event_code,
                "name": "Duplicate Event",
                "venue": "Venue",
                "category": "Music",
                "event_datetime": future.isoformat(),
                "ticket_price": 50.00,
                "total_seats": 50,
            },
        )
        assert response.status_code == 400
        assert "already exists" in response.json()["detail"].lower()

    def test_invalid_event_data(self, client, admin_headers_client):
        """Invalid event data returns 422."""
        # Past event date
        past = datetime.now(timezone.utc) - timedelta(days=1)
        response = client.post(
            "/api/events",
            json={
                "event_code": "PAST001",
                "name": "Past Event",
                "venue": "Venue",
                "category": "Music",
                "event_datetime": past.isoformat(),
                "ticket_price": 50.00,
                "total_seats": 100,
            },
        )
        assert response.status_code == 400

        # Negative price
        future = datetime.now(timezone.utc) + timedelta(days=7)
        response = client.post(
            "/api/events",
            json={
                "event_code": "NEGPRICE",
                "name": "Negative Price",
                "venue": "Venue",
                "category": "Music",
                "event_datetime": future.isoformat(),
                "ticket_price": -10.00,
                "total_seats": 100,
            },
        )
        assert response.status_code == 422

        # Zero seats
        response = client.post(
            "/api/events",
            json={
                "event_code": "ZEROSEATS",
                "name": "Zero Seats",
                "venue": "Venue",
                "category": "Music",
                "event_datetime": future.isoformat(),
                "ticket_price": 50.00,
                "total_seats": 0,
            },
        )
        assert response.status_code == 422


class TestEventListing:
    """Tests for event listing endpoint."""

    def test_event_listing(self, client, admin_headers_client, test_event):
        """Events can be listed."""
        response = client.get("/api/events")
        assert response.status_code == 200
        data = response.json()
        assert "events" in data
        assert "total" in data
        assert data["total"] >= 1

    def test_pagination(self, client, admin_headers_client):
        """Event listing supports pagination."""
        # Create multiple events
        for i in range(5):
            future = datetime.now(timezone.utc) + timedelta(days=i + 1)
            client.post(
                "/api/events",
                json={
                    "event_code": f"PAGE{i:03d}",
                    "name": f"Page Event {i}",
                    "venue": "Venue",
                    "category": "Music",
                    "event_datetime": future.isoformat(),
                    "ticket_price": 50.00,
                    "total_seats": 100,
                },
            )

        response = client.get("/api/events?limit=2&skip=0")
        assert response.status_code == 200
        data = response.json()
        assert len(data["events"]) == 2

    def test_upcoming_only_excludes_past_events(
        self, client, test_event, test_past_event
    ):
        """Passing upcoming_only=true excludes events in the past."""
        response = client.get("/api/events?upcoming_only=true")
        assert response.status_code == 200
        ids = [e["id"] for e in response.json()["events"]]
        assert test_event.id in ids
        assert test_past_event.id not in ids

    def test_book_via_events_route_alias(
        self, client, auth_headers_client, test_event
    ):
        """POST /api/events/{id}/book works alongside /api/bookings/events/{id}/book."""
        response = client.post(
            f"/api/events/{test_event.id}/book",
            json={"tickets": 2},
        )
        assert response.status_code == 201
        data = response.json()
        assert data["tickets"] == 2
        assert data["event_name"] == test_event.name


class TestEventSearch:
    """Tests for event searching and filtering."""

    def test_search_by_name(self, client, admin_headers_client, test_event):
        """Searching by event name returns matching events."""
        response = client.get(f"/api/events/search?q={test_event.name[:4]}")
        assert response.status_code == 200
        data = response.json()
        assert data["total"] >= 1
        assert any(e["id"] == test_event.id for e in data["events"])

    def test_search_by_venue(self, client, admin_headers_client, test_event):
        """Searching by venue returns matching events."""
        response = client.get(
            f"/api/events/search?venue={test_event.venue}"
        )
        assert response.status_code == 200
        data = response.json()
        assert data["total"] >= 1

    def test_search_by_category(self, client, admin_headers_client, test_event):
        """Searching by category returns matching events."""
        response = client.get(
            f"/api/events/search?category={test_event.category}"
        )
        assert response.status_code == 200
        data = response.json()
        assert data["total"] >= 1

    def test_date_range_filtering(self, client, admin_headers_client):
        """Filtering by date range returns events within range."""
        future = datetime.now(timezone.utc) + timedelta(days=7)
        response = client.get(
            f"/api/events/search?start_date={future.strftime('%Y-%m-%dT%H:%M:%S')}"
        )
        assert response.status_code == 200

    def test_price_range_filtering(self, client, admin_headers_client):
        """Filtering by price range returns events within range."""
        response = client.get("/api/events/search?min_price=10&max_price=100")
        assert response.status_code == 200


class TestEventUpdate:
    """Tests for event update endpoint."""

    def test_admin_can_update_event(
        self, client, admin_headers_client, test_event
    ):
        """Admin can update an event."""
        response = client.put(
            f"/api/events/{test_event.id}",
            json={"name": "Updated Event Name"},
        )
        assert response.status_code == 200
        assert response.json()["name"] == "Updated Event Name"

    def test_normal_user_cannot_update_event(
        self, client, auth_headers_client, test_event
    ):
        """Regular user cannot update events (403)."""
        response = client.put(
            f"/api/events/{test_event.id}",
            json={"name": "Hacked Name"},
        )
        assert response.status_code == 403

    def test_update_nonexistent_event(self, client, admin_headers_client):
        """Updating a nonexistent event returns 404."""
        response = client.put(
            "/api/events/99999",
            json={"name": "Does Not Exist"},
        )
        assert response.status_code == 404

    def test_duplicate_event_code_on_update(
        self, client, admin_headers_client, db_session, test_event
    ):
        """Updating to a duplicate event code returns 400."""
        from app.models import Event
    
        # Create a second event
        future = datetime.now(timezone.utc) + timedelta(days=7)
        event2 = Event(
            event_code="EVT002",
            name="Second Event",
            venue="Venue",
            category="Music",
            event_datetime=future,
            ticket_price=50.00,
            total_seats=100,
            available_seats=100,
        )
        db_session.add(event2)
        db_session.commit()
    
        # Try to update event2 with test_event's code
        response = client.put(
            f"/api/events/{event2.id}",
            json={"event_code": test_event.event_code},
        )
        assert response.status_code == 400


class TestEventDelete:
    """Tests for event deletion endpoint."""

    def test_admin_can_delete_event(
        self, client, admin_headers_client, db_session
    ):
        """Admin can delete an event without bookings."""
        from app.models import Event

        future = datetime.now(timezone.utc) + timedelta(days=7)
        event = Event(
            event_code="DEL001",
            name="To Be Deleted",
            venue="Venue",
            category="Music",
            event_datetime=future,
            ticket_price=50.00,
            total_seats=50,
            available_seats=50,
        )
        db_session.add(event)
        db_session.commit()

        response = client.delete(f"/api/events/{event.id}")
        assert response.status_code == 204

    def test_cannot_delete_event_with_bookings(
        self, client, admin_headers_client, test_event, db_session, test_user
    ):
        """Cannot delete an event with confirmed bookings."""
        from app.models import Booking

        # Create a confirmed booking for the event
        booking = Booking(
            user_id=test_user.id,
            event_id=test_event.id,
            tickets=2,
            total_price=100.00,
            status="CONFIRMED",
        )
        db_session.add(booking)
        db_session.commit()

        response = client.delete(f"/api/events/{test_event.id}")
        assert response.status_code == 400


class TestAddSeats:
    """Tests for adding seats to an event."""

    def test_admin_can_add_seats(
        self, client, admin_headers_client, test_event
    ):
        """Admin can add seats to an event."""
        response = client.post(
            f"/api/events/{test_event.id}/add-seats",
            json={"seats": 50},
        )
        assert response.status_code == 200
        assert response.json()["available_seats"] == 150  # 100 + 50

    def test_normal_user_cannot_add_seats(
        self, client, auth_headers_client, test_event
    ):
        """Regular user cannot add seats (403)."""
        response = client.post(
            f"/api/events/{test_event.id}/add-seats",
            json={"seats": 50},
        )
        assert response.status_code == 403

    def test_invalid_seat_count(self, client, admin_headers_client, test_event):
        """Adding zero or negative seats returns 422."""
        response = client.post(
            f"/api/events/{test_event.id}/add-seats",
            json={"seats": 0},
        )
        assert response.status_code == 422
