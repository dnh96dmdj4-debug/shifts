'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

const REFRESH = 25;

export function LiveQr({ type }: { type: 'in' | 'out' }) {
  const [svg, setSvg] = useState<string | null>(null);
  const [left, setLeft] = useState(REFRESH);
  const [err, setErr] = useState(false);
  const router = useRouter();
  const lastType = useRef(type);

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/qr', { cache: 'no-store' });
      const j = await r.json();
      if (j.none || j.type !== lastType.current) return router.refresh(); // shift finished or state changed
      setSvg(j.svg);
      setErr(false);
      setLeft(REFRESH);
    } catch {
      setErr(true);
    }
  }, [router]);

  useEffect(() => {
    load();
    const t = setInterval(() => setLeft((n) => (n <= 1 ? (load(), REFRESH) : n - 1)), 1000);
    const vis = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, [load]);

  return (
    <div className="grid place-items-center rounded-3xl border border-stone-200 bg-white p-5">
      {svg ? (
        <div className="aspect-square w-full max-w-[260px] [&_svg]:h-full [&_svg]:w-full" role="img" aria-label={`Check-${type} code`}
          dangerouslySetInnerHTML={{ __html: svg }} />
      ) : (
        <div className="aspect-square w-full max-w-[260px] animate-pulse rounded-xl bg-stone-100" />
      )}
      <div className="mt-4 h-1 w-full max-w-[260px] overflow-hidden rounded bg-stone-100">
        <div className="h-full bg-stone-900 transition-[width] duration-1000 ease-linear" style={{ width: `${(left / REFRESH) * 100}%` }} />
      </div>
      <p className="mt-2 text-xs text-stone-500">{err ? 'No connection. Retrying.' : `New code in ${left}s`}</p>
    </div>
  );
}
