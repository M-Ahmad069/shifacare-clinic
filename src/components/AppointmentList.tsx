import { CLINIC_TODAY } from '@/lib/config';
import { formatLong, formatShort } from '@/lib/dates';
import type { Appointment } from '@/lib/types';

const cmp = (a: Appointment, b: Appointment) => (a.date + a.time).localeCompare(b.date + b.time);
function soon(date: string) {
  const n = Math.round((Date.parse(date) - Date.parse(CLINIC_TODAY)) / 864e5);
  return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n > 1 && n < 7 ? `In ${n} days` : null;
}

export function AppointmentList({ items, flash, was, error, loaded }: {
  items: Appointment[]; flash: Set<number>; was: Map<number, Appointment>; error: string; loaded: boolean;
}) {
  const upcoming = items.filter((a) => a.status === 'BOOKED').sort(cmp);
  const cancelled = items.filter((a) => a.status === 'CANCELLED').sort(cmp);
  return (
    <section id="my-appointments" aria-labelledby="appts-h" className="flex scroll-mt-4 flex-col rounded-2xl border border-line bg-card shadow-sm">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <h2 id="appts-h" className="font-display text-lg font-semibold">My appointments</h2>
        {loaded && <span className="rounded-full bg-sunken px-2.5 py-0.5 text-xs font-medium tabular-nums text-muted">{upcoming.length} upcoming</span>}
      </div>
      <div className="space-y-3 p-4" aria-live="polite">
        {error && <p role="alert" className="rounded-lg bg-clay-soft px-3 py-2 text-sm text-clay-ink">{error}</p>}
        {!loaded && !error && <div className="h-[74px] animate-pulse rounded-xl bg-line/50" />}
        {loaded && !upcoming.length && (
          <div className="rise flex flex-col items-center px-4 py-8 text-center">
            <span aria-hidden="true" className="grid size-11 place-items-center rounded-full bg-brand-soft text-brand">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M8 3v4M16 3v4M3.5 10h17M12 13v4M10 15h4" /></svg>
            </span>
            <p className="mt-3 font-semibold">No upcoming visits</p>
            <p className="mt-1 max-w-[16rem] text-sm text-muted">Ask the assistant to book one. It will show up here.</p>
          </div>
        )}
        {upcoming.map((a) => <Item key={a.id} a={a} flash={flash.has(a.id)} was={was.get(a.id)} />)}
        {cancelled.length > 0 && (
          <>
            <p className="label pt-3">Cancelled</p>
            {cancelled.map((a) => <Item key={a.id} a={a} flash={flash.has(a.id)} was={was.get(a.id)} />)}
          </>
        )}
      </div>
    </section>
  );
}

function Item({ a, flash, was }: { a: Appointment; flash: boolean; was?: Appointment }) {
  const off = a.status === 'CANCELLED';
  const moved = !off && was?.status === 'BOOKED' && (was.date !== a.date || was.time !== a.time);
  const [d, m] = formatLong(a.date).split(' ').slice(1, 3);
  const when = off ? null : soon(a.date);
  return (
    <article className={`flex gap-4 rounded-xl border p-3 transition-[opacity,background-color,border-color] duration-300 ${off ? 'border-line bg-paper/60 opacity-75' : 'border-line bg-white shadow-xs hover:border-brand/30'} ${flash ? (off ? 'flash' : 'flash glow') : ''}`}>
      <div className={`flex w-14 shrink-0 flex-col items-center justify-center rounded-lg py-1 transition-colors duration-300 ${off ? 'bg-line/60 text-muted' : 'bg-brand text-white'}`} aria-hidden="true">
        <span key={d} className={`font-display text-2xl font-semibold leading-none ${flash ? 'swap' : ''}`}>{d}</span>
        <span className="text-xs uppercase">{m.slice(0, 3)}</span>
      </div>
      <div className="min-w-0 flex-1">
        {moved && (
          <p className="text-xs text-muted">
            <span className="sr-only">Moved from </span><span className="struck">{formatShort(was.date, was.time)}</span>
            <span className="ml-1.5 font-semibold text-ok">Moved</span>
          </p>
        )}
        <p key={a.date + a.time} className={`font-semibold leading-snug ${off ? 'line-through decoration-muted/60' : ''} ${moved && flash ? 'swap' : ''}`}>{formatLong(a.date).replace(/ \d{4}$/, '')} · <span className="tabular-nums">{a.time}</span></p>
        <p className="text-sm">{a.doctorName} <span className="text-muted">· {a.speciality}</span></p>
        {a.reason && <p className="mt-0.5 truncate text-sm text-muted">{a.reason}</p>}
      </div>
      {off && <span className="h-fit rounded-full bg-line px-2 py-0.5 text-xs font-medium text-muted">Cancelled</span>}
      {when && <span className="h-fit shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand-dark">{when}</span>}
    </article>
  );
}
