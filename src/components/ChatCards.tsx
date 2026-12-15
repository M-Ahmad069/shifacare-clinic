'use client';
import { useState } from 'react';
import { formatShort } from '@/lib/dates';
import type { ConfirmCard as Confirm, SlotsCard as Slots } from '@/lib/types';

const ACTION = { book: 'Book appointment', reschedule: 'Reschedule appointment', cancel: 'Cancel appointment' } as const;
const DONE = {
  CONFIRMED: { label: 'Confirmed', cls: 'bg-ok-soft text-ok', card: 'border-ok/45', head: 'bg-ok' },
  CANCELLED: { label: 'Not applied, nothing changed', cls: 'bg-line text-muted', card: 'border-line', head: 'bg-inactive' },
  EXPIRED: { label: 'Expired', cls: 'bg-warn-soft text-warn', card: 'border-line', head: 'bg-inactive' },
  FAILED: { label: 'Could not be applied', cls: 'bg-clay-soft text-clay-ink', card: 'border-clay/40', head: 'bg-clay' },
} as const;

function Tick() {
  return (
    <svg className="tick" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ConfirmCard({ card, onResolved, showQuestion = true }: { card: Confirm; onResolved: (kind: 'confirm' | 'decline') => void; showQuestion?: boolean }) {
  const [busy, setBusy] = useState<'confirm' | 'decline' | null>(null);
  const [local, setStatus] = useState<Confirm['status'] | null>(null);
  const status = local ?? card.status;
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const cancel = card.action === 'cancel';

  async function act(kind: 'confirm' | 'decline') {
    setBusy(kind);
    setNote(null);
    try {
      const res = await fetch(`/api/pending/${card.pendingId}/${kind}`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setStatus(kind === 'confirm' ? 'CONFIRMED' : 'CANCELLED');
        setNote({ ok: true, text: data.message });
      } else if (res.status === 409) {
        setStatus(data.code === 'EXPIRED' ? 'EXPIRED' : 'FAILED');
        setNote({ ok: false, text: data.message });
      } else setNote({ ok: false, text: data.message || data.error || 'Something went wrong. Please try again.' });
      if (res.ok) onResolved(kind);
      else if (res.status === 409) onResolved('decline');
    } catch {
      setNote({ ok: false, text: 'Network problem. Please try again.' });
    }
    setBusy(null);
  }

  const done = status !== 'PENDING' ? DONE[status] : null;
  const both = card.oldLabel && card.newLabel;
  return (
    <div className={`lift mt-2 overflow-hidden rounded-xl border-2 bg-white shadow-[0_8px_24px_-12px_rgb(14_92_82/.35)] transition-[border-color,box-shadow] duration-300 ${done ? `${done.card} shadow-none` : 'border-brand/40'}`}>
      <div className={`flex flex-wrap items-center justify-between gap-x-3 px-4 py-2 text-white transition-colors duration-300 ${done ? done.head : cancel ? 'bg-clay' : 'bg-brand'}`}>
        <span className="text-sm font-semibold">{ACTION[card.action]}</span>
        <span className="text-sm opacity-90">{card.doctorName}</span>
      </div>
      <div className="space-y-3 p-4">
        <dl className={`grid gap-1.5 rounded-lg bg-paper/70 px-3 py-2.5 ${both ? 'sm:grid-cols-[auto_1fr] sm:items-baseline sm:gap-x-3' : 'grid-cols-[auto_1fr] items-baseline gap-x-3'}`}>
          {card.oldLabel && (
            <>
              <dt className="label">{both ? 'From' : 'When'}</dt>
              <dd className={both ? 'text-muted line-through decoration-muted/70' : `font-semibold ${cancel && status === 'CONFIRMED' ? 'text-muted line-through' : ''}`}>{card.oldLabel}</dd>
            </>
          )}
          {card.newLabel && (
            <>
              <dt className="label">{both ? 'To' : 'When'}</dt>
              <dd className="text-lg font-semibold leading-snug text-brand-dark">{card.newLabel}</dd>
            </>
          )}
        </dl>
        {showQuestion && <p className="text-[15px]">{card.question}</p>}
        {done ? (
          <p key={status} className={`pop inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${done.cls}`}>
            {status === 'CONFIRMED' && <Tick />}{done.label}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2 pt-1">
            <button className={`btn ${cancel ? 'btn-danger' : 'btn-primary'} flex-1 sm:flex-none`} disabled={!!busy} aria-busy={busy === 'confirm'} onClick={() => act('confirm')}>
              {busy === 'confirm' ? <><Spinner />{cancel ? 'Cancelling…' : 'Confirming…'}</> : cancel ? 'Yes, cancel it' : 'Confirm'}
            </button>
            <button className="btn btn-ghost flex-1 sm:flex-none" disabled={!!busy} onClick={() => act('decline')}>
              {busy === 'decline' ? <><Spinner />One moment…</> : cancel ? 'Keep appointment' : 'Cancel'}
            </button>
          </div>
        )}
        {/* success is said by the badge + the assistant's follow-up message */}
        {note && !note.ok && <p role="alert" className="rise text-sm font-medium text-clay-ink">{note.text}</p>}
      </div>
    </div>
  );
}

export function Spinner() {
  return <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />;
}

export function SlotsCard({ card, disabled, onPick }: { card: Slots; disabled: boolean; onPick: (text: string) => void }) {
  const oneDay = card.slots.every((s) => s.date === card.slots[0]?.date);
  return (
    <div className="rise mt-2 rounded-xl border border-line bg-white p-3.5">
      <p className="mb-2.5 text-sm text-muted">
        Free {oneDay && card.slots[0] ? <>on <span className="font-semibold text-ink">{formatShort(card.slots[0].date)}</span> </> : ''}with <span className="font-semibold text-ink">{card.doctorName}</span>
      </p>
      <div className="stagger flex flex-wrap gap-2">
        {card.slots.map((s, i) => (
          <button key={s.date + s.time} style={{ '--i': i } as React.CSSProperties} disabled={disabled} onClick={() => onPick(`${s.label} works for me`)} aria-label={s.label}
            className={`press min-h-11 rounded-xl border border-brand/35 bg-brand-soft/40 px-4 py-1.5 text-sm font-semibold text-brand-dark hover:border-brand hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-50 ${oneDay ? 'tabular-nums' : ''}`}>
            {oneDay ? s.time : s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
