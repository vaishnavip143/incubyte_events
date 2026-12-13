import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext.jsx";
import Navbar from "../components/Navbar.jsx";

function toLocalDateTimeInput(isoValue) {
  const dt = new Date(isoValue);
  if (Number.isNaN(dt.getTime())) return String(isoValue).slice(0, 16);
  const offsetMs = dt.getTimezoneOffset() * 60000;
  return new Date(dt.getTime() - offsetMs).toISOString().slice(0, 16);
}

export default function UpdateEvent() {
  const { id } = useParams();
  const { user } = useAuth();
  const [event, setEvent] = useState(null);
  const [formData, setFormData] = useState({
    event_code: "",
    name: "",
    venue: "",
    category: "",
    event_datetime: "",
    ticket_price: "",
    total_seats: "",
    available_seats: "",
  });
  const [seatsToAdd, setSeatsToAdd] = useState("10");
  const [addingSeats, setAddingSeats] = useState(false);
  const [seatSuccess, setSeatSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  const fetchEvent = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get(`/api/events/${id}`);
      const e = response.data;
      setEvent(e);
      setFormData({
        event_code: e.event_code,
        name: e.name,
        venue: e.venue,
        category: e.category,
        event_datetime: toLocalDateTimeInput(e.event_datetime),
        ticket_price: e.ticket_price,
        total_seats: e.total_seats,
        available_seats: e.available_seats,
      });
    } catch {
      setError("Event not found");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!user || user.role !== "ADMIN") return;
    fetchEvent();
  }, [user, fetchEvent]);

  if (!user || user.role !== "ADMIN") return null;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.put(`/api/events/${id}`, {
        event_code: formData.event_code,
        name: formData.name,
        venue: formData.venue,
        category: formData.category,
        event_datetime: new Date(formData.event_datetime).toISOString(),
        ticket_price: parseFloat(formData.ticket_price),
        total_seats: parseInt(formData.total_seats, 10),
      });
      navigate("/admin");
    } catch (err) {
      const detail = err.response?.data?.detail;
      const msg = Array.isArray(detail)
        ? detail.map((d) => d.msg).join(", ")
        : detail;
      setError(msg || "Failed to update event.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddSeats = async (e) => {
    e.preventDefault();
    setError("");
    setSeatSuccess("");
    const count = parseInt(seatsToAdd, 10);
    if (!count || count < 1) {
      setError("Seats to add must be at least 1.");
      return;
    }
    setAddingSeats(true);
    try {
      const response = await api.post(`/api/events/${id}/add-seats`, { seats: count });
      const updated = response.data;
      setFormData((prev) => ({
        ...prev,
        total_seats: updated.total_seats,
        available_seats: updated.available_seats,
      }));
      setSeatSuccess(`Added ${count} seat(s). Available: ${updated.available_seats} / ${updated.total_seats}.`);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to add seats.");
    } finally {
      setAddingSeats(false);
    }
  };

  const handleDelete = async () => {
    setError("");
    if (!window.confirm(`Delete "${formData.name}"?`)) return;
    try {
      await api.delete(`/api/events/${id}`);
      navigate("/admin");
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to delete event.");
    }
  };

  if (!event || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-comic-mesh">
        <div className="comic-badge flex items-center gap-3 rounded-2xl bg-white px-6 py-4">
          <div className="h-6 w-6 animate-spin rounded-full border-3 border-slate-900 border-t-indigo-500" />
          <span className="text-sm font-black text-slate-900">Loading event...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-comic-mesh">
      <Navbar subtitle="Edit Event" />

      <div className="mx-auto max-w-2xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="glass-comic-card p-6 sm:p-8">
          <div className="mb-6 flex items-center justify-between gap-4">
            <h1 className="text-3xl font-black tracking-tight text-slate-900">
              Edit Event
            </h1>
            <button
              type="button"
              onClick={handleDelete}
              className="comic-btn rounded-xl bg-rose-400 px-4 py-2 text-xs font-bold text-slate-900"
            >
              Delete Event
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-6 rounded-xl border-2 border-red-900 bg-red-100 px-4 py-3 text-sm font-semibold text-red-900 shadow-[3px_3px_0px_#7f1d1d]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="event_code" className="mb-1.5 block text-sm font-bold text-slate-800">
                Event Code *
              </label>
              <input
                id="event_code"
                name="event_code"
                type="text"
                required
                className="comic-input"
                value={formData.event_code}
                onChange={handleChange}
              />
            </div>
            <div>
              <label htmlFor="name" className="mb-1.5 block text-sm font-bold text-slate-800">
                Event Name *
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                className="comic-input"
                value={formData.name}
                onChange={handleChange}
              />
            </div>
            <div>
              <label htmlFor="venue" className="mb-1.5 block text-sm font-bold text-slate-800">
                Venue *
              </label>
              <input
                id="venue"
                name="venue"
                type="text"
                required
                className="comic-input"
                value={formData.venue}
                onChange={handleChange}
              />
            </div>
            <div>
              <label htmlFor="category" className="mb-1.5 block text-sm font-bold text-slate-800">
                Category *
              </label>
              <input
                id="category"
                name="category"
                type="text"
                required
                className="comic-input"
                value={formData.category}
                onChange={handleChange}
              />
            </div>
            <div>
              <label htmlFor="event_datetime" className="mb-1.5 block text-sm font-bold text-slate-800">
                Event Date &amp; Time *
              </label>
              <input
                id="event_datetime"
                name="event_datetime"
                type="datetime-local"
                required
                className="comic-input"
                value={formData.event_datetime}
                onChange={handleChange}
              />
            </div>
            <div>
              <label htmlFor="ticket_price" className="mb-1.5 block text-sm font-bold text-slate-800">
                Ticket Price ($) *
              </label>
              <input
                id="ticket_price"
                name="ticket_price"
                type="number"
                step="0.01"
                min="0"
                required
                className="comic-input"
                value={formData.ticket_price}
                onChange={handleChange}
              />
            </div>
            <div>
              <label htmlFor="total_seats" className="mb-1.5 block text-sm font-bold text-slate-800">
                Total Seats *
              </label>
              <input
                id="total_seats"
                name="total_seats"
                type="number"
                min="1"
                required
                className="comic-input"
                value={formData.total_seats}
                onChange={handleChange}
              />
              <p className="mt-1.5 text-xs font-semibold text-slate-600">
                Available seats: {formData.available_seats}
              </p>
            </div>
            <div className="flex justify-between pt-2">
              <Link
                to="/admin"
                className="comic-btn rounded-xl bg-white px-6 py-2.5 text-sm font-bold text-slate-900"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="comic-btn rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 px-6 py-2.5 text-sm font-bold text-white"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>

        {/* Add Seats Card */}
        <div className="glass-comic-card p-6 sm:p-8">
          <h2 className="mb-2 text-xl font-black text-slate-900">Add Seats</h2>
          <p className="mb-4 text-sm text-slate-600">
            Increase both total and available seat inventory for this event.
          </p>
          {seatSuccess && (
            <div
              role="status"
              className="mb-4 rounded-xl border-2 border-emerald-900 bg-emerald-100 px-4 py-3 text-sm font-semibold text-emerald-900"
            >
              {seatSuccess}
            </div>
          )}
          <form onSubmit={handleAddSeats} className="flex flex-wrap items-end gap-3">
            <div className="flex-1">
              <label htmlFor="seatsToAdd" className="mb-1.5 block text-sm font-bold text-slate-800">
                Additional Seats
              </label>
              <input
                id="seatsToAdd"
                type="number"
                min="1"
                required
                value={seatsToAdd}
                onChange={(e) => setSeatsToAdd(e.target.value)}
                className="comic-input"
              />
            </div>
            <button
              type="submit"
              disabled={addingSeats}
              className="comic-btn rounded-xl bg-emerald-300 px-6 py-3 text-sm font-black text-slate-900"
            >
              {addingSeats ? "Adding..." : "+ Add Seats"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
