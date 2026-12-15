'use client';
import { useRef, useState } from 'react';
import { Spinner } from '@/components/ChatCards';

const PASSWORD = 'Demo123!';
const DEMO = [
  { group: 'Patients', items: [{ u: 'bilal', n: 'Bilal' }, { u: 'usama', n: 'Usama' }, { u: 'rabia', n: 'Rabia' }, { u: 'hira', n: 'Hira' }] },
  { group: 'Doctors', items: [{ u: 'nadia', n: 'Dr. Nadia' }, { u: 'kashif', n: 'Dr. Kashif' }, { u: 'amna', n: 'Dr. Amna' }] },
  { group: 'Front desk', items: [{ u: 'reception', n: 'Reception' }] },
];
const DOMAIN = '@shifacare.example';

export function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const submitRef = useRef<HTMLButtonElement>(null);
  const picked = DEMO.flatMap((g) => g.items).find((i) => i.u + DOMAIN === email.trim().toLowerCase());
  const formRef = useRef<HTMLFormElement>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || 'Sign in failed.');
      window.location.replace(data.redirect); // full load: fresh server render with the new session cookie
    } catch (err) {
      setError(err instanceof TypeError ? 'Could not reach the server. Check your connection and try again.' : (err as Error).message);
      setBusy(false);
      const f = formRef.current;
      if (f) { f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }
    }
  }

  return (
    <div className="space-y-4">
      <form ref={formRef} onSubmit={submit} onAnimationEnd={(e) => { if (e.animationName === 'shake') e.currentTarget.classList.remove('shake'); }} className="rounded-[1.375rem] border border-line bg-card p-6 shadow-md sm:p-7" noValidate>
        <h2 className="font-display text-[1.75rem] font-semibold leading-tight tracking-[-0.01em]">Sign in</h2>
        <p className="mt-1 text-sm text-muted">Patients, doctors and the front desk all start here.</p>
        <label htmlFor="email" className="mt-6 block text-sm font-medium">Email</label>
        <input id="email" type="email" autoComplete="username" spellCheck={false} autoCapitalize="none" required className="field mt-1.5" placeholder="you@shifacare.example" value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="password" className="mt-4 block text-sm font-medium">Password</label>
        <div className="relative mt-1.5">
          <input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" required className="field pr-20" value={password} onChange={(e) => setPassword(e.target.value)}
            onKeyUp={(e) => setCaps(e.getModifierState('CapsLock'))} onBlur={() => setCaps(false)} aria-describedby={caps ? 'caps' : undefined} />
          <button type="button" onClick={() => setShow((v) => !v)} aria-pressed={show} aria-controls="password"
            className="press absolute inset-y-1.5 right-1.5 rounded-lg px-3 text-sm font-medium text-muted hover:bg-sunken hover:text-ink">
            {show ? 'Hide' : 'Show'}
          </button>
        </div>
        {caps && <p id="caps" className="rise mt-1.5 text-xs font-medium text-warn">Caps Lock is on</p>}
        {error && (
          <p role="alert" className="rise mt-4 flex items-start gap-2 rounded-xl border border-clay/30 bg-clay-soft px-3 py-2.5 text-sm font-medium text-clay-ink">
            <span aria-hidden="true" className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-clay text-xs text-white">!</span>{error}
          </p>
        )}
        <button ref={submitRef} className="btn btn-primary mt-6 h-12 w-full text-[15px]" disabled={busy || !email || !password} aria-busy={busy}>
          {busy ? <><Spinner />Signing in…</> : <span key={picked?.u ?? ''} className="swap">{picked ? `Sign in as ${picked.n}` : 'Sign in'}</span>}
        </button>
      </form>

      <section className="rounded-[1.375rem] border border-line bg-card/60 p-5 sm:px-7" aria-labelledby="demo-h">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 id="demo-h" className="text-sm font-semibold">Demo accounts for judges</h2>
          <p className="text-xs text-muted">Tap a row to fill the form</p>
        </div>
        <p className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 text-sm">
          <span className="font-medium">Password for every account:</span>
          <code className="rounded-md bg-brand-soft px-2 py-0.5 font-mono text-[13px] font-semibold text-brand-dark select-all">{PASSWORD}</code>
        </p>
        <div className="mt-3 space-y-3">
          {DEMO.map((g) => (
            <div key={g.group}>
              <p className="mb-1.5 text-xs font-medium text-muted">{g.group}</p>
              <ul className="overflow-hidden rounded-xl border border-line bg-white">
                {g.items.map((i) => {
                  const on = email === i.u + DOMAIN;
                  return (
                    <li key={i.u} className="border-b border-line last:border-b-0">
                      <button
                        type="button"
                        onClick={() => { setEmail(i.u + DOMAIN); setPassword(PASSWORD); setError(''); requestAnimationFrame(() => submitRef.current?.focus({ preventScroll: true })); }}
                        aria-pressed={on}
                        aria-label={`Use ${i.n}: ${i.u + DOMAIN}, password ${PASSWORD}`}
                        className={`press flex min-h-11 w-full flex-wrap items-center justify-between gap-x-3 gap-y-0.5 px-3 py-2 text-left text-sm transition-colors ${on ? 'bg-brand text-white' : 'hover:bg-sunken'}`}
                      >
                        <span className="flex items-center gap-2 font-medium">
                          <span aria-hidden="true" className={`grid size-7 place-items-center rounded-full text-xs font-semibold ${on ? 'bg-white/20 text-white' : 'bg-brand-soft text-brand-dark'}`}>
                            {i.n.replace('Dr. ', '')[0]}
                          </span>
                          {i.n}
                        </span>
                        <span className={`font-mono text-[12.5px] ${on ? 'text-white/90' : 'text-muted'}`}>{i.u + DOMAIN}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
