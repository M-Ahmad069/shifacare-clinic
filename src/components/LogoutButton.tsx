'use client';
import { useState } from 'react';
import { Spinner } from './ChatCards';

export function LogoutButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="btn btn-ghost shrink-0 px-3.5 sm:px-4"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
        window.location.replace('/login');
      }}
    >
      {busy ? <><Spinner />Signing out…</> : 'Log out'}
    </button>
  );
}
