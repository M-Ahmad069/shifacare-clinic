'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CLINIC_TODAY } from '@/lib/config';
import { formatShort } from '@/lib/dates';
import type { Appointment, ChangeLogEntry } from '@/lib/types';
import { useFlash } from './useFlash';

type Doc = { id: number; name: string };
const sig = (a: Appointment) => `${a.date} ${a.time} ${a.status}`;
const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' });
const stamp = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' }) + ' ' + clock(iso);

function Status({ s }: { s: Appointment['status'] }) {
  return s === 'BOOKED'
    ? <span className="rounded-full bg-ok-soft px-2.5 py-0.5 text-xs font-semibold text-ok">Booked</span>
    : <span className="rounded-full bg-line px-2.5 py-0.5 text-xs font-semibold text-muted">Cancelled</span>;
}

/** Reception: all appointments + filters + reset. Doctor: own schedule, read-only (the API scopes it). */
export function ScheduleBoard({ mode }: { mode: 'reception' | 'doctor' }) {
  const reception = mode === 'reception';
  const [items, setItems] = useState<Appointment[]>([]);
  const [history, setHistory] = useState<ChangeLogEntry[]>([]);
  const [doctors, setDoctors] = useState<Doc[]>([]);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState<'ALL' | 'BOOKED' | 'CANCELLED'>('ALL');
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [updated, setUpdated] = useState('');
  const [spinning, setSpinning] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [toast, setToast] = useState('');
  const [flash, track] = useFlash<Appointment>(sig);

  const load = useCallback(async () => {
    setSpinning(true);
    try {
      const q = new URLSearchParams();
      if (doctorId) q.set('doctorId', doctorId);
      if (date) q.set('date', date);
      const res = await fetch(`/api/reception/appointments?${q}`, { cache: 'no-store' });
      if (!res.ok) throw new Error();
      const d = await res.json();
      track(d.appointments);
      setItems(d.appointments);
      setHistory(d.history);
      setError('');
      setUpdated(new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Karachi' }));
    } catch {
      setError('Could not refresh. Showing the last data we have.');
    }
    setLoaded(true);
    setSpinning(false);
  }, [doctorId, date, track]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount / interval
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, [load]);
  useEffect(() => {
    if (reception) fetch('/api/doctors').then((r) => r.json()).then((d) => setDoctors(d.doctors)).catch(() => {});
  }, [reception]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(''), 4500); return () => clearTimeout(t); } }, [toast]);

  const rows = useMemo(
    () => items.filter((a) => status === 'ALL' || a.status === status).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
    [items, status],
  );
  const lastChange = useMemo(() => {
    const m = new Map<number, ChangeLogEntry>();
    for (const h of history) { const p = m.get(h.appointmentId); if (!p || h.at > p.at) m.set(h.appointmentId, h); }
    return m;
  }, [history]);
  const feed = useMemo(() => [...history].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 40), [history]);
  const booked = items.filter((a) => a.status === 'BOOKED').length;
  const today = items.filter((a) => a.status === 'BOOKED' && a.date === CLINIC_TODAY).length;

  async function reset() {
    setResetting(true);
    try {
      const res = await fetch('/api/reception/reset', { method: 'POST' });
      if (!res.ok) throw new Error();
      setToast('Demo data has been reset.');
      await load();
    } catch { setToast('Reset failed. Please try again.'); }
    setResetting(false);
    setConfirmReset(false);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold">{reception ? 'Reception desk' : 'My schedule'}</h1>
          <p className="text-sm text-muted" aria-live="off">{updated ? `Updated ${updated} · refreshes every 10 s` : 'Loading…'}</p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-ghost" onClick={load} disabled={spinning}>
            <span className={spinning ? 'inline-block animate-spin' : ''} aria-hidden="true">↻</span> Refresh
          </button>
          {reception && <button className="btn btn-danger" onClick={() => setConfirmReset(true)}>Reset demo data</button>}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[['Total', items.length], ['Booked', booked], [`Today (${formatShort(CLINIC_TODAY)})`, today]].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-line bg-card px-4 py-3">
            <p className="font-display text-3xl font-semibold text-brand">{v}</p>
            <p className="text-xs text-muted sm:text-sm">{k}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-card p-3">
        {reception && (
          <label className="text-sm font-medium">Doctor
            <select className="field mt-1 min-w-44" value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
              <option value="">All doctors</option>
              {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
        )}
        <label className="text-sm font-medium">Date
          <span className="mt-1 flex gap-2">
            <input type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />
            <button className="btn btn-ghost" onClick={() => setDate(CLINIC_TODAY)}>Today</button>
            <button className="btn btn-ghost" onClick={() => setDate('')} disabled={!date}>All</button>
          </span>
        </label>
        <div role="group" aria-label="Status" className="flex gap-1.5">
          {(['ALL', 'BOOKED', 'CANCELLED'] as const).map((s) => (
            <button key={s} aria-pressed={status === s} onClick={() => setStatus(s)}
              className={`min-h-11 rounded-full border px-4 text-sm font-medium ${status === s ? 'border-brand bg-brand text-white' : 'border-line bg-white'}`}>
              {s === 'ALL' ? 'All' : s === 'BOOKED' ? 'Booked' : 'Cancelled'}
            </button>
          ))}
        </div>
      </div>

      {error && <p role="alert" className="rounded-lg bg-clay-soft px-3 py-2 text-sm text-[#7d3414]">{error}</p>}

      <div className={`grid gap-5 ${reception ? 'xl:grid-cols-[minmax(0,1fr)_22rem]' : ''}`}>
        <section aria-label="Appointments" className="min-w-0">
          {!loaded ? <div className="h-40 animate-pulse rounded-xl bg-line/50" /> : !rows.length ? (
            <p className="rounded-xl border border-line bg-card px-4 py-10 text-center text-muted">No appointments match these filters.</p>
          ) : (
            <>
              <div className="hidden overflow-hidden rounded-xl border border-line bg-card md:block">
                <table className="w-full text-left text-sm">
                  <thead className="bg-paper text-xs uppercase tracking-wide text-muted">
                    <tr>{['Patient', ...(reception ? ['Doctor'] : []), 'Date', 'Time', 'Status', 'Last change'].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {rows.map((a) => (
                      <tr key={a.id} className={`border-t border-line align-top ${a.status === 'CANCELLED' ? 'text-muted' : ''} ${flash.has(a.id) ? 'flash' : ''}`}>
                        <td className="px-4 py-3 font-medium">{a.patientName}</td>
                        {reception && <td className="px-4 py-3">{a.doctorName}<span className="block text-xs text-muted">{a.speciality}</span></td>}
                        <td className="px-4 py-3 whitespace-nowrap">{formatShort(a.date)}</td>
                        <td className="px-4 py-3 tabular-nums">{a.time}</td>
                        <td className="px-4 py-3"><Status s={a.status} /></td>
                        <td className="px-4 py-3 text-xs">{lastChange.get(a.id)?.text ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="space-y-3 md:hidden">
                {rows.map((a) => (
                  <li key={a.id} className={`rounded-xl border border-line bg-card p-4 ${a.status === 'CANCELLED' ? 'opacity-70' : ''} ${flash.has(a.id) ? 'flash' : ''}`}>
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold">{a.patientName}</p><Status s={a.status} />
                    </div>
                    <p className="mt-1 text-sm">{formatShort(a.date)} · <span className="tabular-nums">{a.time}</span>{reception && <> · {a.doctorName}</>}</p>
                    {lastChange.get(a.id) && <p className="mt-2 border-t border-line pt-2 text-xs text-muted">{lastChange.get(a.id)!.text}</p>}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        {reception && (
          <aside aria-labelledby="hist-h" className="rounded-xl border border-line bg-card xl:self-start">
            <h2 id="hist-h" className="border-b border-line px-4 py-3 font-display text-lg font-semibold">Change history</h2>
            {feed.length ? (
              <ol className="max-h-[32rem] divide-y divide-line overflow-y-auto">
                {feed.map((h) => (
                  <li key={h.id} className="px-4 py-3 text-sm">
                    <p>{h.text}</p>
                    <p className="mt-0.5 text-xs text-muted">{h.byName ? `${h.byName} · ` : ''}{stamp(h.at)}</p>
                  </li>
                ))}
              </ol>
            ) : <p className="px-4 py-6 text-sm text-muted">No changes yet.</p>}
          </aside>
        )}
      </div>

      {confirmReset && (
        <div className="fixed inset-0 z-20 grid place-items-center bg-ink/50 p-4" onClick={() => !resetting && setConfirmReset(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="reset-h" className="rise w-full max-w-md rounded-2xl bg-card p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 id="reset-h" className="font-display text-2xl font-semibold">Reset demo data?</h2>
            <p className="mt-2 text-muted">All appointments, chats and change history go back to the starting demo state. This cannot be undone.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button className="btn btn-ghost" autoFocus onClick={() => setConfirmReset(false)} disabled={resetting}>Keep data</button>
              <button className="btn btn-danger" onClick={reset} disabled={resetting}>{resetting ? 'Resetting…' : 'Yes, reset'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div role="status" className="rise fixed inset-x-4 bottom-5 z-30 mx-auto w-fit rounded-xl bg-ink px-5 py-3 text-sm font-medium text-white shadow-lg">{toast}</div>}
    </div>
  );
}
