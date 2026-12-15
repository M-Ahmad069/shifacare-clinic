import { useCallback, useRef, useState } from 'react';

/** Tracks a keyed snapshot of items; track(list) briefly flags ids that are new or whose signature changed. */
export function useFlash<T extends { id: number }>(sig: (t: T) => string) {
  const prev = useRef<Map<number, string> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [flash, setFlash] = useState<Set<number>>(new Set());
  const track = useCallback((list: T[]) => {
    const next = new Map(list.map((t) => [t.id, sig(t)]));
    if (prev.current) {
      const changed = list.filter((t) => prev.current!.get(t.id) !== next.get(t.id)).map((t) => t.id);
      if (changed.length) {
        setFlash(new Set(changed));
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setFlash(new Set()), 3200);
      }
    }
    prev.current = next;
  }, [sig]);
  return [flash, track] as const;
}
