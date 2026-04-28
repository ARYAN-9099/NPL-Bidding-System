import { useState, useEffect } from "react";
import { http } from "../api/client";
import { useStore } from "../store/useStore";
import { useAuction } from "../hooks/useAuction";

export function Login() {
  const { bootstrap, loading: auctionLoading, error: auctionError } = useAuction();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const setToken = useStore((s) => s.setToken);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const formData = new URLSearchParams();
      formData.append("username", username);
      formData.append("password", password);

      const res = await http.post("/auth/login", formData, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      });

      const token = res.data.access_token;
      
      // Fetch user info to get role and teamId
      const userRes = await http.get("/auth/me", {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setToken(token, userRes.data.role, userRes.data.team_id);
    } catch (err) {
      setError(err.response?.data?.detail || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-full max-w-md items-center px-4 py-10">
      <div className="w-full">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-cyan-900">NPL Bidding System</h1>
          <div className="mt-2 text-sm text-slate-600">Sign in to your account</div>
        </div>

        {auctionError ? (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <div className="font-medium">System Error</div>
            <div className="mt-1">{auctionError}</div>
          </div>
        ) : null}

        {error ? (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="rounded-2xl border border-cyan-100 bg-white/70 p-6 shadow-xl backdrop-blur-sm">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">Username</label>
              <input
                type="text"
                required
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 shadow-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading || auctionLoading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Password</label>
              <input
                type="password"
                required
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 shadow-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading || auctionLoading}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || auctionLoading}
            className="mt-6 w-full flex justify-center rounded-lg border border-transparent bg-cyan-600 py-2.5 px-4 text-sm font-medium text-white shadow-sm hover:bg-cyan-700 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 disabled:opacity-50 transition-colors"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
