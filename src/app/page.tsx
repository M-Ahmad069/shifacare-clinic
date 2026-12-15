import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getSession, homeFor } from '@/lib/auth';

async function Redirector() {
  const s = await getSession();
  redirect(s ? homeFor(s.role) : '/login');
  return null;
}

export default function Home() {
  return <Suspense fallback={null}><Redirector /></Suspense>;
}
