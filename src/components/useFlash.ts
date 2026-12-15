import { useCallback, useRef, useState } from 'react';

/**
 * Tracks a keyed snapshot of items; track(list) briefly flags ids that are new or whose signature changed.
 * `was` keeps the previous version of each changed item (until it changes again) so the UI can show old -> new.
 */
export function useFlash<T extends { id: number }>(sig: (t: T) => string) {
  const prev = useRef<Map<number, T> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [flash, setFlash] = useState<Set<number>>(new Set());
  const [was, setWas] = useState<Map<number, T>>(new Map());
  const track = useCallback((list: T[]) => {
    const old = prev.current;
    if (old) {
      const changed = list.filter((t) => { const o = old.get(t.id); return !o || sig(o) !== sig(t); });
      if (changed.length) {
        setFlash(new Set(changed.map((t) => t.id)));
        setWas((w) => {
          const n = new Map(w);
          for (const t of changed) { const o = old.get(t.id); if (o) n.set(t.id, o); else n.delete(t.id); }
          return n;
        });
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setFlash(new Set()), 3200);
      }
    }
    prev.current = new Map(list.map((t) => [t.id, t]));
  }, [sig]);
  return [flash, track, was] as const;
}
