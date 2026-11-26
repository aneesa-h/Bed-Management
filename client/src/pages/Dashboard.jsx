import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import { useAuth } from "../auth/AuthContext";
import BedGrid from "../components/BedGrid";
import { Backdrop, Donut, Glass, Stat, WardBars, WardSelect, KEYS } from "../components/ui";

const POLL_MS = 5000; // refresh every 5 seconds

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [wardId, setWardId] = useState("all");
  const [toast, setToast] = useState("");

  const summary = useQuery({ queryKey: ["summary"], queryFn: () => api("/wards/summary"), refetchInterval: POLL_MS });
  const beds = useQuery({
    queryKey: ["beds", wardId],
    queryFn: () => api(wardId === "all" ? "/beds" : `/beds?ward=${wardId}`),
    refetchInterval: POLL_MS,
  });

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const wards = summary.data ?? [];
  const counts = KEYS.reduce((o, k) => ({ ...o, [k]: wards.reduce((n, w) => n + w.counts[k], 0) }), {});
  const total = wards.reduce((n, w) => n + w.total, 0);
  const initials = (user?.name ?? "?").split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div className="relative min-h-screen">
      <Backdrop />
      <main className="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-emerald-600">
              <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" /><span className="relative inline-flex size-2 rounded-full bg-emerald-500" /></span>
              Live · refreshes every 5 s
            </div>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Bed board</h1>
          </div>
          <div className="flex items-center gap-3">
            <WardSelect value={wardId} onChange={setWardId} wards={wards} />
            <div className="hidden text-right text-sm leading-tight sm:block">
              <p className="font-bold text-slate-900">{user?.name}</p>
              <p className="text-slate-500">{user?.role === "admin" ? "Administrator" : "Nurse"}</p>
            </div>
            <span className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-cyan-500 font-bold text-white" aria-hidden="true">{initials}</span>
            {user?.role === "admin" && (
              <Link to="/admin" className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 transition hover:border-cyan-500/50 hover:bg-slate-100 active:scale-95">Manage</Link>
            )}
            <button onClick={logout} className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 active:scale-95">Sign out</button>
          </div>
        </header>

        {summary.isError && <p role="alert" className="mb-4 font-bold text-rose-600">Could not load the summary. Check that the server is running.</p>}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:auto-rows-[minmax(9.5rem,auto)] lg:grid-cols-4">
          <Glass className="sm:col-span-2 lg:row-span-2">
            <h2 className="mb-5 text-sm font-bold uppercase tracking-widest text-slate-500">Hospital occupancy</h2>
            <Donut counts={counts} total={total} />
          </Glass>
          <Stat label="Available now" value={counts.available} hint="Ready for admission" status="available" />
          <Stat label="Being cleaned" value={counts.cleaning} hint="Back in service soon" status="cleaning" />
          <Stat label="Reserved" value={counts.reserved} hint="Held for incoming patients" status="reserved" />
          <Stat label="Occupied" value={counts.occupied} hint={`of ${total} beds in total`} status="occupied" />

          <Glass className="sm:col-span-2 lg:col-span-4">
            <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-slate-500">By ward</h2>
            <WardBars wards={wards} />
          </Glass>

          <Glass className="sm:col-span-2 lg:col-span-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500">Beds</h2>
              <p className="text-xs text-slate-400">Tap a bed to change its status</p>
            </div>
            {beds.isLoading && <p className="text-slate-500">Loading beds…</p>}
            {beds.isError && <p role="alert" className="font-bold text-rose-600">Could not load beds. Check that the server is running.</p>}
            {beds.data && <BedGrid beds={beds.data} onChanged={setToast} />}
          </Glass>
        </div>
      </main>

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
        {toast && <div className="rounded-full border border-slate-200 bg-slate-900 px-5 py-2.5 text-sm text-white shadow-xl shadow-slate-900/10 backdrop-blur-xl">{toast}</div>}
      </div>
    </div>
  );
}
