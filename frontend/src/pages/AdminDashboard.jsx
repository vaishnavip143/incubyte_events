import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext.jsx";
import Navbar from "../components/Navbar.jsx";

export default function AdminDashboard() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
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
    try {
      const response = await api.get("/api/events");
      setEvents(response.data.events || []);
    } catch (err) {
      console.error("Failed to load events", err);
    } finally {
      setLoading(false);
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
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-700">
                        {event.available_seats} / {event.total_seats}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link
                          to={`/admin/edit-event/${event.id}`}
                          className="comic-btn inline-block rounded-lg bg-indigo-500 px-3 py-1 text-xs font-bold text-white"
                        >
                          Edit
                        </Link>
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
