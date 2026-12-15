'use client';
import { useCallback, useEffect, useState } from 'react';
import type { Appointment } from '@/lib/types';
import { AppointmentList } from './AppointmentList';
import { Chat } from './Chat';
import { useFlash } from './useFlash';

const sig = (a: Appointment) => `${a.date} ${a.time} ${a.status}`;

export function PatientApp() {
  const [items, setItems] = useState<Appointment[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [signal, setSignal] = useState(0);
  const [flash, track] = useFlash<Appointment>(sig);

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

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start">
      <Chat reloadSignal={signal} onChanged={() => { load(); setSignal((s) => s + 1); }} />
      <AppointmentList items={items} flash={flash} error={error} loaded={loaded} />
    </div>
  );
}
