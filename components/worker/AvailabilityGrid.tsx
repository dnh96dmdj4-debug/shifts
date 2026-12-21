'use client';
import { useState, useTransition } from 'react';
import { saveAvailability } from '@/lib/actions/worker';
import { Button, Notice } from '@/components/ui';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const PERIODS = ['morning', 'afternoon', 'night'] as const;

export function AvailabilityGrid({ initial }: { initial: string[] }) {
  const [on, setOn] = useState(new Set(initial));
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const toggle = (k: string) => {
    setSaved(false);
    setOn((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  };
  const save = () => start(async () => {
    await saveAvailability([...on].map((k) => { const [d, p] = k.split('-'); return { weekday: +d, period: p }; }));
    setSaved(true);
  });
  return (
    <div>
      <div className="grid grid-cols-[56px_repeat(3,minmax(0,1fr))] items-center gap-1.5">
        <span />
        {PERIODS.map((p) => <span key={p} className="text-center text-xs font-medium text-stone-500">{p[0].toUpperCase() + p.slice(1)}</span>)}
        {DAYS.map((d, i) => (
          <div key={d} className="contents">
            <span className="text-sm font-medium">{d}</span>
            {PERIODS.map((p) => {
              const k = `${i + 1}-${p}`;
              const pressed = on.has(k);
              return (
                <button key={k} type="button" aria-pressed={pressed} aria-label={`${d} ${p}`} onClick={() => toggle(k)}
                  className={`min-h-[48px] rounded-xl border transition-colors ${pressed ? 'border-stone-900 bg-stone-900' : 'border-stone-200 bg-white'}`} />
              );
            })}
          </div>
        ))}
      </div>
      <div className="mt-5 grid gap-3">
        {saved && <Notice tone="success">Availability saved</Notice>}
        <Button variant="primary" full onClick={save} disabled={pending}>{pending ? 'Saving' : 'Save availability'}</Button>
      </div>
    </div>
  );
}
