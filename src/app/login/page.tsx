import type { Metadata } from 'next';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getSession, homeFor } from '@/lib/auth';
import { Logo } from '@/components/Logo';
import { Credit } from '@/components/Credit';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = { title: 'Sign in' };

/** Sends an already signed-in user to their home; renders nothing, so the form never shifts layout. */
async function RedirectIfSignedIn() {
  const s = await getSession();
  if (s) redirect(homeFor(s.role));
  return null;
}

const TRUST = ['English or Roman Urdu', 'Real doctor schedules', 'Nothing changes until you confirm'];
const d = (ms: number) => ({ '--d': `${ms}ms` }) as React.CSSProperties;

function Typing({ d: ms }: { d: number }) {
  return (
    <span className="blip absolute left-0 top-0 flex h-9 items-center gap-1 rounded-2xl rounded-tl-md border border-line bg-white px-3.5" style={{ '--d': `${ms}ms`, '--t': '900ms' } as React.CSSProperties}>
      <i className="dot" /><i className="dot" /><i className="dot" />
    </span>
  );
}

/** A still of the real chat, played once: ask in Roman Urdu, pick a slot, confirm. Decorative. */
function Preview() {
  return (
    <div aria-hidden="true" className="relative select-none">
      <div className="float rounded-[1.375rem] border border-line bg-card/90 p-4 shadow-md backdrop-blur-sm sm:p-5">
        <div className="flex items-center gap-2.5 border-b border-line pb-3">
          <Logo size={26} />
          <p className="text-sm font-semibold">Booking assistant</p>
          <span className="ml-auto flex items-center gap-1.5 text-xs text-muted"><span className="live scale-75" />Online</span>
        </div>
        <div className="space-y-2.5 pt-3.5 text-[0.9rem]">
          <p className="play ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-md bg-brand px-3.5 py-2 text-white" style={d(500)}>Kal subah Dr. Nadia free hain?</p>
          <div className="relative">
            <Typing d={1050} />
            <div className="play w-fit max-w-[88%] rounded-2xl rounded-tl-md border border-line bg-white px-3.5 py-2.5" style={d(1900)}>
              <p>Ji, Wednesday morning these are open:</p>
              <div className="mt-2 flex gap-1.5">
                {['9:30', '10:00', '11:30'].map((t) => (
                  <span key={t} className={`rounded-full border border-brand/30 px-2.5 py-0.5 text-xs font-medium tabular-nums text-brand-dark ${t === '10:00' ? 'pick' : ''}`} style={d(2900)}>{t}</span>
                ))}
              </div>
            </div>
          </div>
          <div className="play overflow-hidden rounded-xl border-2 border-ok/45 bg-white" style={d(3500)}>
            <div className="flex justify-between bg-ok px-3.5 py-1.5 text-xs font-semibold text-white"><span>Book appointment</span><span className="font-normal opacity-90">Dr. Nadia Rehman</span></div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
              <p className="font-semibold text-brand-dark">Wed 16 Dec · 10:00</p>
              <span className="play inline-flex items-center gap-1 rounded-full bg-ok-soft px-2.5 py-0.5 text-xs font-semibold text-ok" style={d(4300)}>
                <svg width="12" height="12" viewBox="0 0 16 16" className="tick"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ animationDelay: '4450ms' }} /></svg>Confirmed
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 sm:px-6">
      <div className="grid flex-1 content-center gap-8 py-7 lg:grid-cols-[1.1fr_1fr] lg:gap-x-20 lg:gap-y-10 lg:py-14">
        <section className="stagger">
          <div style={{ '--i': 0 } as React.CSSProperties}><Logo variant="full" size={38} /></div>
          <h1 style={{ animation: 'none' }} className="mt-9 font-display text-[2.75rem] font-semibold leading-[1.04] tracking-[-0.012em] sm:text-[4.1rem]">
            <span className="sr-only">Appointments, just by asking.</span>
            <span aria-hidden="true" className="mask"><span style={d(80)}>Appointments,</span></span>
            <span aria-hidden="true" className="relative inline-block">
              <span className="mask">
                <span style={d(200)} className="text-brand italic">
                  <span className="cycle">
                    <span>just by asking.</span>
                    <span>bas pooch kar.</span>
                  </span>
                </span>
              </span>
              <svg className="swash pointer-events-none absolute -bottom-[0.3em] left-[0.04em] h-[0.26em] w-[94%] text-clay/75" viewBox="0 0 300 14" preserveAspectRatio="none" fill="none">
                <path d="M3 10.5C60 4 132 2.5 297 6.5" pathLength="1" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" style={d(1000)} />
              </svg>
            </span>
          </h1>
          <p style={{ '--i': 4 } as React.CSSProperties} className="mt-8 max-w-lg text-lg leading-relaxed text-muted text-pretty">
            The booking assistant for ShifaCare Family Clinic, Islamabad. Book, move or cancel a visit by chatting, the way you’d ask at the front desk.
          </p>
          <ul style={{ '--i': 6 } as React.CSSProperties} className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-ink/80">
            {TRUST.map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="text-brand"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>{t}
              </li>
            ))}
          </ul>
        </section>
        <div className="rise lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center" style={{ animationDelay: '120ms' }}>
          <Suspense fallback={null}><RedirectIfSignedIn /></Suspense>
          <LoginForm />
        </div>
        <div className="rise max-w-lg lg:-mt-2" style={{ animationDelay: '260ms' }}><Preview /></div>
      </div>
      <footer className="border-t border-line py-5"><Credit /></footer>
    </main>
  );
}
