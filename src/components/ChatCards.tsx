'use client';
import { useState } from 'react';
import type { ConfirmCard as Confirm, SlotsCard as Slots } from '@/lib/types';

const ACTION = { book: 'Book appointment', reschedule: 'Reschedule appointment', cancel: 'Cancel appointment' } as const;
const DONE = {
  CONFIRMED: { label: 'Confirmed', cls: 'bg-ok-soft text-ok' },
  CANCELLED: { label: 'Not applied', cls: 'bg-line text-muted' },
  EXPIRED: { label: 'Expired', cls: 'bg-warn-soft text-[#7a5a00]' },
  FAILED: { label: 'Could not be applied', cls: 'bg-clay-soft text-[#7d3414]' },
} as const;

export function ConfirmCard({ card, onResolved }: { card: Confirm; onResolved: () => void }) {
  const [busy, setBusy] = useState<'confirm' | 'decline' | null>(null);
  const [local, setStatus] = useState<Confirm['status'] | null>(null);
  const status = local ?? card.status;
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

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
      if (res.ok || res.status === 409) onResolved();
    } catch {
      setNote({ ok: false, text: 'Network problem. Please try again.' });
    }
    setBusy(null);
  }

  const done = status !== 'PENDING' ? DONE[status] : null;
  return (
    <div className="rise mt-2 overflow-hidden rounded-xl border-2 border-brand/40 bg-white">
      <div className="flex items-center justify-between bg-brand px-4 py-2 text-white">
        <span className="text-sm font-semibold">{ACTION[card.action]}</span>
        <span className="text-sm opacity-90">{card.doctorName}</span>
      </div>
      <div className="space-y-2 p-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {card.oldLabel && <span className={card.newLabel ? 'text-muted line-through' : 'font-semibold'}>{card.oldLabel}</span>}
          {card.oldLabel && card.newLabel && <span aria-label="to" className="text-brand">→</span>}
          {card.newLabel && <span className="font-semibold text-brand-dark">{card.newLabel}</span>}
        </div>
        <p className="text-[15px]">{card.question}</p>
        {done ? (
          <span className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${done.cls}`}>{done.label}</span>
        ) : (
          <div className="flex flex-wrap gap-2 pt-1">
            <button className="btn btn-primary" disabled={!!busy} onClick={() => act('confirm')}>{busy === 'confirm' ? 'Confirming…' : 'Confirm'}</button>
            <button className="btn btn-ghost" disabled={!!busy} onClick={() => act('decline')}>{busy === 'decline' ? 'Cancelling…' : 'Cancel'}</button>
          </div>
        )}
        {note && <p role={note.ok ? 'status' : 'alert'} className={`text-sm ${note.ok ? 'text-ok' : 'text-[#7d3414]'}`}>{note.text}</p>}
      </div>
    </div>
  );
}

export function SlotsCard({ card, disabled, onPick }: { card: Slots; disabled: boolean; onPick: (text: string) => void }) {
  return (
    <div className="rise mt-2 rounded-xl border border-line bg-white p-3">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Free slots with {card.doctorName}</p>
      <div className="flex flex-wrap gap-2">
        {card.slots.map((s) => (
          <button key={s.date + s.time} disabled={disabled} onClick={() => onPick(`Book ${s.label}`)}
            className="min-h-11 rounded-full border border-brand/40 bg-brand-soft/50 px-4 text-sm font-medium text-brand-dark hover:bg-brand-soft disabled:opacity-50">
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
