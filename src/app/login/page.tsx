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

const icon = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;
const FEATURES = [
  {
    title: 'Talks in English and Roman Urdu',
    body: '“Kal subah Dr. Nadia free hain?” works as well as English.',
    svg: <svg {...icon}><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" /><path d="M8.5 11h7M8.5 14h4" /></svg>,
  },
  {
    title: 'Checks the real schedule',
    body: 'Doctor hours, days off and booked slots, before it offers a time.',
    svg: <svg {...icon}><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M8 3v4M16 3v4M3.5 10h17M9 15l2 2 4-4" /></svg>,
  },
  {
    title: 'Nothing changes until you confirm',
    body: 'Every booking, move or cancel waits for your tap.',
    svg: <svg {...icon}><path d="M12 3 5 6v5c0 4.4 3 8.3 7 9.5 4-1.2 7-5.1 7-9.5V6l-7-3Z" /><path d="m9 12 2 2 4-4" /></svg>,
  },
];

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 sm:px-6">
      <div className="grid flex-1 items-center gap-8 py-7 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:py-12">
        <section className="stagger">
          <div style={{ '--i': 0 } as React.CSSProperties}><Logo variant="full" size={40} /></div>
          <h1 style={{ '--i': 1 } as React.CSSProperties} className="mt-7 font-display text-4xl font-semibold leading-[1.05] tracking-[-0.02em] text-balance sm:text-[3.4rem]">
            Appointments, <span className="text-brand italic">just by asking.</span>
          </h1>
          <p style={{ '--i': 2 } as React.CSSProperties} className="mt-4 max-w-md text-lg leading-relaxed text-muted text-pretty">
            The booking assistant for ShifaCare Family Clinic, Islamabad. Book, move or cancel a visit by chatting, the way you’d ask at the front desk.
          </p>
          <ul style={{ '--i': 3 } as React.CSSProperties} className="mt-6 max-w-md space-y-3 sm:mt-7 sm:space-y-4">
            {FEATURES.map((f) => (
              <li key={f.title} className="flex items-center gap-3.5 sm:items-start">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-dark">{f.svg}</span>
                <span className="leading-snug">
                  <span className="block font-semibold">{f.title}</span>
                  <span className="hidden text-sm text-muted sm:inline">{f.body}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
        <div className="rise" style={{ animationDelay: '120ms' }}>
          <Suspense fallback={null}><RedirectIfSignedIn /></Suspense>
          <LoginForm />
        </div>
      </div>
      <footer className="border-t border-line py-5"><Credit /></footer>
    </main>
  );
}
