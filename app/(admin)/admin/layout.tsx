import { requireRole } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { AdminNav } from '@/components/admin/AdminNav';
import { Avatar } from '@/components/ui';
import { signOut } from '@/lib/actions/auth';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await requireRole('admin');
  const sb = supabaseServer();
  const [{ data: agency }, { count }] = await Promise.all([
    sb.from('agencies').select('name').eq('id', me.agency_id!).single(),
    sb.from('shift_bookings').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
  ]);
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="safe-top sticky top-0 z-20 border-b border-stone-200 bg-white md:h-dvh md:border-b-0 md:border-r md:bg-stone-50">
        <div className="flex items-center justify-between gap-3 px-4 py-3 md:block md:px-3 md:py-5">
          <div className="flex items-center gap-2.5 md:px-2 md:pb-5">
            <Avatar name={agency?.name ?? 'Agency'} size={34} />
            <div className="leading-tight"><p className="text-sm font-semibold">{agency?.name}</p><p className="text-xs text-stone-500">{me.full_name}</p></div>
          </div>
          <form action={signOut} className="md:hidden"><button className="text-sm font-medium text-stone-600">Sign out</button></form>
        </div>
        <AdminNav pending={count ?? 0} />
        <form action={signOut} className="absolute bottom-5 left-3 right-3 hidden md:block">
          <button className="min-h-[40px] w-full rounded-lg px-3 text-left text-sm font-medium text-stone-500 hover:bg-stone-200/60">Sign out</button>
        </form>
      </aside>
      <main className="mx-auto w-full max-w-6xl px-4 py-5 md:px-8 md:py-8">{children}</main>
    </div>
  );
}
