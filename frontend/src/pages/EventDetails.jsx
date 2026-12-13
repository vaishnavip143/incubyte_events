import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext.jsx";
import Navbar from "../components/Navbar.jsx";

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

  const fetchEvent = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get(`/api/events/${id}`);
      setEvent(response.data);
    } catch {
      setError("Event not found");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchEvent();
  }, [fetchEvent]);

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
    ? new Date(event.event_datetime).getTime() <= Date.now()
    : false;
  const isSoldOut = event ? event.available_seats === 0 : false;
  const canBook = user && !isPast && !isSoldOut && maxTickets > 0;
  const totalPrice = event
    ? parseFloat(event.ticket_price) * tickets
    : 0;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-comic-mesh">
        <div className="comic-badge flex items-center gap-3 rounded-2xl bg-white px-6 py-4">
          <div className="h-6 w-6 animate-spin rounded-full border-3 border-slate-900 border-t-indigo-500" />
          <span className="text-sm font-black text-slate-900">Loading event...</span>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-comic-mesh px-4">
        <div className="glass-comic-card p-8 text-center">
          <h2 className="text-2xl font-black text-slate-900">{error}</h2>
          <Link
            to="/"
            className="comic-btn mt-5 inline-block rounded-xl bg-indigo-500 px-6 py-2.5 text-sm font-bold text-white"
          >
            Back to Events
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-comic-mesh">
      <Navbar subtitle="Event Details" />

      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Event Header */}
        <div className="glass-comic-card mb-8 overflow-hidden">
          <div className="flex h-56 items-center justify-center border-b-2 border-slate-900 bg-gradient-to-br from-indigo-400 via-purple-400 to-pink-400">
            <span className="comic-badge -rotate-2 rounded-full bg-white px-5 py-2 text-sm uppercase tracking-wider text-slate-900">
              {event.category}
            </span>
          </div>
          <div className="p-6 sm:p-8">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="comic-badge rounded-lg bg-amber-200 px-3 py-1 text-xs text-slate-900">
                {event.event_code}
              </span>
              <span className="comic-badge rounded-xl bg-emerald-300 px-4 py-1 text-xl font-black text-slate-900">
                ${parseFloat(event.ticket_price).toFixed(2)}
              </span>
            </div>
            <h1 className="mb-2 text-3xl font-black tracking-tight text-slate-900">
              {event.name}
            </h1>
            <p className="mb-4 text-sm font-semibold text-slate-600">
              {event.venue} •{" "}
              {new Date(event.event_datetime).toLocaleDateString(undefined, {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
            <p className="inline-block rounded-xl border-2 border-slate-900/20 bg-white/70 px-3 py-1.5 text-sm font-bold text-slate-800">
              {event.available_seats} of {event.total_seats} seats available
            </p>
          </div>
        </div>

        {/* Booking Form */}
        {user && !isAdmin ? (
          <div className="glass-comic-card p-6 sm:p-8">
            <h2 className="mb-4 text-2xl font-black text-slate-900">Book Tickets</h2>

            {bookingSuccess && (
              <div className="mb-4 rounded-xl border-2 border-emerald-900 bg-emerald-100 px-4 py-3 text-sm font-bold text-emerald-900 shadow-[3px_3px_0px_#064e3b]">
                {bookingSuccess}
              </div>
            )}
            {bookingError && (
              <div className="mb-4 rounded-xl border-2 border-red-900 bg-red-100 px-4 py-3 text-sm font-bold text-red-900 shadow-[3px_3px_0px_#7f1d1d]">
                {bookingError}
              </div>
            )}

            <form onSubmit={handleBook} className="space-y-5">
              <div>
                <label className="mb-1.5 block text-sm font-bold text-slate-800">
                  Number of tickets
                </label>
                <input
                  type="number"
                  min="1"
                  max={maxTickets}
                  value={tickets}
                  onChange={(e) =>
                    setTickets(
                      Math.min(Math.max(parseInt(e.target.value, 10) || 1, 1), maxTickets)
                    )
                  }
                  className="comic-input"
                  disabled={!canBook}
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xl font-black text-slate-900">
                  Total: ${totalPrice.toFixed(2)}
                </span>
                <button
                  type="submit"
                  disabled={!canBook || bookingLoading}
                  className="comic-btn rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 px-6 py-3 text-sm font-bold text-white"
                >
                  {bookingLoading ? "Processing..." : "Book Now"}
                </button>
              </div>

              {!canBook && !bookingLoading && (
                <p className="mt-2 text-sm font-bold text-red-700">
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
          <div className="glass-comic-card p-6 sm:p-8">
            <h2 className="mb-4 text-2xl font-black text-slate-900">Book Tickets</h2>
            <div className="mb-5 rounded-xl border-2 border-slate-900 bg-sky-100 px-4 py-3 text-slate-900">
              <p className="font-bold">
                {isAdmin
                  ? "Admin accounts manage events rather than booking tickets."
                  : "Please sign in to book tickets."}
              </p>
              {!user && (
                <p className="mt-1 text-sm text-slate-700">
                  You need to be logged in to purchase tickets for this event.
                </p>
              )}
            </div>
            {!user && (
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/login"
                  className="comic-btn rounded-xl bg-indigo-500 px-6 py-2.5 text-sm font-bold text-white"
                >
                  Sign In
                </Link>
                <span className="text-sm font-bold text-slate-500">or</span>
                <Link
                  to="/register"
                  className="comic-btn rounded-xl bg-amber-300 px-6 py-2.5 text-sm font-bold text-slate-900"
                >
                  Create Account
                </Link>
              </div>
            )}
          </div>
        )}

        {isAdmin && (
          <div className="mt-6 flex justify-end">
            <Link
              to={`/admin/edit-event/${id}`}
              className="comic-btn rounded-2xl bg-amber-300 px-6 py-3 text-base font-black text-slate-900"
            >
              Edit Event
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
