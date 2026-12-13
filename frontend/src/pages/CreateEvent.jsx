import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext.jsx";
import Navbar from "../components/Navbar.jsx";

export default function CreateEvent() {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    event_code: "",
    name: "",
    venue: "",
    category: "",
    event_datetime: "",
    ticket_price: "",
    total_seats: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  if (!user || user.role !== "ADMIN") return null;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/api/events", {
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
      setError(msg || "Failed to create event.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-comic-mesh">
      <Navbar subtitle="Create Event" />

      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="glass-comic-card p-6 sm:p-8">
          <h1 className="mb-6 text-3xl font-black tracking-tight text-slate-900">
            Create Event
          </h1>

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
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={loading}
                className="comic-btn rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 px-6 py-3 text-sm font-bold text-white"
              >
                {loading ? "Creating..." : "Create Event"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
