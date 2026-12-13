import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext.jsx";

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
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  if (!user || user.role !== "ADMIN") return null;

  useEffect(() => {
    fetchEvent();
  }, [id]);

  async function fetchEvent() {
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
        event_datetime: e.event_datetime.slice(0, 16), // For datetime-local input
        ticket_price: e.ticket_price,
        total_seats: e.total_seats,
        available_seats: e.available_seats,
      });
    } catch (err) {
      setError("Event not found");
    } finally {
      setLoading(false);
    }
  }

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
        event_datetime: formData.event_datetime,
        ticket_price: parseFloat(formData.ticket_price),
        total_seats: parseInt(formData.total_seats),
      });
      navigate("/admin");
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to update event.");
    } finally {
      setSaving(false);
    }
  };

  if (!event || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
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
              <span className="ml-4 text-sm font-medium text-gray-500 hidden sm:block">
                Edit Event
              </span>
            </div>
            <div className="flex items-center gap-4">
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
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-2xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow p-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">Edit Event</h1>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded mb-6">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="event_code" className="block text-sm font-medium text-gray-700">
                Event Code *
              </label>
              <input
                id="event_code"
                name="event_code"
                type="text"
                required
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                value={formData.event_code}
                onChange={handleChange}
              />
            </div>
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                Event Name *
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                value={formData.name}
                onChange={handleChange}
              />
            </div>
            <div>
              <label htmlFor="venue" className="block text-sm font-medium text-gray-700">
                Venue *
              </label>
              <input
                id="venue"
                name="venue"
                type="text"
                required
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                value={formData.venue}
                onChange={handleChange}
              />
            </div>
            <div>
              <label htmlFor="category" className="block text-sm font-medium text-gray-700">
                Category *
              </label>
              <input
                id="category"
                name="category"
                type="text"
                required
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                value={formData.category}
                onChange={handleChange}
              />
            </div>
            <div>
              <label htmlFor="event_datetime" className="block text-sm font-medium text-gray-700">
                Event Date & Time *
              </label>
              <input
                id="event_datetime"
                name="event_datetime"
                type="datetime-local"
                required
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                value={formData.event_datetime}
                onChange={handleChange}
              />
            </div>
            <div>
              <label htmlFor="ticket_price" className="block text-sm font-medium text-gray-700">
                Ticket Price ($) *
              </label>
              <input
                id="ticket_price"
                name="ticket_price"
                type="number"
                step="0.01"
                min="0"
                required
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                value={formData.ticket_price}
                onChange={handleChange}
              />
            </div>
            <div>
              <label htmlFor="total_seats" className="block text-sm font-medium text-gray-700">
                Total Seats *
              </label>
              <input
                id="total_seats"
                name="total_seats"
                type="number"
                min="1"
                required
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                value={formData.total_seats}
                onChange={handleChange}
              />
              <p className="mt-1 text-xs text-gray-500">
                Available seats: {formData.available_seats}
              </p>
            </div>
            <div className="flex justify-between">
              <Link
                to="/admin"
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-6 py-2 rounded-md text-sm font-medium"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md shadow-sm text-sm font-medium disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
