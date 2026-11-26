import { useState } from "react";

export const STATUS = {
  available: { label: "Available", hex: "#10b981", dot: "bg-emerald-500", tile: "bg-emerald-50 text-emerald-800 ring-emerald-200 hover:bg-emerald-100" },
  occupied: { label: "Occupied", hex: "#f43f5e", dot: "bg-rose-500", tile: "bg-rose-50 text-rose-800 ring-rose-200 hover:bg-rose-100" },
  cleaning: { label: "Cleaning", hex: "#f59e0b", dot: "bg-amber-500", tile: "bg-amber-50 text-amber-800 ring-amber-200 hover:bg-amber-100" },
  reserved: { label: "Reserved", hex: "#6366f1", dot: "bg-indigo-500", tile: "bg-indigo-50 text-indigo-800 ring-indigo-200 hover:bg-indigo-100" },
};
export const KEYS = Object.keys(STATUS);

export function Glass({ className = "", children }) {
  return (
    <section className={`group relative rounded-3xl border border-slate-200 bg-white/80 p-5 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,23,42,0.07)] transition duration-300 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white ${className}`}>
      {children}
    </section>
  );
}

export function Backdrop() {
  return (
    <>
      <div className="pointer-events-none fixed -left-32 -top-32 size-[28rem] rounded-full bg-indigo-300/30 blur-[120px]" />
      <div className="pointer-events-none fixed -right-24 top-1/3 size-[26rem] rounded-full bg-cyan-200/50 blur-[120px]" />
      <div className="pointer-events-none fixed bottom-0 left-1/3 size-[24rem] rounded-full bg-emerald-200/50 blur-[120px]" />
    </>
  );
}

export function Stat({ label, value, hint, status }) {
  return (
    <Glass className="flex flex-col justify-between">
      <div className="flex items-center gap-2 text-sm text-slate-500"><span className={`size-2.5 rounded-full ${STATUS[status].dot}`} />{label}</div>
      <div>
        <div className="origin-left text-5xl font-bold tabular-nums tracking-tight text-slate-900 transition group-hover:scale-105">{value}</div>
        <div className="mt-1 text-sm text-slate-500">{hint}</div>
      </div>
    </Glass>
  );
}

export function Donut({ counts, total }) {
  const R = 52, C = 2 * Math.PI * R;
  let acc = 0;
  const rate = total ? Math.round((counts.occupied / total) * 100) : 0;
  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <div className="relative size-48 shrink-0">
        <svg viewBox="0 0 120 120" className="size-full -rotate-90" role="img" aria-label={`${rate} percent of beds occupied`}>
          <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(15,23,42,0.07)" strokeWidth="10" />
          {KEYS.map((k) => {
            const dash = total ? (counts[k] / total) * C : 0;
            const len = Math.max(dash - 2, 0);
            const el = <circle key={k} cx="60" cy="60" r={R} fill="none" stroke={STATUS[k].hex} strokeWidth="10"
              strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc} style={{ transition: "all .6s ease" }} />;
            acc += dash;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-bold tabular-nums text-slate-900">{rate}%</span>
          <span className="text-xs uppercase tracking-widest text-slate-500">occupied</span>
        </div>
      </div>
      <ul className="grid w-full grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-1">
        {KEYS.map((k) => (
          <li key={k} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2 text-slate-700"><span className={`size-2.5 rounded-full ${STATUS[k].dot}`} />{STATUS[k].label}</span>
            <span className="font-bold tabular-nums text-slate-900">{counts[k]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function WardBars({ wards }) {
  return (
    <ul className="grid gap-x-10 gap-y-5 md:grid-cols-2">
      {wards.map((w) => (
        <li key={w.wardId}>
          <div className="mb-1.5 flex justify-between text-sm"><span className="text-slate-700">{w.ward}</span><span className="font-bold tabular-nums text-slate-900">{w.occupancyRate}%</span></div>
          <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-200">
            {KEYS.map((k) => <span key={k} className={`${STATUS[k].dot} transition-all duration-500`} style={{ width: `${(w.counts[k] / w.total) * 100}%` }} />)}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function WardSelect({ value, onChange, wards }) {
  const [open, setOpen] = useState(false);
  const options = [{ id: "all", name: "All wards" }, ...wards.map((w) => ({ id: w.wardId, name: w.ward }))];
  const current = options.find((o) => o.id === value)?.name ?? "All wards";
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} aria-haspopup="listbox" aria-expanded={open}
        className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-900 backdrop-blur transition hover:border-cyan-500/50 hover:bg-slate-100 active:scale-95">
        {current}
        <svg className={`size-4 text-slate-500 transition ${open ? "rotate-180" : ""}`} viewBox="0 0 20 20" fill="currentColor"><path d="M5.5 7.5 10 12l4.5-4.5-1-1L10 10 6.5 6.5z" /></svg>
      </button>
      {open && (
        <>
          <button className="fixed inset-0 z-30 cursor-default" aria-label="Close menu" onClick={() => setOpen(false)} />
          <ul role="listbox" className="absolute right-0 z-40 mt-2 w-48 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10 backdrop-blur-xl">
            {options.map((o) => (
              <li key={o.id}><button role="option" aria-selected={o.id === value} onClick={() => { onChange(o.id); setOpen(false); }}
                className={`w-full rounded-xl px-3 py-2 text-left text-sm transition hover:bg-slate-100 ${o.id === value ? "bg-indigo-50 text-indigo-700" : "text-slate-700"}`}>{o.name}</button></li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
