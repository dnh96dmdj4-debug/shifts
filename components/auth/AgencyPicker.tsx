'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Input, Empty, Avatar } from '@/components/ui';

type A = { name: string; slug: string; logo: string | null };
export const AGENCY_KEY = 'rota.agency';

export function AgencyPicker({ agencies, skipRemembered, next }: { agencies: A[]; skipRemembered: boolean; next: string }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const go = (slug: string) => {
    try { localStorage.setItem(AGENCY_KEY, slug); } catch {}
    router.push(`/login?agency=${encodeURIComponent(slug)}${next ? `&next=${encodeURIComponent(next)}` : ''}`);
  };
  useEffect(() => {
    if (!skipRemembered) return;
    try {
      const saved = localStorage.getItem(AGENCY_KEY);
      if (saved && agencies.some((a) => a.slug === saved)) go(saved);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const list = useMemo(() => agencies.filter((a) => a.name.toLowerCase().includes(q.toLowerCase())), [agencies, q]);
  return (
    <div className="grid gap-3">
      <Input placeholder="Search agencies" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search agencies" />
      {list.length === 0 && <Empty>No agency found. Ask your agency for the right link.</Empty>}
      <ul className="grid gap-2">
        {list.map((a, i) => (
          <li key={a.slug} className="item-in" style={{ animationDelay: `${Math.min(i, 8) * 35}ms` }}>
            <button onClick={() => go(a.slug)} className="tap flex min-h-[60px] w-full items-center gap-3 rounded-2xl border border-stone-200 bg-white px-4 text-left font-medium hover:border-stone-400">
              <Avatar name={a.name} src={a.logo} size={40} />
              {a.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
