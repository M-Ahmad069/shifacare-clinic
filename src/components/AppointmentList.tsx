import { formatLong } from '@/lib/dates';
import type { Appointment } from '@/lib/types';

const cmp = (a: Appointment, b: Appointment) => (a.date + a.time).localeCompare(b.date + b.time);

export function AppointmentList({ items, flash, error, loaded }: { items: Appointment[]; flash: Set<number>; error: string; loaded: boolean }) {
  const upcoming = items.filter((a) => a.status === 'BOOKED').sort(cmp);
  const cancelled = items.filter((a) => a.status === 'CANCELLED').sort(cmp);
  return (
    <section aria-labelledby="appts-h" className="flex flex-col rounded-2xl border border-line bg-card shadow-sm">
      <div className="flex items-baseline justify-between border-b border-line px-5 py-4">
        <h2 id="appts-h" className="font-display text-xl font-semibold">My appointments</h2>
        {loaded && <span className="text-sm text-muted">{upcoming.length} upcoming</span>}
      </div>
      <div className="space-y-3 p-4" aria-live="polite">
        {error && <p role="alert" className="rounded-lg bg-clay-soft px-3 py-2 text-sm text-[#7d3414]">{error}</p>}
        {!loaded && !error && <div className="h-24 animate-pulse rounded-xl bg-line/50" />}
        {loaded && !upcoming.length && (
          <p className="rounded-xl bg-paper px-4 py-6 text-center text-sm text-muted">No upcoming appointments. Ask the assistant to book one.</p>
        )}
        {upcoming.map((a) => <Item key={a.id} a={a} flash={flash.has(a.id)} />)}
        {cancelled.length > 0 && (
          <>
            <p className="pt-2 text-xs font-semibold uppercase tracking-wide text-muted">Cancelled</p>
            {cancelled.map((a) => <Item key={a.id} a={a} flash={flash.has(a.id)} />)}
          </>
        )}
      </div>
    </section>
  );
}

function Item({ a, flash }: { a: Appointment; flash: boolean }) {
  const off = a.status === 'CANCELLED';
  const [d, m] = formatLong(a.date).split(' ').slice(1, 3);
  return (
    <article className={`flex gap-4 rounded-xl border p-3 ${off ? 'border-line bg-paper/60 opacity-70' : 'border-brand/25 bg-white'} ${flash ? 'flash' : ''}`}>
      <div className={`flex w-14 shrink-0 flex-col items-center justify-center rounded-lg py-1 ${off ? 'bg-line/60 text-muted' : 'bg-brand text-white'}`} aria-hidden="true">
        <span className="font-display text-2xl font-semibold leading-none">{d}</span>
        <span className="text-xs uppercase">{m.slice(0, 3)}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className={`font-semibold ${off ? 'line-through' : ''}`}>{formatLong(a.date, a.time)}</p>
        <p className="text-sm">{a.doctorName} <span className="text-muted">· {a.speciality}</span></p>
        {a.reason && <p className="mt-0.5 truncate text-sm text-muted">{a.reason}</p>}
      </div>
      {off && <span className="h-fit rounded-full bg-line px-2 py-0.5 text-xs font-medium text-muted">Cancelled</span>}
    </article>
  );
}
