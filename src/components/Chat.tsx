'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ChatEvent, ChatMessage } from '@/lib/types';
import { ConfirmCard, SlotsCard, Spinner } from './ChatCards';
import { Logo, LogoMark } from './Logo';

const EXAMPLES = [
  'Move my appointment to Friday, same time',
  'Book the dentist on Wednesday at 4',
  'parson busy hoon, Friday kar do',
  'Cancel my appointment',
];
const TAGS = ['Reschedule', 'Book', 'Roman Urdu', 'Cancel'];
const time = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' });

function Avatar({ always }: { always?: boolean }) {
  return <span className={`mt-0.5 shrink-0 ${always ? '' : 'hidden sm:block'}`} aria-hidden="true"><Logo size={28} /></span>;
}

export function Chat({ reloadSignal, onChanged }: { reloadSignal: number; onChanged: (kind?: 'confirm' | 'decline') => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [text, setText] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<{ text: string; retry: string } | null>(null);
  const [away, setAway] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const typed = useRef(false); // refocus the input after a reply only if the user was typing
  const first = useRef(true);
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

  const toBottom = useCallback((smooth: boolean) => {
    const el = logRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
  }, []);
  // Stick to the bottom unless the user scrolled up to read; jump instantly on first load.
  useLayoutEffect(() => {
    if (!loaded) return;
    if (first.current) { first.current = false; toBottom(false); return; }
    if (!away) toBottom(true);
  }, [messages, status, error, loaded, away, toBottom]);

  useEffect(() => {
    if (!busy && typed.current) { typed.current = false; inputRef.current?.focus(); }
  }, [busy]);

  // Auto-grow the textarea up to ~5 lines.
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 140) + 'px';
  }, [text]);

  async function send(raw: string) {
    const msg = raw.trim();
    if (!msg || busy) return;
    setText('');
    setError(null);
    setAway(false);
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
    <section aria-labelledby="chat-h" className="relative flex h-[min(72dvh,46rem)] min-h-[28rem] flex-col rounded-2xl border border-line bg-card shadow-sm lg:h-[calc(100dvh-8.5rem)]">
      <div className="flex items-center gap-3 border-b border-line px-5 py-3.5">
        <LogoMark size={34} />
        <div className="min-w-0">
          <h2 id="chat-h" className="font-display text-lg font-semibold leading-tight">Booking assistant</h2>
          <p className="text-xs text-muted"><span className="hidden sm:inline">English or Roman Urdu · </span>Nothing changes until you press Confirm</p>
        </div>
        <span className="ml-auto hidden items-center gap-2 rounded-full border border-line bg-white px-2.5 py-1 text-xs font-medium text-muted sm:flex">
          <span className={busy ? 'live' : 'size-2.5 rounded-full bg-ok-bright'} aria-hidden="true" />{busy ? 'Working' : 'Online'}
        </span>
      </div>

      <div ref={logRef} onScroll={(e) => { const el = e.currentTarget; setAway(el.scrollHeight - el.scrollTop - el.clientHeight > 80); }}
        className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5" role="log" aria-live="polite" aria-label="Conversation">
        {!loaded && (
          <div className="space-y-3" aria-hidden="true">
            <div className="h-10 w-2/3 animate-pulse rounded-2xl bg-line/50" />
            <div className="ml-auto h-10 w-1/2 animate-pulse rounded-2xl bg-line/40" />
          </div>
        )}
        {loaded && !messages.length && (
          <div className="rise mx-auto flex min-h-full max-w-xl flex-col justify-center py-6 text-center">
            <span className="mx-auto"><Logo size={48} /></span>
            <p className="mt-5 font-display text-3xl font-semibold tracking-[-0.015em]">Assalam o Alaikum</p>
            <p className="mx-auto mt-2 max-w-sm text-muted text-pretty">I can book, move or cancel your appointment. Pick an example, or write in your own words.</p>
            <div className="stagger mt-7 grid gap-2 text-left sm:grid-cols-2">
              {EXAMPLES.map((e, i) => (
                <button key={e} onClick={() => send(e)} disabled={busy} style={{ '--i': i + 2 } as React.CSSProperties}
                  className="press group flex min-h-11 flex-col items-start gap-1 text-left rounded-xl border border-line bg-white px-4 py-3 hover:border-brand/45 hover:shadow-sm disabled:opacity-50">
                  <span className="text-xs font-medium text-muted transition-colors group-hover:text-brand">{TAGS[i]}</span>
                  <span className="text-[15px] font-medium leading-snug text-ink">{e}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m) => {
          const user = m.role === 'user';
          return (
            <div key={m.id} className={`rise flex gap-2.5 ${user ? 'justify-end' : 'justify-start'}`}>
              {!user && <Avatar />}
              <div className={`min-w-0 ${user ? 'max-w-[85%]' : 'flex-1 sm:max-w-[88%]'}`}>
                {m.content && (
                  <p className={`whitespace-pre-wrap rounded-2xl px-4 py-2.5 leading-relaxed [overflow-wrap:anywhere] ${user ? 'ml-auto w-fit rounded-br-md bg-brand text-white' : 'w-fit rounded-tl-md border border-line bg-white'}`}>{m.content}</p>
                )}
                {m.card?.kind === 'confirm' && <ConfirmCard card={m.card} onResolved={onChanged} showQuestion={!m.content} />}
                {m.card?.kind === 'slots' && <SlotsCard card={m.card} disabled={busy} onPick={send} />}
                <p className={`mt-1 px-1 text-[11px] text-muted ${user ? 'text-right' : ''}`}><time dateTime={m.createdAt}>{time(m.createdAt)}</time></p>
              </div>
            </div>
          );
        })}
        {busy && (
          <div className="rise flex gap-2.5">
            <Avatar />
            <p className="flex min-h-11 items-center gap-3 rounded-2xl rounded-tl-md border border-brand/25 bg-brand-soft/50 px-4 py-2.5 text-sm text-brand-dark" role="status">
              <span className="flex gap-1" aria-hidden="true"><i className="dot" /><i className="dot" /><i className="dot" /></span>
              <span key={status} className="swap">{status}</span>
            </p>
          </div>
        )}
        {error && (
          <div role="alert" className="rise flex flex-wrap items-center gap-3 rounded-xl border border-clay/30 bg-clay-soft px-4 py-3 text-sm font-medium text-clay-ink">
            <span aria-hidden="true" className="grid size-5 place-items-center rounded-full bg-clay text-xs text-white">!</span>
            <span className="flex-1">{error.text}</span>
            <button className="btn btn-ghost min-h-11 bg-white" onClick={() => (error.retry ? send(error.retry) : (setError(null), load()))}>Retry</button>
          </div>
        )}
      </div>

      {away && (
        <button onClick={() => toBottom(true)} className="press pop absolute bottom-24 left-1/2 z-10 -ml-[1.375rem] grid size-11 place-items-center rounded-full border border-line bg-card text-brand shadow-md hover:bg-white" aria-label="Scroll to latest message">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" /></svg>
        </button>
      )}

      <form onSubmit={(e) => { e.preventDefault(); typed.current = true; send(text); }} className="px-3 pb-3 pt-1 sm:px-4">
        <div className="flex items-end gap-2 rounded-2xl border border-line-strong bg-white p-1.5 pl-1 shadow-xs transition-[border-color,box-shadow] duration-150 focus-within:border-brand focus-within:shadow-[0_0_0_3px_var(--color-brand-soft)]">
          <label htmlFor="chat-input" className="sr-only">Message</label>
          <textarea id="chat-input" ref={inputRef} rows={1} className="block min-h-11 w-full resize-none bg-transparent px-3 py-2.5 leading-6 placeholder:text-subtle focus:outline-none disabled:opacity-60" placeholder="Ask in English or Roman Urdu…" value={text} disabled={busy}
            onChange={(e) => setText(e.target.value)} autoComplete="off" enterKeyHint="send" aria-describedby="chat-hint"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); typed.current = true; send(text); }
            }} />
          <button className="btn btn-primary size-11 shrink-0 rounded-xl px-0!" disabled={busy || !text.trim()} aria-busy={busy} aria-label={busy ? 'Sending' : 'Send'}>
            {busy ? <Spinner /> : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" /></svg>}
          </button>
        </div>
        <p id="chat-hint" className="mt-1.5 hidden px-2 text-xs text-subtle sm:block">Enter to send · Shift+Enter for a new line</p>
      </form>
    </section>
  );
}
