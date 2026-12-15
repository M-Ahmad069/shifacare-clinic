'use client';
import { useState } from 'react';
import type { ConfirmCard as Confirm, SlotsCard as Slots } from '@/lib/types';

const ACTION = { book: 'Book appointment', reschedule: 'Reschedule appointment', cancel: 'Cancel appointment' } as const;
const DONE = {
  CONFIRMED: { label: 'Confirmed', cls: 'bg-ok-soft text-ok', card: 'border-ok/45', head: 'bg-ok' },
  CANCELLED: { label: 'Not applied, nothing changed', cls: 'bg-line text-muted', card: 'border-line', head: 'bg-[#7c8a84]' },
  EXPIRED: { label: 'Expired', cls: 'bg-warn-soft text-[#7a5a00]', card: 'border-line', head: 'bg-[#7c8a84]' },
  FAILED: { label: 'Could not be applied', cls: 'bg-clay-soft text-[#7d3414]', card: 'border-clay/40', head: 'bg-clay' },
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
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{both ? 'From' : 'When'}</dt>
              <dd className={both ? 'text-muted line-through decoration-muted/70' : `font-semibold ${cancel && status === 'CONFIRMED' ? 'text-muted line-through' : ''}`}>{card.oldLabel}</dd>
            </>
          )}
          {card.newLabel && (
            <>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{both ? 'To' : 'When'}</dt>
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
            <button className={`btn ${cancel ? 'btn-danger' : 'btn-primary'} flex-1 sm:flex-none`} disabled={!!busy} onClick={() => act('confirm')}>
              {busy === 'confirm' ? <><Spinner />{cancel ? 'Cancelling…' : 'Confirming…'}</> : cancel ? 'Yes, cancel it' : 'Confirm'}
            </button>
            <button className="btn btn-ghost flex-1 sm:flex-none" disabled={!!busy} onClick={() => act('decline')}>
              {busy === 'decline' ? <><Spinner />One moment…</> : cancel ? 'Keep appointment' : 'Cancel'}
            </button>
          </div>
        )}
        {/* success is said by the badge + the assistant's follow-up message */}
        {note && !note.ok && <p role="alert" className="rise text-sm font-medium text-[#7d3414]">{note.text}</p>}
      </div>
    </div>
  );
}

export function Spinner() {
  return <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />;
}

export function SlotsCard({ card, disabled, onPick }: { card: Slots; disabled: boolean; onPick: (text: string) => void }) {
  return (
    <div className="rise mt-2 rounded-xl border border-line bg-white p-3">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Free slots with {card.doctorName}</p>
      <div className="stagger flex flex-wrap gap-2">
        {card.slots.map((s, i) => (
          <button key={s.date + s.time} style={{ '--i': i } as React.CSSProperties} disabled={disabled} onClick={() => onPick(`${s.label} works for me`)}
            className="press min-h-11 rounded-[1.375rem] border border-brand/40 bg-brand-soft/50 px-4 py-1.5 text-sm font-medium text-brand-dark hover:border-brand hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-50">
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
