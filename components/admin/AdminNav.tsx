'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const items = [
  ['/admin', 'Overview'], ['/admin/shifts', 'Shifts'], ['/admin/workers', 'Workers'], ['/admin/timesheets', 'Timesheets'],
  ['/admin/clients', 'Clients and supervisors'], ['/admin/payslips', 'Payslips'], ['/admin/audit', 'Audit log'], ['/admin/settings', 'Settings'],
] as const;

export function AdminNav({ pending }: { pending: number }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-2 md:flex-col md:px-3 md:pb-0">
      {items.map(([href, label]) => {
        const on = href === '/admin' ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={on ? 'page' : undefined}
            className={`flex min-h-[40px] items-center justify-between gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-medium ${on ? 'bg-stone-900 text-white md:bg-white md:text-stone-900 md:shadow-sm' : 'text-stone-600 hover:bg-stone-200/60'}`}>
            {label}
            {href === '/admin' && pending > 0 && <span className="rounded-full bg-stone-900 px-1.5 text-[11px] text-white">{pending}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
