import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [devResetToken, setDevResetToken] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await api.post("/api/auth/forgot-password", { email });
      setDevResetToken(response.data?.dev_reset_token || "");
      setSent(true);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to send reset email. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-comic-mesh">
      {/* Floating gradient blobs */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-purple-400/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-sky-400/30 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 right-1/4 h-56 w-56 rounded-full bg-pink-400/20 blur-3xl" />

      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-10">
        <div className="glass-comic-card relative w-full max-w-md overflow-hidden p-8">
          {/* 2D comic sticker badge */}
          <div className="mb-4 flex justify-center">
            <span className="comic-badge inline-block -rotate-2 rounded-full bg-amber-300 px-3 py-1 text-xs uppercase tracking-wider text-slate-900">
              Account Recovery
            </span>
          </div>

          {sent ? (
            <div className="py-4 text-center">
              <div className="comic-badge mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-300">
                <svg className="h-7 w-7 text-slate-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="mb-2 text-2xl font-black tracking-tight text-slate-900">
                Check Your Inbox!
              </h2>
              <p className="mb-6 text-sm text-slate-600">
                If an account exists with <span className="font-semibold text-slate-900">{email}</span>, you&apos;ll receive instructions to reset your password.
              </p>
              {devResetToken && (
                <div className="mb-5 rounded-xl border-2 border-slate-900 bg-amber-100 p-3 text-left text-xs text-slate-900 shadow-[3px_3px_0px_#1e1b4b]">
                  <p className="font-black uppercase tracking-wide">Dev Mode Reset Link Ready</p>
                  <p className="mt-1 break-all font-mono text-[11px] text-slate-700">
                    Token: {devResetToken}
                  </p>
                </div>
              )}
              <div className="flex flex-col gap-3">
                <Link
                  to={devResetToken ? `/reset-password?token=${encodeURIComponent(devResetToken)}` : "/reset-password"}
                  className="comic-btn inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 px-4 py-3 text-sm font-bold text-white"
                >
                  {devResetToken ? "Reset Password Now" : "Have a Token? Reset Now"}
                </Link>
                <Link
                  to="/login"
                  className="comic-btn inline-flex items-center justify-center rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-900"
                >
                  Back to Login
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="text-center">
                <div className="comic-badge mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-sky-500">
                  <svg className="h-7 w-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <h1 className="text-3xl font-black tracking-tight text-slate-900">
                  Forgot Password?
                </h1>
                <p className="mt-2 text-sm text-slate-600">
                  Enter your email and we&apos;ll send you reset instructions.
                </p>
              </div>

              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-bold text-slate-800">
                  Email Address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="comic-input"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border-2 border-red-900 bg-red-100 px-4 py-3 text-sm font-semibold text-red-900 shadow-[3px_3px_0px_#7f1d1d]"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="comic-btn w-full rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 py-3.5 text-sm font-bold text-white"
              >
                {loading ? "Sending..." : "Send Reset Link"}
              </button>
            </form>
          )}

          <p className="mt-7 text-center text-sm font-medium text-slate-600">
            Remember your password?{" "}
            <Link
              to="/login"
              className="font-bold text-indigo-600 underline decoration-2 underline-offset-2 hover:text-indigo-800"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
