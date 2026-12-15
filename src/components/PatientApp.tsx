'use client';
import { useCallback, useEffect, useState } from 'react';
import type { Appointment } from '@/lib/types';
import { AppointmentList } from './AppointmentList';
import { Chat } from './Chat';
import { Toast, useToast } from './Toast';
import { useFlash } from './useFlash';

const sig = (a: Appointment) => `${a.date} ${a.time} ${a.status}`;
const RESULT = { confirm: 'Done. Your appointments are updated.', decline: 'Okay, nothing was changed.' } as const;

export function PatientApp() {
  const [items, setItems] = useState<Appointment[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [signal, setSignal] = useState(0);
  const [flash, track, was] = useFlash<Appointment>(sig);
  const [toast, showToast] = useToast();

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/me/appointments', { cache: 'no-store' });
      if (!res.ok) throw new Error();
      const list: Appointment[] = (await res.json()).appointments;
      track(list);
      setItems(list);
      setError('');
    } catch {
      setError('Could not load your appointments.');
    }
    setLoaded(true);
  }, [track]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount / interval
  useEffect(() => { load(); }, [load]);

  function changed(kind?: 'confirm' | 'decline') {
    load();
    setSignal((s) => s + 1);
    if (!kind) return;
    // On a phone the list sits below the chat, so offer a jump to it.
    const below = window.matchMedia('(max-width: 1023px)').matches;
    showToast({
      text: RESULT[kind],
      action: kind === 'confirm' && below
        ? { label: 'View', run: () => document.getElementById('my-appointments')?.scrollIntoView({ behavior: 'smooth' }) }
        : undefined,
    });
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start">
      <Chat reloadSignal={signal} onChanged={changed} />
      <AppointmentList items={items} flash={flash} was={was} error={error} loaded={loaded} />
      <Toast toast={toast} />
    </div>
  );
}
