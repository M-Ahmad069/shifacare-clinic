import type { Metadata } from 'next';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getSession, homeFor } from '@/lib/auth';
import { Logo } from '@/components/Logo';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = { title: 'Sign in' };

async function Gate() {
  const s = await getSession();
  if (s) redirect(homeFor(s.role));
  return <LoginForm />;
}

export default function LoginPage() {
  return (
    <div className="page-in mx-auto grid w-full max-w-5xl flex-1 items-center gap-8 px-4 py-8 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
      <section>
        <div className="flex items-center gap-3">
          <Logo size={44} />
          <span className="font-display text-2xl font-semibold">ShifaCare</span>
        </div>
        <h1 className="mt-6 font-display text-4xl font-semibold leading-tight sm:text-5xl">
          Appointments, <em className="text-brand">just by asking.</em>
        </h1>
        <p className="mt-4 max-w-md text-lg text-muted">
          ShifaCare Family Clinic, Islamabad. Tell our assistant when you want to see your doctor, in English or Roman Urdu. Nothing changes until you confirm.
        </p>
      </section>
      <Suspense fallback={null}><Gate /></Suspense>
    </div>
  );
}
