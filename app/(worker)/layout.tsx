import Link from 'next/link';
import { requireRole } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { TabBar } from '@/components/worker/TabBar';

export default async function WorkerLayout({ children }: { children: React.ReactNode }) {
  const me = await requireRole('worker');
  const sb = supabaseServer();
  const [{ data: agency }, { count }] = await Promise.all([
    sb.from('agencies').select('name').eq('id', me.agency_id!).maybeSingle(),
    sb.from('notifications').select('id', { count: 'exact', head: true }).eq('profile_id', me.id).is('read_at', null),
  ]);
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col bg-stone-100">
      <header className="safe-top sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <p className="text-xs text-stone-500">{agency?.name}</p>
            <p className="font-semibold">Hi, {me.full_name.split(' ')[0]}</p>
          </div>
          <Link href="/notifications" className="relative grid h-11 w-11 place-items-center rounded-full hover:bg-stone-100" aria-label={`Notifications${count ? `, ${count} unread` : ''}`}>
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0" /></svg>
            {!!count && <span className="absolute right-1.5 top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-stone-900 px-1 text-[11px] font-semibold text-white">{count}</span>}
          </Link>
        </div>
      </header>
      <main className="flex-1 px-4 pb-28 pt-4">{children}</main>
      <TabBar />
    </div>
  );
}
