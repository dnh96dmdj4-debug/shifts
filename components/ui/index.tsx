import Link from 'next/link';
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'md' | 'sm'; full?: boolean };
const btnCls = (variant: BtnProps['variant'] = 'secondary', size: BtnProps['size'] = 'md', full?: boolean) =>
  cx(
    'tap inline-flex select-none items-center justify-center gap-2 rounded-xl font-medium disabled:opacity-50 disabled:pointer-events-none',
    size === 'md' ? 'min-h-[44px] px-4 text-[15px]' : 'min-h-[36px] px-3 text-sm rounded-lg',
    variant === 'primary' && 'bg-stone-900 text-stone-50 hover:bg-stone-800',
    variant === 'secondary' && 'bg-white text-stone-900 border border-stone-200 hover:bg-stone-50',
    variant === 'ghost' && 'text-stone-700 hover:bg-stone-200/60',
    variant === 'danger' && 'bg-white text-red-700 border border-red-200 hover:bg-red-50',
    full && 'w-full',
  );
export function Button({ variant, size, full, className, ...p }: BtnProps) {
  return <button className={cx(btnCls(variant, size, full), className)} {...p} />;
}
export function ButtonLink({ href, variant, size, full, children, className }: { href: string; children: ReactNode; className?: string } & Pick<BtnProps, 'variant' | 'size' | 'full'>) {
  return <Link href={href} className={cx(btnCls(variant, size, full), className)}>{children}</Link>;
}

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-stone-600">
      {label}
      {children}
      {hint && !error && <span className="text-xs font-normal text-stone-500">{hint}</span>}
      {error && <span className="text-xs font-normal text-red-700">{error}</span>}
    </label>
  );
}
const inputCls = 'w-full min-h-[44px] rounded-xl border border-stone-200 bg-white px-3 text-base text-stone-900 placeholder:text-stone-400 focus:border-stone-900';
export const Input = ({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) => <input className={cx(inputCls, className)} {...p} />;
export const Select = ({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement>) => <select className={cx(inputCls, className)} {...p} />;
export const Textarea = ({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea className={cx(inputCls, 'py-2 min-h-[88px]', className)} {...p} />;

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('rounded-2xl border border-stone-200 bg-white p-4', className)}>{children}</div>;
}

const tones: Record<string, string> = {
  confirmed: 'bg-green-100 text-green-800', approved: 'bg-green-100 text-green-800', active: 'bg-green-100 text-green-800', published: 'bg-green-100 text-green-800',
  pending: 'bg-amber-100 text-amber-800', invited: 'bg-amber-100 text-amber-800',
  declined: 'bg-red-100 text-red-800', cancelled: 'bg-red-100 text-red-800', suspended: 'bg-red-100 text-red-800',
  exported: 'bg-stone-900 text-stone-50',
};
export function Tag({ status, children }: { status?: string; children?: ReactNode }) {
  const label = children ?? (status ? status[0].toUpperCase() + status.slice(1) : '');
  return <span className={cx('inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium', tones[status ?? ''] ?? 'bg-stone-100 text-stone-600')}>{label}</span>;
}

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>{head.map((h) => <th key={h} className="whitespace-nowrap border-b border-stone-200 px-3 py-2.5 text-left text-xs font-medium text-stone-500">{h}</th>)}</tr>
        </thead>
        <tbody className="[&_td]:border-b [&_td]:border-stone-100 [&_td]:px-3 [&_td]:py-2.5 [&_tr:last-child_td]:border-0">{children}</tbody>
      </table>
    </div>
  );
}

export function Tabs({ items, current }: { items: { href: string; label: string }[]; current: string }) {
  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist">
      {items.map((i) => (
        <Link key={i.href} href={i.href} role="tab" aria-selected={current === i.href}
          className={cx('tap whitespace-nowrap rounded-full border px-3.5 py-2 text-sm', current === i.href ? 'border-stone-900 bg-stone-900 text-stone-50' : 'border-stone-200 bg-white text-stone-700')}>
          {i.label}
        </Link>
      ))}
    </div>
  );
}

export function Avatar({ name, src, size = 36 }: { name: string; src?: string | null; size?: number }) {
  const ini = name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" width={size} height={size} className="flex-none rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span className="grid flex-none place-items-center rounded-full bg-stone-200 font-semibold text-stone-700" style={{ width: size, height: size, fontSize: size * 0.36 }}>{ini}</span>
  );
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'error' | 'success'; children: ReactNode }) {
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cx('fade-in rounded-xl px-3 py-2.5 text-sm',
      tone === 'error' && 'bg-red-50 text-red-800', tone === 'success' && 'bg-green-50 text-green-800', tone === 'info' && 'bg-stone-100 text-stone-700')}>
      {children}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="fade-in rounded-2xl border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500">{children}</p>;
}

export function PageHead({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {sub && <p className="mt-1 text-sm text-stone-500">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
