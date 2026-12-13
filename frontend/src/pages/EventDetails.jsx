import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext.jsx";

export default function EventDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tickets, setTickets] = useState(1);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [bookingSuccess, setBookingSuccess] = useState("");

  useEffect(() => {
    fetchEvent();
  }, [id]);

  async function fetchEvent() {
    setLoading(true);
    try {
      const response = await api.get(`/api/events/${id}`);
      setEvent(response.data);
    } catch (err) {
      setError("Event not found");
    } finally {
      setLoading(false);
    }
  }

  async function handleBook(e) {
    e.preventDefault();
    setBookingError("");
    setBookingSuccess("");
    setBookingLoading(true);

    if (!user) {
      navigate("/login");
      return;
    }

    try {
      await api.post(`/api/bookings/events/${id}/book`, { tickets });
      setBookingSuccess("Tickets booked successfully!");
      setTickets(1);
      fetchEvent();
    } catch (err) {
      setBookingError(err.response?.data?.detail || "Booking failed.");
    } finally {
      setBookingLoading(false);
    }
  }

  const maxTickets = event ? event.available_seats : 0;
  const isPast = event
    ? new Date(event.event_datetime) <= new Date()
    : false;
  const isSoldOut = event ? event.available_seats === 0 : false;
  const canBook = user && !isPast && !isSoldOut && maxTickets > 0;
  const totalPrice = event
    ? parseFloat(event.ticket_price) * tickets
    : 0;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h2 className="text-xl font-bold text-gray-900">{error}</h2>
          <Link to="/" className="mt-4 inline-block bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-md">
            Back to Events
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link to="/" className="text-xl font-bold text-indigo-600">
                EventTicket
              </Link>
            </div>
            <div className="flex items-center gap-4">
              {user ? (
                <>
                  <Link
                    to="/bookings"
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                  >
                    My Bookings
                  </Link>
                  <span className="text-sm text-gray-700">
                    Welcome, {user.email}
                  </span>
                  <button
                    onClick={() => {
                      localStorage.removeItem("token");
                      localStorage.removeItem("user");
                      window.location.href = "/login";
                    }}
                    className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-md text-sm font-medium"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        {/* Event Header */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="h-64 bg-gray-200 flex items-center justify-center mb-4">
            <span className="text-gray-400 text-lg">{event.category}</span>
          </div>
          <div className="p-6">
            <div className="flex justify-between items-start mb-2">
              <span className="text-xs font-medium text-indigo-600 bg-indigo-50 px-2 py-1 rounded">
                {event.event_code}
              </span>
              <span className="text-2xl font-bold text-gray-900">
                ${parseFloat(event.ticket_price).toFixed(2)}
              </span>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {event.name}
            </h1>
            <p className="text-gray-500 mb-4">
              {event.venue} •{" "}
              {new Date(event.event_datetime).toLocaleDateString(
                undefined,
                { weekday: "long", year: "numeric", month: "long", day: "numeric" }
              )}
            </p>
            <p className="text-sm text-gray-600">
              {event.available_seats} of {event.total_seats} seats available
            </p>
          </div>
        </div>

        {/* Booking Form - Only for regular users, not admins */}
        {user && !isAdmin ? (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Book Tickets</h2>

            {bookingSuccess && (
              <div className="bg-green-50 border border-green-200 text-green-600 px-4 py-3 rounded mb-4">
                {bookingSuccess}
              </div>
            )}
            {bookingError && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded mb-4">
                {bookingError}
              </div>
            )}

            <form onSubmit={handleBook} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Number of tickets
                </label>
                <input
                  type="number"
                  min="1"
                  max={maxTickets}
                  value={tickets}
                  onChange={(e) => setTickets(Math.min(Math.max(parseInt(e.target.value) || 1, 1), maxTickets))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                  disabled={!canBook}
                />
              </div>

              <div className="flex justify-between items-center">
                <span className="text-lg font-bold text-gray-900">
                  Total: ${totalPrice.toFixed(2)}
                </span>
                <button
                  type="submit"
                  disabled={!canBook || bookingLoading}
                  className={`px-6 py-2 rounded-md text-sm font-medium transition-colors ${
                    canBook && !bookingLoading
                      ? "bg-indigo-600 hover:bg-indigo-700 text-white"
                      : "bg-gray-300 text-gray-500 cursor-not-allowed"
                  }`}
                >
                  {bookingLoading ? "Processing..." : "Book Now"}
                </button>
              </div>

              {!canBook && !bookingLoading && (
                <p className="text-sm text-red-600 mt-2">
                  {!user
                    ? "Please sign in to book tickets."
                    : isPast
                      ? "This event has already started."
                      : isSoldOut
                        ? "This event is sold out."
                        : "No tickets available."}
                </p>
              )}
            </form>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Book Tickets</h2>
            <div className="bg-blue-50 border border-blue-200 text-blue-600 px-4 py-3 rounded mb-4">
              <p className="font-medium">Please sign in to book tickets.</p>
              <p className="text-sm mt-2">
                You need to be logged in to purchase tickets for this event.
              </p>
            </div>
            <Link
              to="/login"
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-md text-sm font-medium inline-block"
            >
              Sign In
            </Link>
            <span className="ml-2 text-sm text-gray-500">or</span>
            <Link
              to="/register"
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-md text-sm font-medium inline-block"
            >
              Create Account
            </Link>
          </div>
        )}

        {isAdmin && (
          <div className="mt-6 flex justify-end">
            <Link
              to={`/admin/edit-event/${id}`}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg text-lg font-medium"
            >
              Edit Event
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
