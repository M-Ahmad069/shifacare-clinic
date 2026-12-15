'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

export type ToastMsg = { text: string; tone?: 'ok' | 'error'; action?: { label: string; run: () => void } };

/** One toast at a time; slides in, auto-hides, slides out (exit is faster than enter). */
export function useToast(ms = 4500) {
  const [toast, setToast] = useState<(ToastMsg & { id: number; leaving?: boolean }) | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const show = useCallback((t: ToastMsg) => {
    clear();
    setToast({ ...t, id: Date.now() });
    timers.current.push(
      setTimeout(() => setToast((c) => c && { ...c, leaving: true }), ms),
      setTimeout(() => setToast(null), ms + 220),
    );
  }, [ms]);
  useEffect(() => clear, []);
  return [toast, show] as const;
}

export function Toast({ toast }: { toast: ReturnType<typeof useToast>[0] }) {
  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-5 z-30 flex justify-center" role="status" aria-live="polite">
      {toast && (
        <div key={toast.id} data-leaving={toast.leaving || undefined}
          className="toast pointer-events-auto flex max-w-md items-center gap-3 rounded-xl bg-ink py-2.5 pl-4 pr-2.5 text-sm font-medium text-white shadow-[0_10px_30px_-8px_rgb(27_42_39/.5)]">
          <span aria-hidden="true" className={`grid size-5 shrink-0 place-items-center rounded-full text-xs ${toast.tone === 'error' ? 'bg-clay' : 'bg-ok-bright'}`}>
            {toast.tone === 'error' ? '!' : '✓'}
          </span>
          <span className="py-1">{toast.text}</span>
          {toast.action && (
            <button className="press min-h-9 shrink-0 rounded-lg bg-white/12 px-3 font-semibold hover:bg-white/20" onClick={(e) => { e.currentTarget.parentElement?.setAttribute('data-leaving', ''); toast.action!.run(); }}>{toast.action.label}</button>
          )}
        </div>
      )}
    </div>
  );
}
