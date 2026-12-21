'use client';
import { useEffect, useState } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';

/** Shows ?msg=... as a toast, then removes it from the URL. */
export function Toast() {
  const sp = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    const m = sp.get('msg');
    if (!m) return;
    setText(m);
    // A tiny tap of feedback on Android when something is confirmed. Ignored where unsupported.
    try { navigator.vibrate?.(12); } catch {}
    const q = new URLSearchParams(sp.toString());
    q.delete('msg');
    router.replace(path + (q.toString() ? `?${q}` : ''), { scroll: false });
    const t = setTimeout(() => setText(null), 3500);
    return () => clearTimeout(t);
  }, [sp, router, path]);
  if (!text) return null;
  return (
    <div role="status" className="toast-in fixed inset-x-4 bottom-24 z-50 mx-auto max-w-sm rounded-xl bg-stone-900 px-4 py-3 text-sm font-medium text-stone-50 shadow-lg md:bottom-6">
      {text}
    </div>
  );
}
