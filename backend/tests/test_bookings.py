"""Ticket booking tests.

Tests booking business rules, cancellation, and concurrency.
Follows TDD principles.
"""

from datetime import datetime, timedelta, timezone


class TestBookingCreation:
    """Tests for ticket booking endpoint."""

    def test_successful_booking(
        self, client, auth_headers_client, test_event, db_session
    ):
        """A user can book tickets for an available event."""
        response = client.post(
            f"/api/bookings/events/{test_event.id}/book",
            json={"tickets": 2},
        )
        assert response.status_code == 201
        data = response.json()
        assert data["tickets"] == 2
        assert data["status"] == "CONFIRMED"
        assert data["total_price"] == float(test_event.ticket_price) * 2
        assert "booked_at" in data

    def test_multiple_ticket_booking(
        self, client, auth_headers_client, test_event
    ):
        """Booking multiple tickets works correctly."""
        response = client.post(
            f"/api/bookings/events/{test_event.id}/book",
            json={"tickets": 5},
        )
        assert response.status_code == 201
        assert response.json()["tickets"] == 5

    def test_one_ticket_booking(
        self, client, auth_headers_client, test_event
    ):
        """Booking a single ticket works."""
        response = client.post(
            f"/api/bookings/events/{test_event.id}/book",
            json={"tickets": 1},
        )
        assert response.status_code == 201
        assert response.json()["tickets"] == 1

    def test_booking_all_available_tickets(
        self, client, auth_headers_client, test_event, db_session
    ):
        """Booking all available seats works."""
        # Reduce available seats to match
        test_event.available_seats = 3
        db_session.commit()

        response = client.post(
            f"/api/bookings/events/{test_event.id}/book",
            json={"tickets": 3},
        )
        assert response.status_code == 201
        assert response.json()["tickets"] == 3

    def test_booking_more_than_available(
        self, client, auth_headers_client, test_event, db_session
    ):
        """Booking more tickets than available returns 400."""
        # Re-query event to get fresh available_seats
        from app.models import Event
        event = db_session.query(Event).filter(Event.id == test_event.id).first()
        response = client.post(
            f"/api/bookings/events/{test_event.id}/book",
            json={"tickets": event.available_seats + 1},
        )
        assert response.status_code == 400

    def test_zero_tickets(self, client, auth_headers_client, test_event):
        """Booking zero tickets returns 422."""
        response = client.post(
            f"/api/bookings/events/{test_event.id}/book",
            json={"tickets": 0},
        )
        assert response.status_code == 422

    def test_negative_tickets(self, client, auth_headers_client, test_event):
        """Booking negative tickets returns 422."""
        response = client.post(
            f"/api/bookings/events/{test_event.id}/book",
            json={"tickets": -1},
        )
        assert response.status_code == 422

    def test_decimal_ticket_quantity(
        self, client, auth_headers_client, test_event
    ):
        """Booking decimal ticket quantity returns 422."""
        response = client.post(
            f"/api/bookings/events/{test_event.id}/book",
            json={"tickets": 2.5},
        )
        assert response.status_code == 422

    def test_booking_past_event(
        self, client, auth_headers_client, test_past_event
    ):
        """Booking a past event returns 400."""
        response = client.post(
            f"/api/bookings/events/{test_past_event.id}/book",
            json={"tickets": 1},
        )
        assert response.status_code == 400

    def test_booking_nonexistent_event(
        self, client, auth_headers_client
    ):
        """Booking a nonexistent event returns 404."""
        response = client.post(
            "/api/events/99999/book",
            json={"tickets": 1},
        )
        assert response.status_code == 404

    def test_available_seats_decrease(
        self, client, auth_headers_client, test_event, db_session
    ):
        """Available seats decrease after successful booking."""
        initial_seats = test_event.available_seats
        client.post(
            f"/api/bookings/events/{test_event.id}/book",
            json={"tickets": 2},
        )
        db_session.refresh(test_event)
        assert test_event.available_seats == initial_seats - 2

    def test_booking_record_stores_total_price(
        self, client, auth_headers_client, test_event
    ):
        """Booking record stores correct total price."""
        response = client.post(
            f"/api/bookings/events/{test_event.id}/book",
            json={"tickets": 3},
        )
        assert response.status_code == 201
        expected_price = float(test_event.ticket_price) * 3
        assert response.json()["total_price"] == expected_price

    def test_booking_requires_authentication(self, client, test_event):
        """Unauthenticated booking returns 401."""
        response = client.post(
            f"/api/bookings/events/{test_event.id}/book",
            json={"tickets": 1},
        )
        assert response.status_code == 401


