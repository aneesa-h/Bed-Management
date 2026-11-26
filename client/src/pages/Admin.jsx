import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { Backdrop, Glass, STATUS } from "../components/ui";

const input = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-900 transition focus:border-cyan-600";
const btn = "rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-4 py-2 font-bold text-white transition hover:shadow-[0_8px_24px_rgba(99,102,241,0.35)] active:scale-95 disabled:opacity-60";
const title = "mb-4 text-sm font-bold uppercase tracking-widest text-slate-500";

function useRefresh() {
  const qc = useQueryClient();
  return () => ["wards", "summary", "beds"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
}

function Msg({ msg }) {
  if (!msg) return null;
  return <p role={msg.ok ? "status" : "alert"} className={`mt-3 text-sm font-bold ${msg.ok ? "text-emerald-600" : "text-rose-600"}`}>{msg.text}</p>;
}

function Wards({ wards }) {
  const refresh = useRefresh();
  const [name, setName] = useState("");
  const [floor, setFloor] = useState(1);
  const [msg, setMsg] = useState(null);

  const add = useMutation({
    mutationFn: () => api("/wards", { method: "POST", body: JSON.stringify({ name, floor: Number(floor) }) }),
    onSuccess: () => { setName(""); setMsg({ ok: true, text: "Ward added" }); refresh(); },
    onError: (e) => setMsg({ ok: false, text: e.message }),
  });
  const del = useMutation({ mutationFn: (id) => api(`/wards/${id}`, { method: "DELETE" }), onSuccess: refresh });

  return (
    <Glass>
      <h2 className={title}>Wards</h2>
      <form onSubmit={(e) => { e.preventDefault(); add.mutate(); }} className="flex flex-wrap gap-2">
        <input className={`${input} min-w-0 flex-1`} placeholder="Ward name" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} aria-label="Ward name" />
        <input className={`${input} w-20`} type="number" min="0" value={floor} onChange={(e) => setFloor(e.target.value)} aria-label="Floor" />
        <button className={btn} disabled={add.isPending}>Add</button>
      </form>
      <Msg msg={msg} />
      <ul className="mt-4 divide-y divide-slate-200">
        {wards.map((w) => (
          <li key={w._id} className="flex items-center justify-between py-2.5">
            <span className="text-slate-900">{w.name} <span className="text-sm text-slate-500">· floor {w.floor}</span></span>
            <button onClick={() => window.confirm(`Delete ${w.name} and all its beds?`) && del.mutate(w._id)}
              className="rounded-lg px-2.5 py-1 text-sm font-bold text-rose-600 transition hover:bg-rose-50 active:scale-95">Delete</button>
          </li>
        ))}
        {wards.length === 0 && <li className="py-2.5 text-slate-500">No wards yet.</li>}
      </ul>
    </Glass>
  );
}

function Staff() {
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "nurse" });
  const [msg, setMsg] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const create = useMutation({
    mutationFn: () => api("/auth/register", { method: "POST", body: JSON.stringify(form) }),
    onSuccess: () => { setMsg({ ok: true, text: `Account created for ${form.name}` }); setForm({ name: "", email: "", password: "", role: "nurse" }); },
    onError: (e) => setMsg({ ok: false, text: e.message }),
  });

  return (
    <Glass>
      <h2 className={title}>Add staff</h2>
      <form onSubmit={(e) => { e.preventDefault(); create.mutate(); }} className="grid gap-2 sm:grid-cols-2">
        <input className={input} placeholder="Full name" required minLength={2} value={form.name} onChange={set("name")} aria-label="Full name" />
        <input className={input} type="email" placeholder="Email" required value={form.email} onChange={set("email")} aria-label="Email" />
        <input className={input} type="password" placeholder="Password (6+ characters)" required minLength={6} value={form.password} onChange={set("password")} aria-label="Password" />
        <select className={input} value={form.role} onChange={set("role")} aria-label="Role">
          <option value="nurse">Nurse</option>
          <option value="admin">Administrator</option>
        </select>
        <button className={`${btn} sm:col-span-2`} disabled={create.isPending}>Create account</button>
      </form>
      <Msg msg={msg} />
    </Glass>
  );
}

function Beds({ wards }) {
  const refresh = useRefresh();
  const beds = useQuery({ queryKey: ["beds", "all"], queryFn: () => api("/beds") });
  const [wardId, setWardId] = useState("");
  const [number, setNumber] = useState("");
  const [msg, setMsg] = useState(null);
  const chosen = wardId || wards[0]?._id || "";

  const add = useMutation({
    mutationFn: () => api("/beds", { method: "POST", body: JSON.stringify({ ward: chosen, number }) }),
    onSuccess: () => { setNumber(""); setMsg({ ok: true, text: "Bed added" }); refresh(); },
    onError: (e) => setMsg({ ok: false, text: e.message }),
  });
  const del = useMutation({ mutationFn: (id) => api(`/beds/${id}`, { method: "DELETE" }), onSuccess: refresh });

  return (
    <Glass className="lg:col-span-2">
      <h2 className={title}>Beds</h2>
      <form onSubmit={(e) => { e.preventDefault(); add.mutate(); }} className="flex flex-wrap gap-2">
        <select className={`${input} w-auto`} value={chosen} onChange={(e) => setWardId(e.target.value)} aria-label="Ward">
          {wards.map((w) => <option key={w._id} value={w._id}>{w.name}</option>)}
        </select>
        <input className={`${input} w-40`} placeholder="Bed number" required value={number} onChange={(e) => setNumber(e.target.value)} aria-label="Bed number" />
        <button className={btn} disabled={add.isPending || !chosen}>Add bed</button>
      </form>
      <Msg msg={msg} />
      <div className="mt-5 space-y-4">
        {wards.map((w) => {
          const list = (beds.data ?? []).filter((b) => b.ward._id === w._id);
          return (
            <div key={w._id}>
              <h3 className="mb-2 text-sm font-bold text-slate-700">{w.name} <span className="font-normal text-slate-500">· {list.length} beds</span></h3>
              <ul className="flex flex-wrap gap-2">
                {list.map((b) => (
                  <li key={b._id} className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white py-1 pl-3 pr-1 text-sm text-slate-700">
                    <span className={`size-2 rounded-full ${STATUS[b.status].dot}`} />{b.number}
                    <button onClick={() => del.mutate(b._id)} aria-label={`Delete bed ${b.number}`}
                      className="grid size-6 place-items-center rounded-full text-slate-500 transition hover:bg-rose-50 hover:text-rose-600">×</button>
                  </li>
                ))}
                {list.length === 0 && <li className="text-sm text-slate-500">No beds yet.</li>}
              </ul>
            </div>
          );
        })}
      </div>
    </Glass>
  );
}

export default function Admin() {
  const wards = useQuery({ queryKey: ["wards"], queryFn: () => api("/wards") });
  return (
    <div className="relative min-h-screen">
      <Backdrop />
      <main className="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Manage</h1>
          <Link to="/" className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:border-cyan-500/50 hover:bg-slate-100 active:scale-95">← Back to board</Link>
        </header>
        {wards.isError && <p role="alert" className="mb-4 font-bold text-rose-600">Could not load wards. Check that the server is running.</p>}
        <div className="grid gap-4 lg:grid-cols-2">
          <Wards wards={wards.data ?? []} />
          <Staff />
          <Beds wards={wards.data ?? []} />
        </div>
      </main>
    </div>
  );
}
