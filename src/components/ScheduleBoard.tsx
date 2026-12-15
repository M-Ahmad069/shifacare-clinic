'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CLINIC_TODAY } from '@/lib/config';
import { formatShort } from '@/lib/dates';
import type { Appointment, ChangeLogEntry } from '@/lib/types';
import { Spinner } from './ChatCards';
import { Toast, useToast } from './Toast';
import { useFlash } from './useFlash';

type Doc = { id: number; name: string };
const sig = (a: Appointment) => `${a.date} ${a.time} ${a.status}`;
const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' });
const DOT = { BOOKED: 'bg-ok', RESCHEDULED: 'bg-brand', CANCELLED: 'bg-clay' } as const;
const stamp = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' }) + ' ' + clock(iso);

function Status({ s }: { s: Appointment['status'] }) {
  const on = s === 'BOOKED';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${on ? 'bg-ok-soft text-ok' : 'bg-sunken text-muted'}`}>
      <span className={`size-1.5 rounded-full ${on ? 'bg-ok' : 'bg-subtle'}`} aria-hidden="true" />{on ? 'Booked' : 'Cancelled'}
    </span>
  );
}
const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
function Person({ name, off }: { name: string; off?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden="true" className={`grid size-8 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${off ? 'bg-sunken text-muted' : 'bg-brand-soft text-brand-dark'}`}>{initials(name)}</span>
      <span className="font-medium text-ink">{name}</span>
    </span>
  );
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
  const [toast, showToast] = useToast();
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
  useEffect(() => {
    if (!confirmReset) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && !resetting) setConfirmReset(false); };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [confirmReset, resetting]);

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
      showToast({ text: 'Demo data has been reset.' });
      await load();
    } catch { showToast({ text: 'Reset failed. Please try again.', tone: 'error' }); }
    setResetting(false);
    setConfirmReset(false);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[2rem] font-semibold leading-tight tracking-[-0.015em]">{reception ? 'Reception desk' : 'My schedule'}</h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted" aria-live="off">
            <span className={error ? 'size-2.5 rounded-full bg-clay' : 'live scale-75'} aria-hidden="true" />
            <span>{updated ? <>Live · updated <span className="tabular-nums">{updated}</span></> : 'Loading…'}</span>
          </p>
        </div>
        <div className="flex gap-1.5">
          {reception && <button className="btn btn-quiet danger text-sm" onClick={() => setConfirmReset(true)}>Reset demo data</button>}
          <button className="btn btn-ghost text-sm" onClick={load} disabled={spinning}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={spinning ? 'animate-spin' : ''}><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" /></svg>
            {spinning ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 divide-x divide-line overflow-hidden rounded-2xl border border-line bg-card shadow-xs">
        {([['In view', items.length, items.length === 1 ? 'appointment' : 'appointments'], ['Booked', booked, 'active'], ['Today', today, formatShort(CLINIC_TODAY)]] as const).map(([k, v, sub]) => (
          <div key={k} className="px-4 py-3.5 sm:px-6 sm:py-4">
            <p className="text-xs font-medium text-muted sm:text-sm">{k}</p>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
              <span key={v} className="swap font-display text-3xl font-semibold tabular-nums leading-none text-ink sm:text-4xl">{v}</span>
              <span className="text-xs text-subtle">{sub}</span>
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
        {reception && (
          <label className="label w-full sm:w-auto">Doctor
            <select className="field mt-1.5 min-h-[46px] min-w-48 sm:w-auto text-sm font-medium normal-case tracking-normal text-ink" value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
              <option value="">All doctors</option>
              {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
        )}
        <div className="w-full sm:w-auto">
          <label htmlFor="date-f" className="label block">Date</label>
          <span className="mt-1.5 flex gap-2">
            <input id="date-f" type="date" className="field min-h-[46px] min-w-0 flex-1 text-sm font-medium" value={date} onChange={(e) => setDate(e.target.value)} />
            <span className="seg">
              <button aria-pressed={date === CLINIC_TODAY} onClick={() => setDate(CLINIC_TODAY)}>Today</button>
              <button aria-pressed={!date} onClick={() => setDate('')}>Any date</button>
            </span>
          </span>
        </div>
        <div role="group" aria-labelledby="status-l">
          <span id="status-l" className="label block">Status</span>
          <span className="seg mt-1.5 flex">
          {(['ALL', 'BOOKED', 'CANCELLED'] as const).map((s) => (
            <button key={s} aria-pressed={status === s} onClick={() => setStatus(s)}>
              {s === 'ALL' ? 'All' : s === 'BOOKED' ? 'Booked' : 'Cancelled'}
            </button>
          ))}
          </span>
        </div>
      </div>

      {error && <p role="alert" className="rounded-lg bg-clay-soft px-3 py-2 text-sm text-clay-ink">{error}</p>}

      <div className={`grid gap-5 ${reception ? 'xl:grid-cols-[minmax(0,1fr)_22rem]' : ''}`}>
        <section aria-label="Appointments" className="min-w-0">
          {!loaded ? <div className="h-40 animate-pulse rounded-xl bg-line/50" /> : !rows.length ? (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-line-strong px-4 py-12 text-center">
              <p className="font-semibold">No appointments match these filters</p>
              <p className="mt-1 text-sm text-muted">Try another date or status.</p>
              {(date || status !== 'ALL' || doctorId) && <button className="btn btn-ghost mt-4 text-sm" onClick={() => { setDate(''); setStatus('ALL'); setDoctorId(''); }}>Clear filters</button>}
            </div>
          ) : (
            <>
              <div className="hidden overflow-hidden rounded-2xl border border-line bg-card shadow-xs md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line bg-paper/60">
                    <tr>{['Patient', ...(reception ? ['Doctor'] : []), 'Date', 'Time', 'Status', 'Last change'].map((h) => <th key={h} className="label px-4 py-2.5 first:pl-5">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {rows.map((a) => (
                      <tr key={a.id} className={`border-t border-line align-middle transition-colors first:border-t-0 hover:bg-paper/50 ${a.status === 'CANCELLED' ? 'text-muted' : ''} ${flash.has(a.id) ? 'flash' : ''}`}>
                        <td className="py-3 pl-5 pr-4 whitespace-nowrap"><Person name={a.patientName ?? ''} off={a.status === 'CANCELLED'} /></td>
                        {reception && <td className="px-4 py-3">{a.doctorName}<span className="block text-xs text-muted">{a.speciality}</span></td>}
                        <td className="px-4 py-3 font-medium whitespace-nowrap">{formatShort(a.date)}</td>
                        <td className="px-4 py-3 font-medium tabular-nums">{a.time}</td>
                        <td className="px-4 py-3"><Status s={a.status} /></td>
                        <td className="max-w-64 px-4 py-3 text-xs leading-relaxed text-muted">{lastChange.get(a.id)?.text ?? <span className="text-subtle">No changes</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="space-y-3 md:hidden">
                {rows.map((a) => (
                  <li key={a.id} className={`rounded-2xl border border-line bg-card p-4 shadow-xs ${a.status === 'CANCELLED' ? 'opacity-70' : ''} ${flash.has(a.id) ? 'flash' : ''}`}>
                    <div className="flex items-center justify-between gap-2">
                      <Person name={a.patientName ?? ''} off={a.status === 'CANCELLED'} /><Status s={a.status} />
                    </div>
                    <p className="mt-2 text-sm">{formatShort(a.date)} · <span className="tabular-nums">{a.time}</span>{reception && <> · {a.doctorName}</>}</p>
                    {lastChange.get(a.id) && <p className="mt-2 border-t border-line pt-2 text-xs text-muted">{lastChange.get(a.id)!.text}</p>}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        {reception && (
          <aside aria-labelledby="hist-h" className="rounded-2xl border border-line bg-card shadow-xs xl:self-start">
            <h2 id="hist-h" className="flex items-baseline justify-between border-b border-line px-5 py-3.5 font-display text-lg font-semibold">Change history{feed.length > 0 && <span className="font-sans text-xs font-normal text-muted">latest first</span>}</h2>
            {feed.length ? (
              <ol className="max-h-[32rem] divide-y divide-line overflow-y-auto">
                {feed.map((h) => (
                  <li key={h.id} className="flex gap-3 px-5 py-3 text-sm">
                    <span className={`mt-1.5 size-2 shrink-0 rounded-full ${DOT[h.action]}`} aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="leading-snug">{h.text}</p>
                      <p className="mt-0.5 text-xs text-muted">{h.byName ? `${h.byName} · ` : ''}<time dateTime={h.at}>{stamp(h.at)}</time></p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="px-5 py-8 text-center">
                <p className="text-sm font-medium">No changes yet</p>
                <p className="mt-1 text-xs text-muted">Bookings, moves and cancellations appear here as they happen.</p>
              </div>
            )}
          </aside>
        )}
      </div>

      {confirmReset && (
        <div className="fade-in fixed inset-0 z-30 grid place-items-center bg-ink/50 p-4 backdrop-blur-[2px]" onClick={() => !resetting && setConfirmReset(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="reset-h" className="lift w-full max-w-md rounded-2xl bg-card p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 id="reset-h" className="font-display text-2xl font-semibold">Reset demo data?</h2>
            <p className="mt-2 text-muted">All appointments, chats and change history go back to the starting demo state. This cannot be undone.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button className="btn btn-ghost" autoFocus onClick={() => setConfirmReset(false)} disabled={resetting}>Keep data</button>
              <button className="btn btn-danger" onClick={reset} disabled={resetting} aria-busy={resetting}>{resetting ? <><Spinner />Resetting…</> : 'Yes, reset'}</button>
            </div>
          </div>
        </div>
      )}
      <Toast toast={toast} />
    </div>
  );
}
