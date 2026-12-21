import Link from 'next/link';
import type { ReactNode } from 'react';

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 text-lg font-bold tracking-tight ${dark ? 'text-stone-50' : ''}`}>
      <span className={`grid h-7 w-7 place-items-center rounded-lg ${dark ? 'bg-stone-50' : 'bg-stone-900'}`}>
        <span className={`block h-1 w-3.5 rounded ${dark ? 'bg-stone-900' : 'bg-stone-50'} shadow-[0_-5px_0_currentColor,0_5px_0_currentColor] ${dark ? 'text-stone-900' : 'text-stone-50'}`} />
      </span>
      Rota
    </span>
  );
}

export function AuthShell({ title, sub, children, back }: { title: string; sub?: ReactNode; children: ReactNode; back?: { href: string; label: string } }) {
  return (
    <main className="safe-top mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-10 pt-6">
      <div className="flex items-center justify-between">
        <Link href="/" aria-label="Rota home"><Logo /></Link>
        {back && <Link href={back.href} className="text-sm font-medium text-stone-600 underline-offset-4 hover:underline">{back.label}</Link>}
      </div>
      <div className="mt-10">
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight">{title}</h1>
        {sub && <div className="mt-2 text-stone-500">{sub}</div>}
      </div>
      <div className="mt-8">{children}</div>
    </main>
  );
}