class TestBookingCancellation:
    """Tests for booking cancellation endpoint."""

    def test_successful_cancellation(
        self, client, auth_headers_client, test_event, db_session, test_user
    ):
        """A user can cancel their own booking."""
        from app.models import Event
        event = db_session.query(Event).filter(Event.id == test_event.id).first()

        initial_seats = event.available_seats

        # First book
        book_response = client.post(
            f"/api/bookings/events/{test_event.id}/book",
            json={"tickets": 2},
        )
        assert book_response.status_code == 201
        booking_id = book_response.json()["id"]

        # Cancel
        cancel_response = client.post(
            f"/api/bookings/{booking_id}/cancel",
        )
        assert cancel_response.status_code == 200
        data = cancel_response.json()
        assert data["status"] == "CANCELLED"
        assert data["seats_restored"] == 2

        # Verify seats restored
        db_session.refresh(event)
        assert event.available_seats == initial_seats

    def test_only_owner_can_cancel(
        self, client, auth_headers_client, test_event, db_session, test_user
    ):
        """Only the booking owner can cancel."""
        # Book as test_user
        book_response = client.post(
            f"/api/bookings/events/{test_event.id}/book",
            json={"tickets": 2},
        )
        booking_id = book_response.json()["id"]

        # Create another user and try to cancel
        import bcrypt
        other_user = __import__("app.models", fromlist=["User"]).User(
            name="Other User",
            email="other@example.com",
            password_hash=bcrypt.hashpw(b"password123", bcrypt.gensalt()).decode("utf-8"),
            role="USER",
        )
        db_session.add(other_user)
        db_session.commit()

        from app.core.security import create_access_token
        token = create_access_token(
            data={"sub": str(other_user.id), "role": "USER"}
        )
        other_client = client
        other_client.headers.update({"Authorization": f"Bearer {token}"})

        response = other_client.post(
            f"/api/bookings/{booking_id}/cancel",
        )
        assert response.status_code == 403

    def test_cannot_cancel_twice(
        self, client, auth_headers_client, test_event, db_session, test_user
    ):
        """Cancelling an already cancelled booking returns 400."""
        book_response = client.post(
            f"/api/bookings/events/{test_event.id}/book",
            json={"tickets": 2},
        )
        booking_id = book_response.json()["id"]

        client.post(f"/api/bookings/{booking_id}/cancel")
        response = client.post(f"/api/bookings/{booking_id}/cancel")
        assert response.status_code == 400

    def test_cannot_cancel_after_event_starts(
        self, client, auth_headers_client, test_past_event, db_session, test_user
    ):
        """Cancelling a booking for a past event returns 400."""
        from app.models import Booking
        # Create a booking directly in the DB (bypassing API validation)
        booking = Booking(
            user_id=test_user.id,
            event_id=test_past_event.id,
            tickets=1,
            total_price=30.00,
            status="CONFIRMED",
        )
        db_session.add(booking)
        db_session.commit()
        db_session.refresh(booking)

        # Try to cancel - should fail because event has started
        response = client.post(
            f"/api/bookings/{booking.id}/cancel",
        )
        assert response.status_code == 400

    def test_seats_restored_after_cancellation(
        self, client, auth_headers_client, test_event, db_session
    ):
        """Seats are restored after cancellation."""
        book_response = client.post(
            f"/api/bookings/events/{test_event.id}/book",
            json={"tickets": 5},
        )
        booking_id = book_response.json()["id"]
        db_session.refresh(test_event)
        seats_after_booking = test_event.available_seats

        client.post(f"/api/bookings/{booking_id}/cancel")
        db_session.refresh(test_event)
        assert test_event.available_seats == seats_after_booking + 5

    def test_cancellation_never_exceeds_total_seats(
        self, client, auth_headers_client, test_event, db_session
    ):
        """Cancellation never increases seats beyond total seats."""
        # Manically set available_seats to total_seats then cancel
        test_event.available_seats = test_event.total_seats
        db_session.commit()

        # Book a ticket
        book_response = client.post(
            f"/api/bookings/events/{test_event.id}/book",
            json={"tickets": 1},
        )
        booking_id = book_response.json()["id"]
        db_session.refresh(test_event)
        assert test_event.available_seats == test_event.total_seats - 1

        # Cancel
        client.post(f"/api/bookings/{booking_id}/cancel")
        db_session.refresh(test_event)
        assert test_event.available_seats <= test_event.total_seats


class TestConcurrency:
    """Tests for concurrent booking scenarios."""

    def test_concurrent_booking_last_tickets(
        self, client, auth_headers_client, test_event, db_session
    ):
        """Multiple concurrent bookings don't oversell."""
        from app.models import Event
        from app.services.booking_service import BookingService
        from app.schemas.booking import BookingCreate
        from app.database import SessionLocal, engine as dev_engine
        from app.core.config import get_settings
        import threading

        settings = get_settings()
        test_db_url = settings.database_url.replace("events_db", "events_db_test")

        # Set up event with 3 seats
        event = db_session.query(Event).filter(Event.id == test_event.id).first()
        event.available_seats = 3
        event.total_seats = 3
        db_session.flush()

        results = []
        lock = threading.Lock()

        def book_ticket():
            # Each thread uses its own session and engine
            thread_engine = create_engine_for_test(test_db_url)
            thread_session = SessionLocal(bind=thread_engine)
            try:
                service = BookingService(thread_session)
                booking_in = BookingCreate(tickets=1)
                try:
                    service.book_tickets(user_id=1, event_id=event.id, booking_in=booking_in)
                    with lock:
                        results.append(201)
                except Exception:
                    with lock:
                        results.append(400)
            finally:
                thread_session.close()
                thread_engine.dispose()

        def create_engine_for_test(url):
            from sqlalchemy import create_engine
            return create_engine(url, pool_pre_ping=True)

        # Run 5 concurrent booking attempts for 3 seats
        threads = []
        for _ in range(5):
            t = threading.Thread(target=book_ticket)
            threads.append(t)
            t.start()

        for t in threads:
            t.join()

        successful = [r for r in results if r == 201]
        failed = [r for r in results if r == 400]

        # Only 3 should succeed (we have 3 seats)
        assert len(successful) <= 3
        assert len(successful) + len(failed) == 5  # All 5 attempts resolved

        # Total booked should not exceed total seats
        db_session.refresh(event)
        assert event.available_seats >= 0
        assert event.available_seats <= event.total_seats
