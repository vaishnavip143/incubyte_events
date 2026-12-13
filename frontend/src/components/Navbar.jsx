import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Navbar({ subtitle }) {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="glass-comic-nav sticky top-0 z-30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2">
              <span className="comic-badge inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 text-sm font-black text-white">
                ET
              </span>
              <span className="text-xl font-black tracking-tight text-slate-900">
                EventTicket
              </span>
            </Link>
            {subtitle && (
              <span className="comic-badge hidden rounded-full bg-amber-200 px-3 py-0.5 text-xs text-slate-900 sm:inline-block">
                {subtitle}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {user ? (
              <>
                <Link
                  to="/bookings"
                  className="comic-btn rounded-xl bg-indigo-500 px-3.5 py-2 text-xs font-bold text-white sm:text-sm"
                >
                  My Bookings
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="comic-btn rounded-xl bg-amber-300 px-3.5 py-2 text-xs font-bold text-slate-900 sm:text-sm"
                  >
                    Admin Dashboard
                  </Link>
                )}
                <span className="hidden text-sm font-semibold text-slate-700 md:inline">
                  {isAdmin ? `Admin: ${user.email}` : `Welcome, ${user.email}`}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="comic-btn rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-slate-900 sm:text-sm"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="comic-btn rounded-xl bg-white px-4 py-2 text-sm font-bold text-slate-900"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="comic-btn rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 px-4 py-2 text-sm font-bold text-white"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
