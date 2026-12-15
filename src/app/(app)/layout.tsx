import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { Header } from '@/components/Header';

async function Shell({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect('/login');
  return (
    <>
      <Header key={session.uid} session={session} />
      <main className="page-in mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6">{children}</main>
    </>
  );
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return <Suspense fallback={<div className="flex-1" />}><Shell>{children}</Shell></Suspense>;
}
