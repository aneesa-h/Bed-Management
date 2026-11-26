import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { STATUS, KEYS } from "./ui";

function BedTile({ bed, open, busy, onToggle, onPick }) {
  const s = STATUS[bed.status];
  return (
    <li className={`relative ${open ? "z-20" : ""}`}>
      <button onClick={onToggle} aria-expanded={open} aria-label={`Bed ${bed.number}, ${s.label}. Change status`}
        className={`flex h-20 w-full flex-col justify-between rounded-2xl p-3 text-left ring-1 transition duration-200 hover:-translate-y-0.5 active:scale-95 ${s.tile}`}>
        <span className="text-base font-bold">{bed.number}</span>
        <span className="text-xs opacity-80">{s.label}</span>
      </button>
      {open && (
        <div className="absolute left-0 right-0 top-full mt-1.5 rounded-2xl border border-slate-200 bg-white p-1 shadow-xl shadow-slate-900/10 backdrop-blur-xl">
          {KEYS.map((k) => (
            <button key={k} disabled={busy} onClick={() => (k === bed.status ? onToggle() : onPick(k))}
              className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-sm text-slate-700 transition hover:bg-slate-100 disabled:opacity-50">
              <span className={`size-2.5 rounded-full ${STATUS[k].dot}`} />{STATUS[k].label}
              {k === bed.status && <span className="ml-auto text-xs text-slate-400">now</span>}
            </button>
          ))}
        </div>
      )}
    </li>
  );
}

export default function BedGrid({ beds, onChanged }) {
  const queryClient = useQueryClient();
  const [openId, setOpenId] = useState(null);

  const change = useMutation({
    mutationFn: ({ bed, status }) => api(`/beds/${bed._id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
    onSuccess: (_, { bed, status }) => {
      setOpenId(null);
      queryClient.invalidateQueries({ queryKey: ["beds"] });
      queryClient.invalidateQueries({ queryKey: ["summary"] });
      onChanged(`${bed.number} is now ${STATUS[status].label.toLowerCase()}`);
    },
  });

  if (beds.length === 0) return <p className="py-6 text-slate-500">No beds here yet. An admin can add beds to this ward.</p>;

  const groups = new Map();
  for (const b of beds) groups.set(b.ward.name, [...(groups.get(b.ward.name) ?? []), b]);

  return (
    <div className="space-y-8">
      {[...groups].map(([ward, list]) => (
        <div key={ward}>
          <h3 className="mb-3 text-base font-bold text-slate-700">{ward}</h3>
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
            {list.map((b) => (
              <BedTile key={b._id} bed={b} open={openId === b._id} busy={change.isPending}
                onToggle={() => setOpenId(openId === b._id ? null : b._id)} onPick={(status) => change.mutate({ bed: b, status })} />
            ))}
          </ul>
        </div>
      ))}
      {change.isError && <p role="alert" className="font-bold text-rose-600">Could not update the bed. Try again.</p>}
    </div>
  );
}
