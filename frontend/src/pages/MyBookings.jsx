import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext.jsx";
import Navbar from "../components/Navbar.jsx";

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/login");
      return;
    }
    fetchBookings();
  }, [user, authLoading, navigate]);

  async function fetchBookings() {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/api/bookings/me");
      setBookings(response.data.bookings || []);
    } catch {
      setError("Failed to load bookings.");
    } finally {
      setLoading(false);
    }
  }

  async function cancelBooking(bookingId) {
    if (!window.confirm("Are you sure you want to cancel this booking?")) {
      return;
    }
    try {
      await api.post(`/api/bookings/${bookingId}/cancel`);
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: "CANCELLED" } : b))
      );
    } catch (err) {
      setError(err.response?.data?.detail || "Cancellation failed.");
    }
  }

  if (!user) return null;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-comic-mesh">
        <div className="comic-badge flex items-center gap-3 rounded-2xl bg-white px-6 py-4">
          <div className="h-6 w-6 animate-spin rounded-full border-3 border-slate-900 border-t-indigo-500" />
          <span className="text-sm font-black text-slate-900">Loading bookings...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-comic-mesh">
      <Navbar subtitle="My Bookings" />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="mb-6 text-3xl font-black tracking-tight text-slate-900">
          My Bookings
        </h1>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-2xl border-2 border-red-900 bg-red-100 px-4 py-3 text-sm font-semibold text-red-900 shadow-[4px_4px_0px_#7f1d1d]"
          >
            {error}
          </div>
        )}

        {bookings.length === 0 ? (
          <div className="glass-comic-card p-10 text-center">
            <p className="text-lg font-bold text-slate-700">
              You haven&apos;t booked any events yet.
            </p>
            <button
              type="button"
              onClick={() => navigate("/")}
              className="comic-btn mt-5 inline-block rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 px-6 py-2.5 text-sm font-bold text-white"
            >
              Browse Events
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {bookings.map((booking) => {
              const eventStarted = booking.event_datetime
                ? new Date(booking.event_datetime).getTime() <= Date.now()
                : false;
              const canCancel = booking.status === "CONFIRMED" && !eventStarted;

              return (
                <div key={booking.id} className="glass-comic-card overflow-hidden p-5">
                  <div className="mb-3 flex items-start justify-between">
                    <span
                      className={`comic-badge rounded-lg px-2.5 py-1 text-xs ${
                        booking.status === "CONFIRMED"
                          ? "bg-emerald-300 text-slate-900"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {booking.status}
                    </span>
                    <span className="comic-badge rounded-lg bg-amber-200 px-2.5 py-1 text-xs text-slate-900">
                      ${parseFloat(booking.total_price).toFixed(2)}
                    </span>
                  </div>
                  <h2 className="mb-1 text-lg font-black text-slate-900">
                    {booking.event_name || `Event #${booking.event_id}`}
                  </h2>
                  {booking.event_venue && (
                    <p className="mb-1 text-sm font-semibold text-slate-600">
                      {booking.event_venue}
                    </p>
                  )}
                  <p className="mb-1 text-sm font-bold text-slate-800">
                    {booking.tickets} ticket(s)
                  </p>
                  <p className="mb-4 text-xs font-medium text-slate-500">
                    Booked: {new Date(booking.booked_at).toLocaleDateString()}
                    {booking.event_datetime &&
                      ` • Event: ${new Date(booking.event_datetime).toLocaleDateString()}`}
                  </p>
                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => cancelBooking(booking.id)}
                      className="comic-btn w-full rounded-xl bg-rose-100 px-4 py-2 text-sm font-bold text-rose-900 hover:bg-rose-200"
                    >
                      Cancel Booking
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
