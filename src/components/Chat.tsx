'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatEvent, ChatMessage } from '@/lib/types';
import { ConfirmCard, SlotsCard } from './ChatCards';

const EXAMPLES = [
  'Move my appointment to Friday, same time',
  'Book the dentist on Wednesday at 4',
  'parson busy hoon, Friday kar do',
  'Cancel my appointment',
];

export function Chat({ reloadSignal, onChanged }: { reloadSignal: number; onChanged: () => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [text, setText] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<{ text: string; retry: string } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const busy = status !== null;
  const busyRef = useRef(false);
  busyRef.current = busy;

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/chat', { cache: 'no-store' });
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (!busyRef.current) setMessages(data.messages);
    } catch {
      setError((e) => e ?? { text: 'Could not load your chat history.', retry: '' });
    }
    setLoaded(true);
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount / reload signal
  useEffect(() => { load(); }, [load, reloadSignal]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }); }, [messages, status, error]);

  async function send(raw: string) {
    const msg = raw.trim();
    if (!msg || busy) return;
    setText('');
    setError(null);
    busyRef.current = true;
    setStatus('Thinking…');
    setMessages((m) => [...m, { id: -Date.now(), role: 'user', content: msg, card: null, createdAt: new Date().toISOString() }]);
    let failed: string | null = null;
    try {
      const res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: msg }) });
      if (!res.ok || !res.body) throw new Error();
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      const handle = (line: string) => {
        if (!line.trim()) return;
        const ev = JSON.parse(line) as ChatEvent;
        if (ev.type === 'status') setStatus(ev.text);
        else if (ev.type === 'message') setMessages((m) => [...m, ev.message]);
        else if (ev.type === 'error') failed = ev.text;
      };
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop()!;
        lines.forEach(handle);
      }
      handle(buf);
    } catch {
      failed = failed ?? 'Network problem: the assistant could not be reached.';
    }
    if (failed) setError({ text: failed, retry: msg });
    busyRef.current = false;
    setStatus(null);
    if (!failed) load();
  }

  return (
    <section aria-labelledby="chat-h" className="flex h-[min(78dvh,46rem)] min-h-[30rem] flex-col rounded-2xl border border-line bg-card shadow-sm lg:h-[calc(100dvh-8.5rem)]">
      <div className="flex items-center gap-3 border-b border-line px-5 py-4">
        <span className="grid size-9 place-items-center rounded-full bg-brand-soft text-brand" aria-hidden="true">✦</span>
        <div>
          <h2 id="chat-h" className="font-display text-xl font-semibold leading-tight">Booking assistant</h2>
          <p className="text-xs text-muted">Nothing changes until you press Confirm.</p>
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5" role="log" aria-live="polite" aria-label="Conversation">
        {loaded && !messages.length && (
          <div className="rise py-4">
            <p className="font-display text-2xl font-semibold">Assalam o Alaikum! 👋</p>
            <p className="mt-1 text-muted">I can book, move or cancel your appointment. Try one of these, or write in your own words.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {EXAMPLES.map((e) => (
                <button key={e} onClick={() => send(e)} disabled={busy}
                  className="min-h-11 rounded-full border border-brand/40 bg-white px-4 py-2 text-left text-sm font-medium text-brand-dark hover:bg-brand-soft/60 disabled:opacity-50">
                  {e}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`rise flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={m.role === 'user' ? 'max-w-[85%]' : 'w-full max-w-[92%]'}>
              {m.content && (
                <p className={`whitespace-pre-wrap rounded-2xl px-4 py-2.5 leading-relaxed ${m.role === 'user' ? 'rounded-br-md bg-brand text-white' : 'rounded-bl-md border border-line bg-white'}`}>{m.content}</p>
              )}
              {m.card?.kind === 'confirm' && <ConfirmCard card={m.card} onResolved={onChanged} />}
              {m.card?.kind === 'slots' && <SlotsCard card={m.card} disabled={busy} onPick={send} />}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex">
            <p className="flex items-center gap-3 rounded-2xl rounded-bl-md border border-brand/25 bg-brand-soft/50 px-4 py-2.5 text-sm text-brand-dark" role="status">
              <span className="flex gap-1" aria-hidden="true"><i className="dot" /><i className="dot" /><i className="dot" /></span>
              {status}
            </p>
          </div>
        )}
        {error && (
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl bg-clay-soft px-4 py-3 text-sm text-[#7d3414]">
            <span className="flex-1">{error.text}</span>
            <button className="btn btn-ghost min-h-11 bg-white" onClick={() => (error.retry ? send(error.retry) : (setError(null), load()))}>Retry</button>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex gap-2 border-t border-line p-3">
        <label htmlFor="chat-input" className="sr-only">Message</label>
        <input id="chat-input" className="field flex-1" placeholder="Type your request…" value={text} disabled={busy}
          onChange={(e) => setText(e.target.value)} autoComplete="off" enterKeyHint="send" />
        <button className="btn btn-primary" disabled={busy || !text.trim()}>Send</button>
      </form>
    </section>
  );
}
