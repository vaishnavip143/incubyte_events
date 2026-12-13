import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext.jsx";
import Navbar from "../components/Navbar.jsx";

const CATEGORY_GRADIENTS = [
  "from-indigo-400 via-purple-400 to-pink-400",
  "from-sky-400 via-cyan-400 to-teal-300",
  "from-amber-300 via-orange-400 to-rose-400",
  "from-fuchsia-400 via-violet-400 to-indigo-400",
];

export default function EventsHome() {
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState("");
  const [venue, setVenue] = useState("");
  const [category, setCategory] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [upcomingOnly, setUpcomingOnly] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { isAdmin } = useAuth();

  const fetchEvents = useCallback(async (e, upcomingOverride) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      if (venue) params.append("venue", venue);
      if (category) params.append("category", category);
      if (startDate) params.append("start_date", startDate);
      if (endDate) params.append("end_date", endDate);
      if (minPrice) params.append("min_price", minPrice);
      if (maxPrice) params.append("max_price", maxPrice);
      const showUpcoming = upcomingOverride !== undefined ? upcomingOverride : upcomingOnly;
      if (showUpcoming) params.append("upcoming_only", "true");

      const response = await api.get(`/api/events/search?${params}`);
      setEvents(response.data.events || []);
    } catch {
      setError("Failed to load events. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [search, venue, category, startDate, endDate, minPrice, maxPrice, upcomingOnly]);

  useEffect(() => {
    fetchEvents();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-comic-mesh">
        <div className="comic-badge flex items-center gap-3 rounded-2xl bg-white px-6 py-4">
          <div className="h-6 w-6 animate-spin rounded-full border-3 border-slate-900 border-t-indigo-500" />
          <span className="text-sm font-black text-slate-900">Loading events...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-comic-mesh">
      <Navbar subtitle="Booking System" />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Search & Filter */}
        <div className="glass-comic-card mb-8 p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-black tracking-tight text-slate-900">
              Find Events
            </h2>
            <div className="flex items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={upcomingOnly}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setUpcomingOnly(next);
                    fetchEvents(null, next);
                  }}
                  className="h-4 w-4 rounded border-2 border-slate-900 text-indigo-600"
                />
                Upcoming only
              </label>
              <span className="comic-badge rounded-full bg-cyan-200 px-3 py-1 text-xs text-slate-900">
                {events.length} {events.length === 1 ? "Event" : "Events"}
              </span>
            </div>
          </div>

          <form onSubmit={fetchEvents} className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
                Search name, venue, or category
              </label>
              <input
                type="text"
                placeholder="Concerts, tech, comedy..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="comic-input py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
                Venue
              </label>
              <input
                type="text"
                placeholder="Any venue"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="comic-input py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
                Category
              </label>
              <input
                type="text"
                placeholder="Music, Tech..."
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="comic-input py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="comic-input py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="comic-input py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
                Min Price ($)
              </label>
              <input
                type="number"
                placeholder="0"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="comic-input py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
                Max Price ($)
              </label>
              <input
                type="number"
                placeholder="500"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="comic-input py-2.5 text-sm"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="comic-btn w-full rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 py-2.5 text-sm font-bold text-white"
              >
                Search Events
              </button>
            </div>
          </form>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-2xl border-2 border-red-900 bg-red-100 px-4 py-3 text-sm font-semibold text-red-900 shadow-[4px_4px_0px_#7f1d1d]"
          >
            {error}
          </div>
        )}

        {/* Events Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.length === 0 ? (
            <div className="glass-comic-card col-span-full py-12 text-center">
              <p className="text-lg font-bold text-slate-700">No events found.</p>
              <p className="mt-1 text-sm text-slate-500">Try adjusting your filters or check back soon!</p>
            </div>
          ) : (
            events.map((event, idx) => {
              const isPast = new Date(event.event_datetime).getTime() <= Date.now();
              const isSoldOut = event.available_seats <= 0;
              const disabled = isPast || isSoldOut;

              return (
                <div
                  key={event.id}
                  className="glass-comic-card flex flex-col overflow-hidden transition-transform duration-150 hover:-translate-y-1"
                >
                  <div
                    className={`flex h-40 items-center justify-center border-b-2 border-slate-900 bg-gradient-to-br ${
                      CATEGORY_GRADIENTS[idx % CATEGORY_GRADIENTS.length]
                    }`}
                  >
                    <span className="comic-badge -rotate-2 rounded-full bg-white/95 px-4 py-1.5 text-xs uppercase tracking-wider text-slate-900">
                      {event.category}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="mb-3 flex items-start justify-between">
                      <span className="comic-badge rounded-lg bg-amber-200 px-2.5 py-0.5 text-xs text-slate-900">
                        {event.event_code}
                      </span>
                      <span className="comic-badge rounded-lg bg-emerald-200 px-2.5 py-0.5 text-xs text-slate-900">
                        ${parseFloat(event.ticket_price).toFixed(2)}
                      </span>
                    </div>
                    <h3 className="mb-1 text-xl font-black text-slate-900">
                      {event.name}
                    </h3>
                    <p className="mb-1 text-sm font-semibold text-slate-600">
                      {event.venue}
                    </p>
                    <p className="mb-4 text-xs font-medium text-slate-500">
                      {new Date(event.event_datetime).toLocaleString()}
                    </p>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                      <span className="text-sm font-bold text-slate-800">
                        {event.available_seats} / {event.total_seats} seats
                      </span>
                      <div className="flex items-center gap-2">
                        {disabled ? (
                          <button
                            type="button"
                            disabled
                            className="rounded-xl border-2 border-slate-400 bg-slate-200 px-3.5 py-2 text-xs font-bold text-slate-500 cursor-not-allowed"
                          >
                            {isPast ? "Started" : "Sold Out"}
                          </button>
                        ) : (
                          <Link
                            to={`/events/${event.id}`}
                            className="comic-btn rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 px-4 py-2 text-xs font-bold text-white"
                          >
                            Book
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {isAdmin && (
          <div className="mt-8 flex justify-end">
            <Link
              to="/admin/create-event"
              className="comic-btn rounded-2xl bg-gradient-to-r from-amber-300 to-yellow-400 px-6 py-3 text-base font-black text-slate-900"
            >
              + Create Event
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
