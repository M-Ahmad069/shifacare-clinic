import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/Logo';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <main className="page-in mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <Logo size={48} variant="full" />
      <p className="mt-6 text-sm font-semibold text-brand">404</p>
      <h1 className="mt-1 font-display text-3xl font-semibold">This page isn’t on our schedule</h1>
      <p className="mt-3 text-muted">The link may be old or mistyped. Head back and we’ll take it from there.</p>
      <Link href="/" className="btn btn-primary mt-6">Back to ShifaCare</Link>
    </main>
  );
}
