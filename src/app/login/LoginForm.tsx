'use client';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Spinner } from '@/components/ChatCards';

const PASSWORD = 'Demo123!';
const DEMO = [
  { group: 'Staff', items: [{ u: 'reception' }] },
  { group: 'Patients', items: ['bilal', 'usama', 'rabia', 'hira'].map((u) => ({ u })) },
  { group: 'Doctors', items: [{ u: 'nadia' }, { u: 'kashif' }, { u: 'amna' }] },
];
const DOMAIN = '@shifacare.example';

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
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
      router.replace(data.redirect);
      router.refresh();
    } catch (err) {
      setError(err instanceof TypeError ? 'Could not reach the server. Check your connection and try again.' : (err as Error).message);
      setBusy(false);
      const f = formRef.current;
      if (f) { f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }
    }
  }

  return (
    <div className="space-y-5">
      <form ref={formRef} onSubmit={submit} onAnimationEnd={(e) => { if (e.animationName === 'shake') e.currentTarget.classList.remove('shake'); }} className="rounded-2xl border border-line bg-card p-6 shadow-sm" noValidate>
        <h2 className="font-display text-2xl font-semibold">Sign in</h2>
        <label htmlFor="email" className="mt-5 block text-sm font-medium">Email</label>
        <input id="email" type="email" autoComplete="username" spellCheck={false} autoCapitalize="none" required className="field mt-1" value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="password" className="mt-4 block text-sm font-medium">Password</label>
        <input id="password" type="password" autoComplete="current-password" required className="field mt-1" value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && (
          <p role="alert" className="rise mt-4 flex items-start gap-2 rounded-lg border border-clay/30 bg-clay-soft px-3 py-2 text-sm font-medium text-[#7d3414]">
            <span aria-hidden="true" className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-clay text-xs text-white">!</span>{error}
          </p>
        )}
        <button className="btn btn-primary mt-5 w-full" disabled={busy || !email || !password}>{busy ? <><Spinner />Signing in…</> : 'Sign in'}</button>
      </form>

      <section className="rounded-2xl border border-dashed border-brand/40 bg-brand-soft/60 p-5" aria-labelledby="demo-h">
        <h2 id="demo-h" className="text-sm font-semibold uppercase tracking-wide text-brand-dark">Demo accounts</h2>
        <p className="mt-1 text-sm text-muted">Tap one to fill the form. Password for all: <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">{PASSWORD}</code></p>
        <div className="mt-3 space-y-3">
          {DEMO.map((g) => (
            <div key={g.group}>
              <p className="mb-1.5 text-xs font-medium text-muted">{g.group}</p>
              <div className="flex flex-wrap gap-2">
                {g.items.map((i) => (
                  <button
                    key={i.u} type="button"
                    onClick={() => { setEmail(i.u + DOMAIN); setPassword(PASSWORD); setError(''); }}
                    aria-pressed={email === i.u + DOMAIN}
                    className={`press min-h-11 rounded-full border px-4 text-sm font-medium ${email === i.u + DOMAIN ? 'border-brand bg-brand text-white' : 'border-brand/30 bg-card text-brand-dark hover:border-brand/60 hover:bg-white'}`}
                    title={`${i.u}${DOMAIN}`}
                  >
                    {i.u}@
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
