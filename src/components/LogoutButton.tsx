'use client';
import { useState } from 'react';
import { Spinner } from './ChatCards';

export function LogoutButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="btn btn-quiet ml-1 shrink-0 px-3 text-sm"
      disabled={busy}
      aria-label="Log out"
      onClick={async () => {
        setBusy(true);
        await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
        window.location.replace('/login');
      }}
    >
      {busy ? <Spinner /> : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4" /></svg>
      )}
      <span className="hidden sm:inline">{busy ? 'Signing out…' : 'Log out'}</span>
    </button>
  );
}
