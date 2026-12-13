import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext.jsx";
import Navbar from "../components/Navbar.jsx";

export default function AdminDashboard() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [seatTargetId, setSeatTargetId] = useState(null);
  const [seatsToAdd, setSeatsToAdd] = useState("10");
  const [submittingSeats, setSubmittingSeats] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user || user.role !== "ADMIN") {
      navigate("/");
      return;
    }
    fetchEvents();
  }, [user, navigate]);

  async function fetchEvents() {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/api/events");
      setEvents(response.data.events || []);
    } catch {
      setError("Failed to load events.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(event) {
    setError("");
    setSuccess("");
    if (!window.confirm(`Delete "${event.name}" (${event.event_code})?`)) {
      return;
    }
    try {
      await api.delete(`/api/events/${event.id}`);
      setEvents((prev) => prev.filter((e) => e.id !== event.id));
      setSuccess(`Deleted event "${event.name}".`);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to delete event.");
    }
  }

  async function handleAddSeats(e, eventId) {
    e.preventDefault();
    setError("");
    setSuccess("");
    const count = parseInt(seatsToAdd, 10);
    if (!count || count < 1) {
      setError("Seats to add must be at least 1.");
      return;
    }
    setSubmittingSeats(true);
    try {
      const response = await api.post(`/api/events/${eventId}/add-seats`, {
        seats: count,
      });
      const updated = response.data;
      setEvents((prev) => prev.map((ev) => (ev.id === eventId ? updated : ev)));
      setSuccess(`Added ${count} seat(s) to "${updated.name}".`);
      setSeatTargetId(null);
      setSeatsToAdd("10");
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to add seats.");
    } finally {
      setSubmittingSeats(false);
    }
  }

  if (!user || user.role !== "ADMIN") return null;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-comic-mesh">
        <div className="comic-badge flex items-center gap-3 rounded-2xl bg-white px-6 py-4">
          <div className="h-6 w-6 animate-spin rounded-full border-3 border-slate-900 border-t-indigo-500" />
          <span className="text-sm font-black text-slate-900">Loading dashboard...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-comic-mesh">
      <Navbar subtitle="Admin Dashboard" />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-black tracking-tight text-slate-900">
            Admin Dashboard
          </h1>
          <Link
            to="/admin/create-event"
            className="comic-btn rounded-xl bg-gradient-to-r from-amber-300 to-yellow-400 px-6 py-2.5 text-sm font-black text-slate-900"
          >
            + Create Event
          </Link>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-2xl border-2 border-red-900 bg-red-100 px-4 py-3 text-sm font-semibold text-red-900 shadow-[4px_4px_0px_#7f1d1d]"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-6 rounded-2xl border-2 border-emerald-900 bg-emerald-100 px-4 py-3 text-sm font-semibold text-emerald-900 shadow-[4px_4px_0px_#064e3b]"
          >
            {success}
          </div>
        )}

        <div className="glass-comic-card overflow-hidden p-6">
          <h3 className="mb-4 text-lg font-black text-slate-900">All Events</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y-2 divide-slate-900/15">
              <thead>
                <tr className="bg-indigo-50/70">
                  <th className="px-4 py-3 text-left text-xs font-black uppercase tracking-wider text-slate-700">Code</th>
                  <th className="px-4 py-3 text-left text-xs font-black uppercase tracking-wider text-slate-700">Name</th>
                  <th className="px-4 py-3 text-left text-xs font-black uppercase tracking-wider text-slate-700">Venue</th>
                  <th className="px-4 py-3 text-left text-xs font-black uppercase tracking-wider text-slate-700">Category</th>
                  <th className="px-4 py-3 text-left text-xs font-black uppercase tracking-wider text-slate-700">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-black uppercase tracking-wider text-slate-700">Price</th>
                  <th className="px-4 py-3 text-left text-xs font-black uppercase tracking-wider text-slate-700">Seats</th>
                  <th className="px-4 py-3 text-right text-xs font-black uppercase tracking-wider text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/10">
                {events.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-4 py-6 text-center font-semibold text-slate-500">
                      No events found.
                    </td>
                  </tr>
                ) : (
                  events.map((event) => (
                    <tr key={event.id} className="hover:bg-white/50">
                      <td className="whitespace-nowrap px-4 py-3 text-sm font-bold text-slate-900">
                        {event.event_code}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm font-bold text-slate-900">
                        {event.name}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">{event.venue}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">{event.category}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
                        {new Date(event.event_datetime).toLocaleDateString()}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm font-bold text-slate-800">
                        ${parseFloat(event.ticket_price).toFixed(2)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-slate-700">
                        {event.available_seats} / {event.total_seats}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          {seatTargetId === event.id ? (
                            <form
                              onSubmit={(e) => handleAddSeats(e, event.id)}
                              className="inline-flex items-center gap-1.5"
                            >
                              <input
                                type="number"
                                min="1"
                                aria-label={`Seats to add for ${event.name}`}
                                value={seatsToAdd}
                                onChange={(e) => setSeatsToAdd(e.target.value)}
                                className="w-20 rounded-lg border-2 border-slate-900 bg-white px-2 py-1 text-xs font-bold text-slate-900"
                              />
                              <button
                                type="submit"
                                disabled={submittingSeats}
                                className="comic-btn rounded-lg bg-emerald-300 px-2.5 py-1 text-xs font-bold text-slate-900"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setSeatTargetId(null)}
                                className="rounded-lg border-2 border-slate-900 bg-white px-2 py-1 text-xs font-bold text-slate-700"
                              >
                                Cancel
                              </button>
                            </form>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setSeatTargetId(event.id);
                                setSeatsToAdd("10");
                              }}
                              className="comic-btn rounded-lg bg-emerald-300 px-3 py-1 text-xs font-bold text-slate-900"
                            >
                              + Add Seats
                            </button>
                          )}
                          <Link
                            to={`/admin/edit-event/${event.id}`}
                            className="comic-btn inline-block rounded-lg bg-indigo-500 px-3 py-1 text-xs font-bold text-white"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(event)}
                            className="comic-btn rounded-lg bg-rose-400 px-3 py-1 text-xs font-bold text-slate-900"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
