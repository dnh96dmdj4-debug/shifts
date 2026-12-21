'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const tabs = [
  { href: '/shifts', label: 'Shifts', d: 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4' },
  { href: '/availability', label: 'Availability', d: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2' },
  { href: '/checkin', label: 'Check in', d: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2' },
  { href: '/payslips', label: 'Payslips', d: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5' },
  { href: '/profile', label: 'Profile', d: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c1-4 4-6 8-6s7 2 8 6' },
];

export function TabBar() {
  const path = usePathname();
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/90 backdrop-blur-md" aria-label="Main">
      <ul className="mx-auto grid max-w-lg grid-cols-5 px-1 pt-1.5">
        {tabs.map((t) => {
          const on = path === t.href || path.startsWith(t.href + '/');
          return (
            <li key={t.href}>
              <Link href={t.href} aria-current={on ? 'page' : undefined}
                className={`tap flex min-h-[54px] flex-col items-center justify-center gap-1 text-[11px] transition-colors duration-200 ${on ? 'font-semibold text-stone-900' : 'text-stone-500'}`}>
                {/* Pill behind the active icon grows in smoothly */}
                <span className={`grid h-8 w-14 place-items-center rounded-full transition-all duration-300 [transition-timing-function:var(--ease-out)] ${on ? 'bg-stone-900 text-white' : 'bg-transparent'}`}>
                  <svg viewBox="0 0 24 24" className={`h-[22px] w-[22px] transition-transform duration-300 ${on ? 'scale-105' : 'scale-100'}`} fill="none" stroke="currentColor" strokeWidth={on ? 2 : 1.7} strokeLinejoin="round"><path d={t.d} /></svg>
                </span>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
