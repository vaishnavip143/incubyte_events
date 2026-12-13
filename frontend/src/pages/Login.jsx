import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext.jsx";

function parseJwt(token: string) {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await api.post("/api/auth/login", { email, password });
      const token = response.data.access_token;
      const payload = parseJwt(token);
      login(token, {
        id: payload?.sub || 0,
        email,
        role: payload?.role || "USER",
      });
      navigate("/");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden">
      {/* Background gradient mesh */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-purple-200 blur-[120px] opacity-40"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-200 blur-[120px] opacity-40"></div>
        <div className="absolute top-[30%] right-[20%] w-[30%] h-[30%] rounded-full bg-pink-200 blur-[100px] opacity-30"></div>
      </div>

      {/* Subtle grid pattern */}
      <div className="absolute inset-0 z-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>

      <div className="relative z-10 flex min-h-screen items-center justify-center px-4">
        <div className="max-w-md w-full bg-white/70 backdrop-blur-xl border border-white/40 rounded-3xl shadow-2xl p-8 relative overflow-hidden">
          {/* Decorative corner elements */}
          <div className="absolute top-0 left-0 w-8 h-8 bg-purple-500/20 rounded-tl-3xl"></div>
          <div className="absolute top-0 right-0 w-8 h-8 bg-blue-500/20 rounded-tr-3xl"></div>
          <div className="absolute bottom-0 left-0 w-8 h-8 bg-pink-500/20 rounded-bl-3xl"></div>
          <div className="absolute bottom-0 right-0 w-8 h-8 bg-indigo-500/20 rounded-br-3xl"></div>

          <div className="relative z-10">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-r from-purple-500 to-blue-500 mb-4">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h1 className="text-3xl font-bold text-gray-900 font-sans tracking-tight">Welcome Back</h1>
              <p className="text-gray-500 mt-2">Sign in to your account to continue</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-3 text-gray-400">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M3 4a2 2 0 00-2 2v14a2 2 0 002 2h18a2 2 0 002-2V6a2 2 0 00-2-2H3z" />
                    </svg>
                  </span>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/50 focus:outline-none transition-all bg-white/80 backdrop-blur-sm text-gray-900 placeholder-gray-400"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-3 text-gray-400">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 7a3 3 0 00-3 3v3a3 3 0 006 0v-3a3 3 0 00-3-3zm-5 8v-3a5 5 0 015-5h5a5 5 0 015 5v3H7z" />
                  </svg>
                </span>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/50 focus:outline-none transition-all bg-white/80 backdrop-blur-sm text-gray-900 placeholder-gray-400"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <input
                    id="remember"
                    type="checkbox"
                    className="w-4 h-4 rounded border-gray-200 text-indigo-600 focus:ring-indigo-500 focus:ring-2 bg-white"
                  />
                  <label htmlFor="remember" className="ml-2 text-sm text-gray-600">
                    Remember me
                  </label>
                </div>
                <Link
                  to="/forgot-password"
                  className="text-sm text-indigo-600 hover:text-indigo-500 font-medium transition-colors"
                >
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl border border-transparent shadow-sm text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:pointer-events-none transition-all transform active:scale-[0.98]"
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </form>

            <div className="mt-8 relative">
              <div className="relative flex items-center justify-center">
                <span className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-gray-200"></span>
                </span>
                <span className="relative z-10 px-4 text-xs font-medium text-gray-400 bg-white/70 backdrop-blur-sm">
                  Or continue with
                </span>
              </div>
              <div className="mt-6 flex gap-3">
                <button
                  className="flex-1 py-3 rounded-xl border border-gray-200 shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
                >
                  <svg className="w-5 h-5 text-red-600" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.08-2.31h-1.84c.05.57.07 1.16.07 1.76 0 1.19-.49 2.27-1.25 3.04-.39.39-1.05.57-1.85.5-.34-.03-.65-.12-.84-.28-.26-.19-.39-.48-.39-.79v-.44c0-.37.1-.72.26-.99l1.45-1.45c-1.73-1.19-4-1.61-6.11-1.18-1.7.33-3.31 1.14-4.61 2.34-.56.51-.86 1.18-.86 1.89 0 .92.34 1.74.91 2.38-.27.17-.44.46-.44.78v.45c0 .3.09.58.22.8l1.43 1.43c.18-.15.3-.38.3-.62 0-.41.1-.8.27-1.12h1.85c-.01.78-.01 1.53-.01 2.31 0 1.58.61 3.06 1.67 4.11.53.52 1.23.82 2.04.82s1.51-.29 2.04-.82c1.06-1.05 1.67-2.53 1.67-4.11 0-.78-.07-1.53-.08-2.31h1.84c-.06-.76-.07-1.54-.07-2.33 0-1.19.49-2.27 1.25-3.04.77-.76 1.79-.94 2.59-.5.34.02.65.12.84.28.26.19.39.48.39.79v.44c0 .37-.1.72-.26.99l-1.45 1.45c1.73 1.19 4 1.61 6.11 1.18 1.7-.33 3.31-1.14 4.61-2.34.56-.51.86-1.18.86-1.89 0-.92-.34-1.74-.91-2.38.27-.17.44-.46.44-.78v-.45c0-.3-.09-.58-.22-.8l-1.43-1.43c-.18.15-.3.38-.3.62 0 .41-.1.8-.27 1.12h-1.85c.01-.78.01-1.53.01-2.31" />
                  </svg>
                </button>
                <button className="flex-1 py-3 rounded-xl border border-gray-200 shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all">
                  Sign in with Google
                </button>
              </div>
            </div>

            <p className="mt-8 text-center text-sm text-gray-500">
              Don't have an account?{" "}
              <Link
                to="/register"
                className="font-semibold text-indigo-600 hover:text-indigo-500"
              >
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
