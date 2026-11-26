import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { Backdrop, STATUS } from "../components/ui";

const MOTIF = ["available", "occupied", "available", "cleaning", "reserved", "available", "occupied", "occupied"];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
    } finally {
      setBusy(false);
    }
  };

  const field = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-900 placeholder:text-slate-400 transition focus:border-cyan-600 focus:bg-white";

  return (
    <main className="relative grid min-h-screen place-items-center px-4">
      <Backdrop />
      <form onSubmit={onSubmit} className="relative w-full max-w-sm rounded-3xl border border-slate-200 bg-white/80 p-8 shadow-[0_8px_32px_rgba(15,23,42,0.07)] backdrop-blur-xl">
        <div className="mb-6 grid w-32 grid-cols-4 gap-1.5" aria-hidden="true">
          {MOTIF.map((s, i) => <span key={i} className={`aspect-square rounded-md ${STATUS[s].dot} opacity-80`} />)}
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Sign in</h1>
        <p className="mt-1 text-sm text-slate-500">See which beds are free, ward by ward.</p>

        <label className="mt-6 block text-sm font-bold text-slate-700">Email
          <input className={field} type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="mt-4 block text-sm font-bold text-slate-700">Password
          <input className={field} type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p role="alert" className="mt-4 text-sm font-bold text-rose-600">{error}</p>}
        <button disabled={busy} className="mt-6 w-full rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 py-2.5 font-bold text-white transition hover:shadow-[0_8px_24px_rgba(99,102,241,0.35)] active:scale-95 disabled:opacity-60">
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
