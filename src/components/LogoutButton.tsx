'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Spinner } from './ChatCards';

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="btn btn-ghost shrink-0 px-3.5 sm:px-4"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
        router.replace('/login');
        router.refresh();
      }}
    >
      {busy ? <><Spinner />Signing out…</> : 'Log out'}
    </button>
  );
}
